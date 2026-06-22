// Service worker custom (Web Push + precache offline).
// Compilado/empacotado pelo vite-plugin-pwa (injectManifest).
import { precacheAndRoute, createHandlerBoundToURL } from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { clientsClaim } from "workbox-core";

self.skipWaiting();
clientsClaim();

// precache dos assets do build
precacheAndRoute(self.__WB_MANIFEST);

// SPA: navegações offline caem no index.html (menos /api)
const navHandler = createHandlerBoundToURL("index.html");
registerRoute(new NavigationRoute(navHandler, { denylist: [/^\/api\//] }));

// ---- Web Push ----
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = data.title || "TrocaFig";
  const options = {
    body: data.body || "",
    icon: "/favicon.svg",
    badge: "/favicon.svg",
    tag: data.type || "trocafig",
    data: { url: data.url || "/app/matches" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of all) {
        if ("focus" in client) {
          try {
            await client.navigate(url);
          } catch {
            /* ignore */
          }
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })()
  );
});
