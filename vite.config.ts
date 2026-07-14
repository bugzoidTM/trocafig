import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { seoFiles } from "./scripts/seo-pages";

// Versão do build: package.json + carimbo de data/hora. Injetada no código
// (__APP_VERSION__) e publicada em /version.json (nunca cacheado) para o
// app detectar atualização — ver src/lib/appUpdate.ts.
const pkg = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8")
) as { version: string };
const stamp = new Date()
  .toISOString()
  .replace(/[-:T]/g, "")
  .slice(0, 12); // YYYYMMDDHHmm
const APP_VERSION = `${pkg.version}+${stamp}`;

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
  },
  plugins: [
    react(),
    {
      name: "emit-version-json",
      apply: "build",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "version.json",
          source: JSON.stringify({ version: APP_VERSION }),
        });
      },
    },
    {
      // Páginas públicas de checklist + sitemap + robots (ver scripts/seo-pages.ts).
      // Emitidas antes do VitePWA para entrarem no precache/manifest coerentemente.
      name: "emit-seo-pages",
      apply: "build",
      generateBundle() {
        for (const f of seoFiles()) {
          this.emitFile({ type: "asset", fileName: f.fileName, source: f.source });
        }
      },
    },
    VitePWA({
      // SW custom (src/sw.js) para suportar Web Push, mantendo o precache.
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.js",
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],
      injectManifest: {
        globPatterns: ["**/*.{js,css,html,svg,webmanifest}"],
        // As páginas de checklist são conteúdo de SEO servido pelo nginx; não
        // fazem parte do app e inflariam o precache (a da Copa lista 980 itens).
        globIgnores: ["colecoes/**"],
      },
      manifest: {
        name: "TrocaFig",
        short_name: "TrocaFig",
        description: "Complete sua coleção trocando, não comprando.",
        theme_color: "#0A0A0A",
        background_color: "#0A0A0A",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        icons: [
          {
            src: "favicon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any",
          },
        ],
      },
    }),
  ],
});
