/* Campus Eats Web Push service worker. Keep this file at the site root as /sw.js. */
self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "You have a meal reminder." };
  }

  const title = payload.title || "Campus Eats";
  const options = {
    body: payload.body || "Check today's meal in your plan.",
    icon: payload.icon || "/icons/campus-eats-192.png",
    badge: payload.badge || "/icons/campus-eats-192.png",
    tag: payload.tag || "campus-eats-meal-reminder",
    renotify: false,
    data: { url: payload.url || "/" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const requested = event.notification.data?.url || "/";
  const target = new URL(requested, self.location.origin).href;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("focus" in client) {
        if (client.url !== target && "navigate" in client) await client.navigate(target);
        return client.focus();
      }
    }
    if (self.clients.openWindow) return self.clients.openWindow(target);
  })());
});
