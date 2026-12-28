/* Campus Eats Web Push service worker. Source: public/sw.js (served from the app's folder). */
// Resolve every path inside the app (/campus-eats/ on GitHub Pages), even ones starting with "/".
const inApp = path => new URL(String(path || "./").replace(/^\/+/, ""), self.registration.scope).href;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "You have a meal reminder." };
  }
  event.waitUntil(self.registration.showNotification(payload.title || "Campus Eats", {
    body: payload.body || "Check today's meal in your plan.",
    icon: inApp(payload.icon || "icons/campus-eats-192.png"),
    badge: inApp(payload.badge || "icons/campus-eats-192.png"),
    tag: payload.tag || "campus-eats-meal-reminder",
    renotify: false,
    data: { url: payload.url || "./" },
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = inApp(event.notification.data?.url || "./");
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const open = windows.find(c => c.url.startsWith(self.registration.scope));
    if (open) {
      try {
        if (open.url !== target && "navigate" in open) {
          await open.navigate(target);
        }
        return await open.focus();
      } catch {
        /* fall through and open it */
      }
    }
    return self.clients.openWindow(target);
  })());
});