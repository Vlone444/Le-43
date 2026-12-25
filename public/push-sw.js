/* Notifications du dashboard : affiche l'alerte d'une commande, même navigateur fermé. */
self.addEventListener("push", (event) => {
  let m = {};
  try {
    m = event.data.json();
  } catch {}
  event.waitUntil(
    self.registration.showNotification(m.title || "Nouvelle commande", {
      body: m.body || "Ouvre le dashboard pour la voir.",
      icon: "/dashboard-icon.png",
      tag: m.tag,
      requireInteraction: true,
      vibrate: [300, 150, 300, 150, 300],
      data: { url: m.url || "/cuisine" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data.url;
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((list) => {
      const open = list.find((c) => new URL(c.url).pathname.startsWith("/cuisine"));
      return open ? open.focus() : self.clients.openWindow(url);
    }),
  );
});
