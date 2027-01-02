/** Ticket de cuisine au format imprimante thermique 80 mm. */
import { site } from "@/content/site";
import { isIOS } from "@/lib/device";
import { esc } from "@/lib/html";
import { formatTime } from "@/lib/hours";
import { eur } from "@/lib/money";
import { ticketNumber, type Order } from "@/lib/orders/types";
import { isWithout } from "@/lib/pricing";
import { ticketPdf } from "@/lib/ticket-pdf";

export function ticketHtml(o: Order) {
  const lines = o.lines
    .map(
      (l) => `<tr><td class="q">${l.quantity}×</td><td><b>${esc(l.name)}</b>${l.options.map((x) => (isWithout(x) ? `<div class="opt"><b>- ${esc(x.toUpperCase())}</b></div>` : `<div class="opt">+ ${esc(x)}</div>`)).join("")}</td><td class="p">${eur(l.total)}</td></tr>`,
    )
    .join("");
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Ticket ${ticketNumber(o.number)}</title><style>
@page{size:80mm auto;margin:3mm}
*{box-sizing:border-box}body{margin:0;width:74mm;font:13px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#000}
h1{font-size:30px;margin:0;text-align:center}.c{text-align:center}.big{font-size:18px;font-weight:700}
hr{border:0;border-top:1px dashed #000;margin:6px 0}table{width:100%;border-collapse:collapse}td{vertical-align:top;padding:2px 0}
.q{width:9mm;font-weight:700}.p{text-align:right;white-space:nowrap}.opt{font-size:12px}.note{border:2px solid #000;padding:4px;margin-top:6px;font-weight:700}
</style></head><body>
<div class="c">${esc(site.name.toUpperCase())} — À EMPORTER</div>
<h1>${ticketNumber(o.number)}</h1>
<div class="c big">Retrait ${o.pickup.mode === "asap" ? "ASAP ~" : "à "}${formatTime(o.pickup.at)}</div>
<hr><div><b>${esc(o.customer.name)}</b> — ${esc(o.customer.phone)}</div>
<div>Payée ${o.paidAt ? formatTime(o.paidAt) : ""} · ${o.payment.provider === "mock" ? "SIMULATION" : "SumUp"}</div><hr>
${o.allergies ? `<div class="note big">ALLERGIE : ${esc(o.allergies)}</div><hr>` : ""}
<table>${lines}</table><hr>
<table><tr><td><b>TOTAL</b></td><td class="p"><b>${eur(o.total)}</b></td></tr></table>
${o.note ? `<div class="note">NOTE : ${esc(o.note)}</div>` : ""}
<p class="c">Payé en ligne — ne pas encaisser</p>
</body></html>`;
}

/**
 * Imprime un ticket. Sur iPhone et iPad, une page ne peut pas lancer l'impression d'un cadre caché (ni rien imprimer
 * depuis l'écran d'accueil) : le ticket part en PDF dans le menu de partage, où se trouve « Imprimer ».
 * À appeler directement dans l'appui sur le bouton : Apple refuse le partage sinon.
 */
export function printTicket(o: Order) {
  if (isIOS()) void shareTicket(o);
  else printFrame(o);
}

async function shareTicket(o: Order) {
  const files = [new File([ticketPdf(o)], `ticket-${o.number ?? "43"}.pdf`, { type: "application/pdf" })];
  try {
    if (!navigator.canShare?.({ files })) throw new Error("partage indisponible");
    await navigator.share({ files });
  } catch (e) {
    if ((e as Error).name !== "AbortError") alert("Cet appareil ne peut pas imprimer le ticket. Mets l'iPhone à jour, ou imprime depuis un ordinateur ou une tablette Android.");
  }
}

/** Ordinateur et Android : iframe cachée (en mode kiosque Chrome --kiosk-printing, sans boîte de dialogue). */
function printFrame(o: Order) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(ticketHtml(o));
  doc.close();
  window.setTimeout(() => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    window.setTimeout(() => frame.remove(), 2000);
  }, 250);
}
