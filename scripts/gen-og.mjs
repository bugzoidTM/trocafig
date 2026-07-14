// Gera a imagem de compartilhamento (Open Graph, 1200x630) em public/og.png.
// Rodar quando a identidade/copy mudar:  node scripts/gen-og.mjs
//
// O PNG é versionado, então roda uma vez por mudança — não entra no build.
// O renderizador SVG só enxerga fontes instaladas no sistema (Space Grotesk e
// Inter, do app, não estão), daí a pilha Segoe UI/Arial aqui.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// Paleta do app (tailwind.config.js)
const BASE = "#0A0A0A";
const SURFACE = "#141414";
const LINE = "#262626";
const LIME = "#9AE600";
const CORAL = "#FF6A3D";
const TITLE = "#FAFAFA";
const MUTED = "#A3A3A3";

// Figurinhas decorativas: as marcadas em lime (repetida) e coral (preciso),
// como na grade do álbum.
function sticker(x, y, label, tone) {
  const color = tone === "lime" ? LIME : tone === "coral" ? CORAL : "#3A3A3A";
  const fill = tone === "lime" ? "#9AE6001F" : "transparent";
  return `
    <g transform="translate(${x} ${y})">
      <rect width="96" height="128" rx="12" fill="${fill}" stroke="${color}" stroke-width="2"/>
      <rect x="5" y="5" width="86" height="118" rx="8" fill="none" stroke="#1F1F1F" stroke-width="3"/>
      <text x="48" y="76" text-anchor="middle" font-family="Segoe UI, Arial, Helvetica, sans-serif"
            font-size="34" font-weight="700" fill="${color}">${label}</text>
    </g>`;
}

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${BASE}"/>
  <rect x="0" y="0" width="1200" height="6" fill="${LIME}"/>

  <!-- logo -->
  <g transform="translate(72 64)">
    <rect width="52" height="52" rx="12" fill="${SURFACE}" stroke="${LINE}" stroke-width="2"/>
    <text x="26" y="35" text-anchor="middle" font-family="Segoe UI, Arial, Helvetica, sans-serif"
          font-size="22" font-weight="700" fill="${LIME}">TF</text>
    <text x="70" y="36" font-family="Segoe UI, Arial, Helvetica, sans-serif"
          font-size="30" font-weight="700" fill="${TITLE}">TrocaFig</text>
  </g>

  <!-- headline -->
  <text x="72" y="248" font-family="Segoe UI, Arial, Helvetica, sans-serif"
        font-size="58" font-weight="700" fill="${TITLE}">Complete sua coleção</text>
  <text x="72" y="320" font-family="Segoe UI, Arial, Helvetica, sans-serif"
        font-size="58" font-weight="700" fill="${LIME}">trocando<tspan fill="${TITLE}">, não comprando.</tspan></text>

  <text x="72" y="388" font-family="Segoe UI, Arial, Helvetica, sans-serif"
        font-size="26" fill="${MUTED}">Marque suas repetidas. A gente acha quem</text>
  <text x="72" y="422" font-family="Segoe UI, Arial, Helvetica, sans-serif"
        font-size="26" fill="${MUTED}">troca com você, na sua cidade.</text>

  <!-- coleções -->
  <g font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="21" fill="${TITLE}">
    <rect x="72"  y="440" width="250" height="52" rx="26" fill="${SURFACE}" stroke="${LINE}" stroke-width="2"/>
    <text x="197" y="473" text-anchor="middle">Álbum Copa 2026</text>

    <rect x="338" y="440" width="230" height="52" rx="26" fill="${SURFACE}" stroke="${LINE}" stroke-width="2"/>
    <text x="453" y="473" text-anchor="middle">Adrenalyn XL</text>

    <rect x="584" y="440" width="250" height="52" rx="26" fill="${SURFACE}" stroke="${LINE}" stroke-width="2"/>
    <text x="709" y="473" text-anchor="middle">Pokémon TCG</text>
  </g>

  <text x="72" y="560" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="23" fill="${LIME}"
        font-weight="600">trocafig.nutef.com · grátis, sem instalar nada</text>

  <!-- grade de figurinhas -->
  ${sticker(880, 120, "10", "lime")}
  ${sticker(996, 120, "4", "coral")}
  ${sticker(880, 268, "7", "coral")}
  ${sticker(996, 268, "2", "lime")}
  ${sticker(880, 416, "13", "lime")}
  ${sticker(996, 416, "9", "none")}
</svg>`;

const out = join(root, "public", "og.png");
await sharp(Buffer.from(svg)).png().toFile(out);
console.log(`og.png gerado: ${out}`);

// pequeno guard: o arquivo precisa existir e ter tamanho razoável
const { size } = await import("node:fs").then((fs) => fs.promises.stat(out));
if (size < 5000) {
  console.error("og.png suspeito (muito pequeno)");
  process.exit(1);
}
console.log(`tamanho: ${(size / 1024).toFixed(0)} KB`);
