/**
 * Alarme « nouvelle commande », synthétisée (aucun fichier son nécessaire).
 *
 * Deux lecteurs : Web Audio d'abord, et une balise audio en secours quand il ne démarre pas
 * (iPhone après un appel ou un verrouillage, sortie audio prise par une autre appli…).
 * `unlock()` répond toujours en moins de deux secondes : l'écran ne doit jamais attendre le son.
 */

const RATE = 44100;
const RING_S = 2.6;

/** Un cycle de sonnerie : arpège montant joué deux fois. */
function ringSamples() {
  const out = new Float32Array(Math.round(RATE * RING_S));
  const notes = [880, 1108.73, 1318.51, 1760];
  const bell = (at: number, freq: number, dur: number, vol: number) => {
    const from = Math.round(at * RATE);
    const n = Math.min(Math.round(dur * RATE), out.length - from);
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      const env = t < 0.012 ? 0.0001 * (vol / 0.0001) ** (t / 0.012) : vol * (0.0001 / vol) ** ((t - 0.012) / (dur - 0.012));
      const w = 2 * Math.PI * freq * t;
      out[from + i] += env * (Math.sin(w) + 0.35 * (2 / Math.PI) * Math.asin(Math.sin(w * 2.01)) + 0.12 * Math.sin(w * 3.98));
    }
  };
  for (let r = 0; r < 2; r++)
    notes.forEach((f, i) => {
      const last = i === notes.length - 1;
      bell(0.02 + r * 0.85 + i * 0.13, f, last ? 1.2 : 0.5, last ? 0.55 : 0.4);
    });
  return out;
}

/** Fichier WAV mono 16 bits en mémoire, pour la balise audio. */
function wavUrl(samples: Float32Array) {
  const v = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at: number, t: string) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  text(36, "data");
  v.setUint32(40, samples.length * 2, true);
  samples.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return URL.createObjectURL(new Blob([v.buffer], { type: "audio/wav" }));
}

/** Attend une réponse, mais pas plus de `ms` : certains navigateurs ne répondent jamais. */
const within = (p: Promise<unknown>, ms: number) => Promise.race([p.then(() => true, () => false), new Promise<false>((r) => setTimeout(() => r(false), ms))]);

export class OrderAlarm {
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  private samples: Float32Array | null = null;
  private buffer: AudioBuffer | null = null;
  private backup: HTMLAudioElement | null = null;
  private backupReady = false;
  /** Le dernier essai de Web Audio a échoué : au prochain appui, on repart d'un lecteur neuf */
  private stuck = false;
  private pending: Promise<boolean> | null = null;
  private loop: number | null = null;

  /** Appelé quand le son devient possible ou impossible (appel reçu, retour sur l'appli…) */
  constructor(private onChange: (audible: boolean) => void) {}

  get audible() {
    return this.ctx?.state === "running" || this.backupReady;
  }

  private open() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.ratio.value = 4;
    const gain = ctx.createGain();
    gain.gain.value = 0.9;
    gain.connect(comp).connect(ctx.destination);
    ctx.onstatechange = () => this.ctx === ctx && this.onChange(this.audible);
    this.ctx = ctx;
    this.out = gain;
    this.buffer = null;
  }

  /** À appeler pendant un appui sur l'écran (règle des navigateurs). Ne lève jamais d'erreur et répond toujours. */
  unlock(): Promise<boolean> {
    return (this.pending ??= this.tryUnlock().finally(() => (this.pending = null)));
  }

  private async tryUnlock() {
    if (this.ctx?.state !== "running") {
      const retry = this.stuck;
      try {
        // Un lecteur « interrupted » ou « closed » ne repart pas toujours : on en ouvre un neuf, pendant l'appui
        if (!this.ctx || retry || this.ctx.state !== "suspended") {
          this.ctx?.close().catch(() => {});
          this.ctx = null;
          this.open();
        }
        const resumed = within(this.ctx!.resume(), 900);
        if (retry) await this.unlockBackup();
        await resumed;
      } catch {}
      this.stuck = (this.ctx?.state as string) !== "running";
      if (this.stuck && !this.backupReady) await this.unlockBackup();
    }
    this.onChange(this.audible);
    return this.audible;
  }

  /** Retour sur l'appli après un appel ou un verrouillage : relance le lecteur sans rien demander. */
  async wake() {
    if (this.ctx && this.ctx.state !== "running") await within(this.ctx.resume(), 900);
    this.onChange(this.audible);
  }

  /** Une balise audio lancée une fois pendant un appui a ensuite le droit de sonner seule. */
  private async unlockBackup() {
    if (this.backupReady) return;
    try {
      const a = (this.backup ??= new Audio());
      a.src = wavUrl(new Float32Array(RATE / 10));
      const ok = await within(a.play(), 700);
      URL.revokeObjectURL(a.src);
      if (ok) {
        a.src = wavUrl((this.samples ??= ringSamples()));
        this.backupReady = true;
      }
    } catch {}
  }

  ring() {
    if (this.ctx?.state === "running" && this.out) {
      const samples = (this.samples ??= ringSamples());
      if (!this.buffer) {
        this.buffer = this.ctx.createBuffer(1, samples.length, RATE);
        this.buffer.getChannelData(0).set(samples);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffer;
      src.connect(this.out);
      src.start();
    } else if (this.backupReady && this.backup) {
      this.backup.currentTime = 0;
      this.backup.play().catch(() => {
        this.backupReady = false;
        this.onChange(this.audible);
      });
    } else return;
    navigator.vibrate?.([200, 100, 200]);
  }

  /** Sonne en boucle jusqu'à stop() */
  start(intervalMs = 3500) {
    if (this.loop !== null) return;
    this.ring();
    this.loop = window.setInterval(() => this.ring(), intervalMs);
  }

  stop() {
    if (this.loop !== null) window.clearInterval(this.loop);
    this.loop = null;
  }

  /** Fin de vie du tableau de bord : rend la sortie audio. */
  dispose() {
    this.stop();
    this.backup?.pause();
    this.backupReady = false;
    const ctx = this.ctx;
    this.ctx = null;
    ctx?.close().catch(() => {});
  }
}
