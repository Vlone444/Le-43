/* Notifications du dashboard : affiche l'alerte d'une commande, même navigateur fermé. */

// Une nouvelle version de ce fichier remplace l'ancienne tout de suite, sans attendre que l'appli soit fermée
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

/** Dit au serveur que cet appareil a bien reçu l'alerte : sans réponse, il recrée le lien ou passe par ntfy. */
const confirmReceipt = async () => {
  const sub = await self.registration.pushManager.getSubscription();
  if (sub) await fetch("/api/kitchen/push", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
};

self.addEventListener("push", (event) => {
  // iPhone (iOS 18.4+) : l'alerte arrive déjà prête, et l'iPhone l'affiche lui-même si ce code ne répond pas
  let n = event.notification;
  if (!n) {
    try {
      n = event.data.json().notification;
    } catch {}
  }
  n = n || {};
  event.waitUntil(
    self.registration
      .showNotification(n.title || "Nouvelle commande", {
        body: n.body || "Ouvre le dashboard pour la voir.",
        icon: "/dashboard-icon.png",
        tag: n.tag || undefined,
        requireInteraction: true,
        vibrate: [300, 150, 300, 150, 300],
        data: { url: n.navigate || "/cuisine" },
      })
      .then(() => Promise.allSettled([confirmReceipt(), self.navigator.setAppBadge?.()])),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/cuisine";
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((list) => {
      const open = list.find((c) => new URL(c.url).pathname.startsWith("/cuisine"));
      return open ? open.focus() : self.clients.openWindow(url);
    }),
  );
});
