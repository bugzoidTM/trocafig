// Service worker custom (Web Push + precache offline).
// Compilado/empacotado pelo vite-plugin-pwa (injectManifest).
import { precacheAndRoute, createHandlerBoundToURL } from "workbox-precaching";
import { NavigationRoute, registerRoute, setCatchHandler } from "workbox-routing";
import { clientsClaim } from "workbox-core";

self.skipWaiting();
clientsClaim();

// precache dos assets do build
precacheAndRoute(self.__WB_MANIFEST);

// SPA: navegações offline caem no index.html (menos /api e as páginas públicas
// de checklist, que são HTML estático servido pelo nginx — ver scripts/seo-pages.ts)
const navHandler = createHandlerBoundToURL("index.html");
registerRoute(
  new NavigationRoute(navHandler, { denylist: [/^\/api\//, /^\/colecoes\//] })
);

// Offline em /colecoes/ (fora do precache, e a rede caiu): em vez da tela de
// erro do navegador dentro do PWA, devolve o app — que tem a rota React
// equivalente (src/pages/Collection.tsx).
setCatchHandler(async ({ request }) => {
  if (request.mode === "navigate") return navHandler({ request });
  return Response.error();
});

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
