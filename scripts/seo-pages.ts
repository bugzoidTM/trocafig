// Gerador das páginas públicas de checklist (SEO), do sitemap e do robots.
//
// Por que HTML estático e não uma rota React: o app é SPA, então o que o Google
// (e o WhatsApp, e o Discord) recebe é um <div id="root"> vazio — nenhum
// conteúdo indexável. Estas páginas são HTML completo, servido direto pelo
// nginx (try_files acha o arquivo antes do fallback do SPA), com o checklist
// inteiro em texto: é exatamente o que o colecionador procura no Google
// ("checklist evoluções prismáticas", "lista figurinhas copa 2026").
//
// Chamado pelo plugin em vite.config.ts (emitFile no generateBundle).
import { COLLECTIBLES, Collectible, publicLabel } from "../src/data/catalog";
import { GroupBlock, Section } from "../src/data/album";

export const SITE = "https://trocafig.nutef.com";

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// A notação pública (o que o colecionador busca) vive no catálogo — a rota
// React /colecoes/:slug usa exatamente a mesma.
const itemLabel = publicLabel;

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:#0A0A0A;color:#FAFAFA;
  font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.6}
a{color:#9AE600}
.wrap{max-width:900px;margin:0 auto;padding:0 20px 64px}
header{display:flex;align-items:center;justify-content:space-between;padding:20px 0}
.logo{display:flex;align-items:center;gap:10px;text-decoration:none;color:#FAFAFA;font-weight:700}
.mark{width:32px;height:32px;display:grid;place-items:center;border:1px solid #262626;
  border-radius:8px;background:#141414;color:#9AE600;font-weight:700;font-size:13px}
h1{font-size:clamp(26px,4vw,38px);line-height:1.15;margin:28px 0 12px;font-weight:700}
h2{font-size:19px;margin:34px 0 10px;font-weight:700}
p{color:#A3A3A3;margin:0 0 14px}
.cta{display:inline-block;margin:18px 0 8px;padding:14px 24px;background:#9AE600;color:#0A0A0A;
  border-radius:8px;font-weight:600;text-decoration:none}
.meta{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 8px;padding:0;list-style:none}
.meta li{border:1px solid #262626;background:#141414;border-radius:999px;padding:6px 12px;
  font-size:13px;color:#A3A3A3}
.items{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 18px;padding:0;list-style:none}
.items li{border:1px solid #262626;border-radius:6px;background:#141414;padding:5px 9px;
  font-size:13px;color:#A3A3A3;font-variant-numeric:tabular-nums}
.sec{color:#737373;font-size:13px;margin:0 0 8px}
footer{border-top:1px solid #262626;margin-top:48px;padding-top:20px;color:#737373;font-size:13px}
.outros{display:flex;flex-wrap:wrap;gap:10px;padding:0;list-style:none;margin:8px 0 0}
.outros a{display:inline-block;border:1px solid #262626;border-radius:8px;padding:10px 14px;
  background:#141414;text-decoration:none;font-size:14px}
`;

function sectionHtml(c: Collectible, s: Section): string {
  const items = s.stickers
    .map((st) => `<li>${esc(itemLabel(c, st.id))}</li>`)
    .join("");
  const nome = s.type === "team" && s.team ? `${s.team.name} (${s.team.code})` : s.title;
  return `<h2>${esc(nome)}</h2>
  <p class="sec">${s.stickers.length} ${c.kind === "album" ? "figurinhas" : "cards"}</p>
  <ul class="items">${items}</ul>`;
}

function groupHtml(c: Collectible, g: GroupBlock): string {
  return g.sections.map((s) => sectionHtml(c, s)).join("\n");
}

function pageHtml(c: Collectible): string {
  const url = `${SITE}/colecoes/${c.slug}/`;
  const unidade = c.kind === "album" ? "figurinhas" : "cards";
  const outros = COLLECTIBLES.filter((o) => o.id !== c.id)
    .map(
      (o) =>
        `<li><a href="/colecoes/${o.slug}/">${esc(o.title)} — ${o.total} ${
          o.kind === "album" ? "figurinhas" : "cards"
        }</a></li>`
    )
    .join("");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: c.seoTitle,
    description: c.seoDescription,
    url,
    inLanguage: "pt-BR",
    isPartOf: { "@type": "WebSite", name: "TrocaFig", url: `${SITE}/` },
    about: {
      "@type": "Thing",
      name: c.title,
      description: `${c.total} ${unidade} — ${c.publisher}`,
    },
  };

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<meta name="theme-color" content="#0A0A0A"/>
<title>${esc(c.seoTitle)}</title>
<meta name="description" content="${esc(c.seoDescription)}"/>
<link rel="canonical" href="${url}"/>
<link rel="icon" type="image/svg+xml" href="/favicon.svg"/>
<meta property="og:type" content="article"/>
<meta property="og:site_name" content="TrocaFig"/>
<meta property="og:locale" content="pt_BR"/>
<meta property="og:url" content="${url}"/>
<meta property="og:title" content="${esc(c.seoTitle)}"/>
<meta property="og:description" content="${esc(c.seoDescription)}"/>
<meta property="og:image" content="${SITE}/og.png"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:image" content="${SITE}/og.png"/>
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>${CSS}</style>
</head>
<body>
<div class="wrap">
  <header>
    <a class="logo" href="/"><span class="mark">TF</span> TrocaFig</a>
    <a href="/entrar?modo=cadastro">Criar conta grátis</a>
  </header>

  <main>
    <h1>${esc(c.seoTitle)}</h1>
    <ul class="meta">
      <li>${c.total} ${unidade}</li>
      <li>${esc(c.publisher)}</li>
      <li>Atualizado em 2026</li>
    </ul>
    <p>
      Esta é a numeração completa de ${esc(c.title)}${
        c.officialBase
          ? `, no formato impresso na carta (número/${c.officialBase}) — as secretas passam do total`
          : ""
      }. Marque no TrocaFig o que você
      tem repetido e o que ainda falta: a gente cruza a sua lista com a de outros
      colecionadores e mostra quem tem exatamente o que você precisa, priorizando
      quem está na sua cidade. É grátis e não precisa instalar nada.
    </p>
    <a class="cta" href="/entrar?modo=cadastro">Marcar minhas repetidas</a>

    ${c.groups.map((g) => groupHtml(c, g)).join("\n")}

    <h2>Outras coleções no TrocaFig</h2>
    <ul class="outros">${outros}</ul>
  </main>

  <footer>
    <p>
      <a href="/">TrocaFig</a> — complete sua coleção trocando, não comprando.
      Projeto independente, sem vínculo com ${esc(c.publisher)} ou qualquer
      entidade oficial. Marcas e nomes citados pertencem aos seus donos.
    </p>
  </footer>
</div>
</body>
</html>`;
}

// Página índice de /colecoes/ — sem ela o nginx devolve 403 no diretório (não
// há autoindex) e o hub das coleções não existiria para o crawler.
function hubHtml(): string {
  const url = `${SITE}/colecoes/`;
  const title = "Checklists de figurinhas e cards para trocar — TrocaFig";
  const desc =
    "Listas completas: álbum da Copa 2026 (980 figurinhas), Adrenalyn XL (630 cards) e Pokémon TCG Heróis Excelsos e Evoluções Prismáticas. Marque suas repetidas e troque de graça.";
  const cards = COLLECTIBLES.map(
    (c) => `<li><a href="/colecoes/${c.slug}/">${esc(c.title)} — ${c.total} ${
      c.kind === "album" ? "figurinhas" : "cards"
    } (${esc(c.publisher)})</a></li>`
  ).join("");

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<meta name="theme-color" content="#0A0A0A"/>
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}"/>
<link rel="canonical" href="${url}"/>
<link rel="icon" type="image/svg+xml" href="/favicon.svg"/>
<meta property="og:type" content="website"/>
<meta property="og:url" content="${url}"/>
<meta property="og:title" content="${esc(title)}"/>
<meta property="og:description" content="${esc(desc)}"/>
<meta property="og:image" content="${SITE}/og.png"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:image" content="${SITE}/og.png"/>
<style>${CSS}</style>
</head>
<body>
<div class="wrap">
  <header>
    <a class="logo" href="/"><span class="mark">TF</span> TrocaFig</a>
    <a href="/entrar?modo=cadastro">Criar conta grátis</a>
  </header>
  <main>
    <h1>Checklists para trocar suas repetidas</h1>
    <p>
      Escolha a sua coleção, confira a numeração completa e marque no TrocaFig o
      que você tem sobrando e o que ainda falta. A gente acha quem troca com
      você, de preferência na sua cidade. Grátis, sem instalar nada.
    </p>
    <ul class="outros">${cards}</ul>
    <a class="cta" href="/entrar?modo=cadastro">Marcar minhas repetidas</a>
  </main>
  <footer>
    <p><a href="/">TrocaFig</a> — complete sua coleção trocando, não comprando.
    Projeto independente, sem vínculo com Panini, Copag ou qualquer entidade oficial.</p>
  </footer>
</div>
</body>
</html>`;
}

export type EmittedFile = { fileName: string; source: string };

export function seoFiles(): EmittedFile[] {
  const files: EmittedFile[] = COLLECTIBLES.map((c) => ({
    fileName: `colecoes/${c.slug}/index.html`,
    source: pageHtml(c),
  }));

  files.push({ fileName: "colecoes/index.html", source: hubHtml() });

  const urls = [
    { loc: `${SITE}/`, priority: "1.0" },
    { loc: `${SITE}/colecoes/`, priority: "0.9" },
    ...COLLECTIBLES.map((c) => ({
      loc: `${SITE}/colecoes/${c.slug}/`,
      priority: "0.8",
    })),
  ];
  files.push({
    fileName: "sitemap.xml",
    source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `  <url><loc>${u.loc}</loc><changefreq>weekly</changefreq><priority>${u.priority}</priority></url>`
  )
  .join("\n")}
</urlset>
`,
  });

  // /app é tela autenticada: nada a indexar. /convite/<id> NÃO entra aqui de
  // propósito: bloquear no robots faria o crawler da Meta parar de buscar a
  // página e o convite compartilhado perderia o card (título/imagem) — o
  // canonical da home já consolida essas URLs para o Google.
  files.push({
    fileName: "robots.txt",
    source: `User-agent: *
Allow: /
Disallow: /app/

Sitemap: ${SITE}/sitemap.xml
`,
  });

  return files;
}
