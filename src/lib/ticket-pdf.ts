/**
 * Le ticket de cuisine en PDF (largeur 80 mm), fabriqué dans le navigateur sans bibliothèque.
 * Sert sur iPhone et iPad, qui n'impriment pas depuis une appli de l'écran d'accueil : le PDF passe par le menu de partage.
 * Même contenu que `ticketHtml` (ticket.ts) : modifier les deux ensemble.
 */
import { site } from "@/content/site";
import { formatTime } from "@/lib/hours";
import { eur } from "@/lib/money";
import { ticketNumber, type Order } from "@/lib/orders/types";
import { isWithout } from "@/lib/pricing";

const MM = 72 / 25.4;
const WIDTH = 80 * MM;
const MARGIN = 4 * MM;
/** Courier : chaque caractère fait 0,6 fois la taille du texte */
const CHAR = 0.6;

type Row = { text: string; right?: string; size?: number; bold?: boolean; center?: boolean; indent?: number } | "rule";

/** Caractères de l'encodage WinAnsi absents du Latin-1 ; le reste (emojis…) devient « ? » */
const EXTRA: Record<string, number> = { "€": 0x80, "…": 0x85, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97, "Œ": 0x8c, "œ": 0x9c };

const encode = (text: string) =>
  Array.from(text.normalize("NFC").replace(/[\u00a0\u2000-\u200a\u202f]/g, " ").replace(/[\u200b-\u200d\ufe0f]/g, ""), (c) => {
    const code = EXTRA[c] ?? c.codePointAt(0)!;
    return String.fromCharCode(code >= 32 && code <= 255 ? code : 63);
  }).join("");

const literal = (t: string) => `(${t.replace(/[\\()]/g, "\\$&")})`;

/** Coupe aux espaces, et au milieu d'un mot seulement s'il est plus long que la ligne. */
function wrap(text: string, max: number) {
  const lines: string[] = [];
  for (const part of text.split(/\n/)) {
    let line = "";
    for (let word of part.split(/ +/)) {
      while (word.length > max) {
        if (line) lines.push(line);
        line = "";
        lines.push(word.slice(0, max));
        word = word.slice(max);
      }
      if (line && line.length + 1 + word.length > max) {
        lines.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    lines.push(line);
  }
  return lines;
}

function rows(o: Order): Row[] {
  return [
    { text: `${site.name.toUpperCase()} — À EMPORTER`, center: true },
    { text: ticketNumber(o.number), size: 30, bold: true, center: true },
    { text: `Retrait ${o.pickup.mode === "asap" ? "ASAP ~" : "à "}${formatTime(o.pickup.at)}`, size: 15, bold: true, center: true },
    "rule",
    { text: o.customer.name, size: 11, bold: true },
    { text: o.customer.phone },
    { text: `Payée ${o.paidAt ? formatTime(o.paidAt) : ""} · ${o.payment.provider === "mock" ? "SIMULATION" : "SumUp"}` },
    "rule",
    ...(o.allergies ? ([{ text: `ALLERGIE : ${o.allergies}`, size: 14, bold: true }, "rule"] as Row[]) : []),
    ...o.lines.flatMap((l): Row[] => [
      { text: `${l.quantity}× ${l.name}`, right: eur(l.total), size: 11, bold: true },
      ...l.options.map((x): Row => (isWithout(x) ? { text: `- ${x.toUpperCase()}`, indent: 14, bold: true } : { text: `+ ${x}`, indent: 14 })),
    ]),
    "rule",
    { text: "TOTAL", right: eur(o.total), size: 12, bold: true },
    ...(o.note ? (["rule", { text: `NOTE : ${o.note}`, size: 11, bold: true }] as Row[]) : []),
    "rule",
    { text: "Payé en ligne — ne pas encaisser", center: true },
  ];
}

export function ticketPdf(o: Order): Uint8Array<ArrayBuffer> {
  const inner = WIDTH - 2 * MARGIN;
  // Du haut vers le bas ; retourné ensuite, car un PDF compte depuis le bas de la page
  let y = MARGIN;
  const ops: ((height: number) => string)[] = [];
  for (const row of rows(o)) {
    if (row === "rule") {
      const at = y + 5;
      ops.push((h) => `[3 2] 0 d 0.7 w ${MARGIN.toFixed(1)} ${(h - at).toFixed(1)} m ${(WIDTH - MARGIN).toFixed(1)} ${(h - at).toFixed(1)} l S`);
      y += 10;
      continue;
    }
    const { size = 9.5, bold = false, center = false, indent = 0 } = row;
    const char = size * CHAR;
    const right = row.right ? encode(row.right) : "";
    const max = Math.floor((inner - indent) / char) - (right ? right.length + 1 : 0);
    wrap(encode(row.text), max).forEach((line, i) => {
      y += size * 1.25;
      const at = y - size * 0.25;
      const put = (x: number, t: string) => ops.push((h) => `BT /${bold ? "B" : "R"} ${size} Tf ${x.toFixed(1)} ${(h - at).toFixed(1)} Td ${literal(t)} Tj ET`);
      put(center ? (WIDTH - line.length * char) / 2 : MARGIN + indent, line);
      if (right && !i) put(WIDTH - MARGIN - right.length * char, right);
    });
  }
  const height = y + MARGIN;
  const stream = ops.map((op) => op(height)).join("\n");
  const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDTH.toFixed(2)} ${height.toFixed(2)}] /Contents 4 0 R /Resources << /Font << /R 5 0 R /B 6 0 R >> >> >>`,
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    font("Courier"),
    font("Courier-Bold"),
  ];
  // Un caractère = un octet partout (Latin-1) : les longueurs servent directement de positions
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const at = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Uint8Array.from(pdf, (c) => c.charCodeAt(0));
}
