/**
 * Notifications du navigateur (Web Push), envoyées directement par le site : ni compte, ni appli, ni quota partagé.
 *
 * - VAPID (RFC 8292) : la clé d'expéditeur est dérivée de KITCHEN_SESSION_SECRET, donc rien de plus à configurer.
 *   Changer ce secret coupe les notifications de tous les appareils (utile si un téléphone est perdu) : chacun les réactive.
 * - Format « declarative web push » (web_push: 8030) : l'iPhone affiche l'alerte lui-même, sans dépendre du code de l'appli
 *   qu'Apple peut effacer ou ne pas réveiller. Les autres navigateurs la reçoivent dans public/push-sw.js.
 * - Chiffrement aes128gcm (RFC 8291) : Google et Apple transportent l'alerte sans pouvoir la lire.
 */
import "server-only";
import { createCipheriv, createECDH, createHash, hkdfSync, randomBytes } from "node:crypto";
import { listDevices, removeDevice, stampDevices, type PushDevice } from "./store";

export type PushMessage = { title: string; body: string; url: string; tag: string };

const b64 = (b: Uint8Array | string) => Buffer.from(b as Uint8Array).toString("base64url");

function vapidKeys() {
  const secret = process.env.KITCHEN_SESSION_SECRET;
  if (!secret || secret.length < 16) return null;
  const d = createHash("sha256").update(`le43-web-push:${secret}`).digest();
  const ecdh = createECDH("prime256v1");
  ecdh.setPrivateKey(d);
  return { d, pub: ecdh.getPublicKey() as Buffer };
}

/** Clé publique à donner au navigateur pour s'abonner. */
export function pushPublicKey() {
  const k = vapidKeys();
  return k ? b64(k.pub) : null;
}

async function vapidHeader(endpoint: string, origin: string) {
  const { d, pub } = vapidKeys()!;
  const jwk = { kty: "EC", crv: "P-256", d: b64(d), x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33, 65)) };
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: origin };
  const unsigned = `${b64(Buffer.from('{"typ":"JWT","alg":"ES256"}'))}.${b64(Buffer.from(JSON.stringify(claims)))}`;
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(unsigned));
  return `vapid t=${unsigned}.${b64(new Uint8Array(sig))}, k=${b64(pub)}`;
}

function encrypt(device: PushDevice, payload: string) {
  const client = Buffer.from(device.keys.p256dh, "base64url");
  const auth = Buffer.from(device.keys.auth, "base64url");
  const ecdh = createECDH("prime256v1");
  const local = ecdh.generateKeys() as Buffer;
  const salt = randomBytes(16);
  const hkdf = (ikm: Uint8Array, s: Uint8Array, info: Uint8Array, len: number) => Buffer.from(hkdfSync("sha256", ikm, s, info, len));
  const ikm = hkdf(ecdh.computeSecret(client), auth, Buffer.concat([Buffer.from("WebPush: info\0"), client, local]), 32);
  const cek = hkdf(ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hkdf(ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12);
  const cipher = createCipheriv("aes-128-gcm", cek, nonce);
  // Un seul bloc, terminé par l'octet 2 (« dernier bloc »)
  const data = Buffer.concat([cipher.update(Buffer.concat([Buffer.from(payload), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
  const header = Buffer.alloc(21);
  salt.copy(header, 0);
  header.writeUInt32BE(4096, 16);
  header[20] = local.length;
  return Buffer.concat([header, local, data]);
}

async function sendTo(device: PushDevice, payload: string): Promise<boolean> {
  try {
    const res = await fetch(device.endpoint, {
      method: "POST",
      headers: {
        Authorization: await vapidHeader(device.endpoint, device.origin),
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: "3600", // téléphone éteint : l'alerte arrive s'il se rallume dans l'heure
        Urgency: "high",
      },
      body: new Uint8Array(encrypt(device, payload)),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (res.ok) return true;
    // 404 / 410 : l'appareil s'est désabonné, on l'oublie
    if (res.status === 404 || res.status === 410) await removeDevice(device.endpoint);
    else console.error(`[push] ${new URL(device.endpoint).host} a répondu ${res.status} : ${(await res.text().catch(() => "")).slice(0, 200)}`);
  } catch (e) {
    console.error(`[push] envoi impossible : ${(e as Error).message}`);
  }
  return false;
}

/** `mutable` : si l'appli est joignable, push-sw.js affiche l'alerte et confirme sa réception ; sinon l'iPhone s'en charge. */
const payloadFor = (device: PushDevice, m: PushMessage) =>
  JSON.stringify({ web_push: 8030, mutable: true, notification: { title: m.title, body: m.body.slice(0, 900), navigate: `${device.origin}${m.url}`, tag: m.tag, lang: "fr", silent: false } });

/** Prévient un seul appareil (activation, essai). */
export async function pushTo(device: PushDevice, message: PushMessage) {
  const [ok] = await Promise.all([sendTo(device, payloadFor(device, message)), stampDevices("sentAt", [device.endpoint])]);
  return ok;
}

/** Notification de confirmation, envoyée à l'appareil qui vient d'être activé. */
export const pushHello = (device: PushDevice) =>
  pushTo(device, { title: "Notifications activées", body: "Les nouvelles commandes arriveront ici, même téléphone verrouillé.", url: "/cuisine", tag: "le43-activation" });

/** Prévient tous les appareils activés. Renvoie le nombre d'envois acceptés. Ne lève jamais d'exception. */
export async function pushToTeam(message: PushMessage): Promise<number> {
  try {
    if (!vapidKeys()) return 0;
    const devices = await listDevices();
    const [, ...sent] = await Promise.all([
      stampDevices("sentAt", devices.map((d) => d.endpoint)).catch((e) => console.error("[push]", e)),
      ...devices.map((d) => sendTo(d, payloadFor(d, message))),
    ]);
    return sent.filter(Boolean).length;
  } catch (e) {
    console.error("[push]", e);
    return 0;
  }
}
