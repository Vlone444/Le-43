/**
 * Alarme « nouvelle commande » synthétisée avec Web Audio (aucun fichier son
 * nécessaire). Pour utiliser un son personnalisé, déposer /public/sounds/commande.mp3
 * et passer `customSrc` au constructeur.
 */
export class OrderAlarm {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private loop: number | null = null;
  private custom: HTMLAudioElement | null = null;
  volume = 0.9;

  constructor(private customSrc?: string) {}

  /** Doit être appelé suite à un geste utilisateur (politique des navigateurs). */
  async unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.ratio.value = 4;
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(comp).connect(this.ctx.destination);
      if (this.customSrc) {
        this.custom = new Audio(this.customSrc);
        this.custom.preload = "auto";
      }
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
    return this.ctx.state === "running";
  }

  get unlocked() {
    return this.ctx?.state === "running";
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master) this.master.gain.value = v;
    if (this.custom) this.custom.volume = v;
  }

  private bell(t: number, freq: number, dur = 0.9, vol = 0.5) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.master!);
    const partials: [OscillatorType, number, number][] = [
      ["sine", 1, 1],
      ["triangle", 2.01, 0.35],
      ["sine", 3.98, 0.12],
    ];
    for (const [type, mul, level] of partials) {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = type;
      o.frequency.value = freq * mul;
      og.gain.value = level;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  /** Un cycle de sonnerie : arpège montant joué deux fois. */
  ring() {
    if (this.custom) {
      this.custom.currentTime = 0;
      void this.custom.play().catch(() => {});
      return;
    }
    if (!this.ctx || !this.master || this.ctx.state !== "running") return;
    const t0 = this.ctx.currentTime + 0.02;
    const notes = [880, 1108.73, 1318.51, 1760];
    for (let r = 0; r < 2; r++) {
      notes.forEach((f, i) => this.bell(t0 + r * 0.85 + i * 0.13, f, i === notes.length - 1 ? 1.2 : 0.5, i === notes.length - 1 ? 0.55 : 0.4));
    }
    if ("vibrate" in navigator) navigator.vibrate?.([200, 100, 200]);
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

  get ringing() {
    return this.loop !== null;
  }
}
