// Agente CEO do TrocaFig: relatório diário por e-mail com métricas do produto,
// feedbacks dos usuários e erros do serviço nas últimas 24h.
//
// Roda dentro do container da API (tem DATABASE_URL e SMTP_* no env), disparado
// pelo cron da VPS — ver deploy/cron-trocafig.sh:
//   docker exec -e ERR_COUNT=... -e ERR_SAMPLE=... $(docker ps -q -f name=trocafig-api) \
//     node src/ceo-report.js
import { query, pool } from "./db.js";
import { CEO_REPORT_TO, escapeHtml, mailEnabled, sendMail } from "./mail.js";

if (!CEO_REPORT_TO) {
  console.error("CEO_REPORT_TO ausente no ambiente.");
  process.exit(1);
}
if (!mailEnabled()) {
  console.error("SMTP_HOST ausente no ambiente — sem como enviar o relatório.");
  process.exit(1);
}

const one = async (sql) => (await query(sql)).rows[0];
const all = async (sql) => (await query(sql)).rows;

const users = await one(`
  SELECT count(*)::int AS total,
         count(*) FILTER (WHERE created_at > now() - interval '24 hours')::int AS h24,
         count(*) FILTER (WHERE created_at > now() - interval '7 days')::int  AS d7
    FROM users`);

const marks = await one(`
  SELECT count(*)::int AS total,
         count(*) FILTER (WHERE updated_at > now() - interval '24 hours')::int AS h24,
         count(DISTINCT user_id)::int AS usuarios
    FROM collections`);

const porColecao = await all(`
  SELECT CASE
           WHEN sticker_id LIKE 'AXL:%'   THEN 'Adrenalyn XL Copa 2026'
           WHEN sticker_id LIKE 'ME2.5:%' THEN 'Pokémon Heróis Excelsos'
           WHEN sticker_id LIKE 'PRE:%'   THEN 'Pokémon Evol. Prismáticas'
           ELSE 'Álbum Copa 2026'
         END AS colecao,
         count(*)::int AS marcas,
         count(DISTINCT user_id)::int AS usuarios
    FROM collections GROUP BY 1 ORDER BY 2 DESC`);

const convs = await one(`
  SELECT count(*)::int AS total,
         count(*) FILTER (WHERE created_at > now() - interval '24 hours')::int AS h24,
         count(*) FILTER (WHERE last_message_at > now() - interval '7 days')::int AS ativas7d
    FROM conversations`);

const msgs = await one(`
  SELECT count(*)::int AS total,
         count(*) FILTER (WHERE created_at > now() - interval '24 hours')::int AS h24
    FROM messages`);

const trades = await one(`
  SELECT (SELECT count(DISTINCT conversation_id) FROM trade_confirmations)::int AS marcadas,
         (SELECT count(*) FROM (
            SELECT conversation_id FROM trade_confirmations
             GROUP BY conversation_id HAVING count(*) >= 2) t)::int AS confirmadas,
         (SELECT count(*) FROM trade_confirmations
           WHERE created_at > now() - interval '24 hours')::int AS h24
    FROM (SELECT 1) x`);

const push = await one(`
  SELECT count(*)::int AS assinaturas, count(DISTINCT user_id)::int AS usuarios
    FROM push_subscriptions`);

const cidades = await all(`
  SELECT p.uf, p.city_name, count(*)::int AS usuarios
    FROM profiles p GROUP BY 1, 2 ORDER BY 3 DESC, 1, 2 LIMIT 5`);

const feedbacks24h = await all(`
  SELECT f.kind, f.body, f.app_version, f.created_at,
         COALESCE(p.name, '(conta excluída)') AS name
    FROM feedback f
    LEFT JOIN profiles p ON p.user_id = f.user_id
   WHERE f.created_at > now() - interval '24 hours'
   ORDER BY f.created_at`);

const feedbackTotal = (await one(`SELECT count(*)::int AS n FROM feedback`)).n;

const errCount = Number(process.env.ERR_COUNT || 0);
const errSample = (process.env.ERR_SAMPLE || "").trim();

// ---- recomendações data-driven (heurísticas simples) ----
const recs = [];
const pushPct = users.total ? Math.round((100 * push.usuarios) / users.total) : 0;
if (pushPct < 30)
  recs.push(
    `Só ${push.usuarios}/${users.total} usuários (${pushPct}%) têm push ativo — acompanhar a conversão do banner de notificações; sem push, aviso de troca e de update não chegam.`
  );
if (users.h24 === 0 && users.d7 <= 1)
  recs.push(
    "Cadastros estagnados na semana — vale divulgar as coleções novas (Adrenalyn XL e Pokémon TCG) em grupos de troca e usar o convite por cidade."
  );
const bugs24h = feedbacks24h.filter((f) => f.kind === "bug").length;
if (bugs24h > 0)
  recs.push(`${bugs24h} bug(s) reportado(s) nas últimas 24h — priorizar triagem (detalhes abaixo).`);
if (convs.ativas7d === 0 && convs.total > 0)
  recs.push(
    "Nenhuma conversa ativa nos últimos 7 dias — considerar um broadcast de reativação (ex.: anunciar as coleções novas)."
  );
const novasColecoes = porColecao.filter((c) => c.colecao !== "Álbum Copa 2026");
if (novasColecoes.length === 0)
  recs.push(
    "Ninguém marcou itens das coleções novas ainda — broadcast apresentando cards Adrenalyn XL e Pokémon TCG pode destravar a adoção."
  );
if (errCount > 0)
  recs.push(`${errCount} linha(s) de erro no log da API nas últimas 24h — amostra no fim do e-mail.`);
if (!recs.length) recs.push("Sem alertas hoje. Métricas estáveis.");

// ---- composição do e-mail ----
const hoje = new Date().toLocaleDateString("pt-BR", {
  timeZone: "America/Sao_Paulo",
});
const kindLabel = (k) => (k === "bug" ? "🐞 Bug" : "💡 Sugestão");

const linhas = [
  ["Usuários", `${users.total} (+${users.h24} em 24h, +${users.d7} em 7d)`],
  ["Itens marcados", `${marks.total} por ${marks.usuarios} usuários (+${marks.h24} em 24h)`],
  ["Conversas", `${convs.total} (+${convs.h24} em 24h; ${convs.ativas7d} ativas em 7d)`],
  ["Mensagens", `${msgs.total} (+${msgs.h24} em 24h)`],
  [
    "Trocas realizadas",
    `${trades.confirmadas} confirmadas pelos dois lados · ${trades.marcadas} marcadas por pelo menos um (+${trades.h24} confirmações em 24h)`,
  ],
  ["Push", `${push.assinaturas} assinaturas de ${push.usuarios} usuários (${pushPct}% da base)`],
  ["Feedbacks", `${feedbacks24h.length} nas últimas 24h · ${feedbackTotal} no total`],
  ["Erros da API (24h)", String(errCount)],
];

const text = [
  `TrocaFig — Relatório CEO diário (${hoje})`,
  "",
  ...linhas.map(([k, v]) => `${k}: ${v}`),
  "",
  "Marcas por coleção:",
  ...porColecao.map((c) => `  - ${c.colecao}: ${c.marcas} marcas de ${c.usuarios} usuários`),
  "",
  "Top cidades:",
  ...cidades.map((c) => `  - ${c.city_name} · ${c.uf}: ${c.usuarios}`),
  "",
  "Recomendações:",
  ...recs.map((r) => `  - ${r}`),
  "",
  feedbacks24h.length
    ? "Feedbacks das últimas 24h:\n" +
      feedbacks24h
        .map(
          (f) =>
            `  [${kindLabel(f.kind)}] ${f.name} (v${f.app_version || "?"}):\n  ${f.body}`
        )
        .join("\n\n")
    : "Sem feedbacks nas últimas 24h.",
  errSample ? `\nAmostra de erros:\n${errSample}` : "",
].join("\n");

const html = `
<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:640px;margin:0 auto;color:#1a1a1a">
  <h2 style="margin:16px 0 4px">TrocaFig — Relatório CEO diário</h2>
  <p style="margin:0 0 16px;color:#666">${hoje} · trocafig.nutef.com</p>
  <table style="border-collapse:collapse;width:100%">
    ${linhas
      .map(
        ([k, v]) =>
          `<tr><td style="padding:6px 10px;border:1px solid #e5e5e5;font-weight:600;white-space:nowrap">${escapeHtml(k)}</td><td style="padding:6px 10px;border:1px solid #e5e5e5">${escapeHtml(v)}</td></tr>`
      )
      .join("")}
  </table>

  <h3 style="margin:20px 0 6px">Marcas por coleção</h3>
  <ul style="margin:0;padding-left:20px">
    ${porColecao.map((c) => `<li>${escapeHtml(c.colecao)}: <b>${c.marcas}</b> marcas de ${c.usuarios} usuários</li>`).join("")}
  </ul>

  <h3 style="margin:20px 0 6px">Top cidades</h3>
  <ul style="margin:0;padding-left:20px">
    ${cidades.map((c) => `<li>${escapeHtml(c.city_name)} · ${escapeHtml(c.uf)}: <b>${c.usuarios}</b></li>`).join("")}
  </ul>

  <h3 style="margin:20px 0 6px">Recomendações</h3>
  <ul style="margin:0;padding-left:20px">
    ${recs.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
  </ul>

  <h3 style="margin:20px 0 6px">Feedbacks das últimas 24h</h3>
  ${
    feedbacks24h.length
      ? feedbacks24h
          .map(
            (f) => `
    <div style="border:1px solid #e5e5e5;border-radius:8px;padding:10px 12px;margin:8px 0">
      <p style="margin:0 0 6px"><b>${kindLabel(f.kind)}</b> · ${escapeHtml(f.name)} · v${escapeHtml(f.app_version || "?")}</p>
      <p style="margin:0;white-space:pre-wrap">${escapeHtml(f.body)}</p>
    </div>`
          )
          .join("")
      : `<p style="color:#666">Nenhum.</p>`
  }
  ${
    errSample
      ? `<h3 style="margin:20px 0 6px">Amostra de erros (24h)</h3><pre style="background:#f5f5f5;padding:10px;border-radius:8px;font-size:12px;white-space:pre-wrap">${escapeHtml(errSample)}</pre>`
      : ""
  }
  <p style="margin:24px 0 8px;color:#999;font-size:12px">Agente CEO do TrocaFig — gerado automaticamente na VPS.</p>
</div>`;

const ok = await sendMail(
  CEO_REPORT_TO,
  `TrocaFig — Relatório CEO diário (${hoje})`,
  html,
  text
);
console.log(
  ok
    ? `relatório enviado para ${CEO_REPORT_TO} (${feedbacks24h.length} feedbacks, ${recs.length} recomendações)`
    : "relatório NÃO enviado (SMTP desabilitado)"
);
await pool.end();
process.exit(ok ? 0 : 1);
