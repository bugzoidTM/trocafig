// Broadcast de Web Push para TODAS as assinaturas (ex.: avisar de atualização).
// Roda dentro do container da API (tem DATABASE_URL e chaves VAPID no env):
//   docker exec $(docker ps -q -f name=trocafig-api) \
//     node src/broadcast.js "Título" "Corpo da mensagem" [/url]
import webpush from "web-push";
import { query, pool } from "./db.js";

const [, , title, body, url] = process.argv;
if (!title || !body) {
  console.error('uso: node src/broadcast.js "Título" "Corpo" [/url]');
  process.exit(1);
}

const PUB = process.env.VAPID_PUBLIC_KEY;
const PRIV = process.env.VAPID_PRIVATE_KEY;
const SUBJECT = process.env.VAPID_SUBJECT || "mailto:contato@nutef.com";
if (!PUB || !PRIV) {
  console.error("faltam VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY no ambiente.");
  process.exit(1);
}
webpush.setVapidDetails(SUBJECT, PUB, PRIV);

const payload = JSON.stringify({
  type: "update",
  title,
  body,
  url: url || "/",
});

const r = await query("SELECT endpoint, p256dh, auth FROM push_subscriptions");
let sent = 0;
let dead = 0;
for (const row of r.rows) {
  const subscription = {
    endpoint: row.endpoint,
    keys: { p256dh: row.p256dh, auth: row.auth },
  };
  try {
    await webpush.sendNotification(subscription, payload);
    sent++;
  } catch (e) {
    if (e && (e.statusCode === 404 || e.statusCode === 410)) {
      await query("DELETE FROM push_subscriptions WHERE endpoint = $1", [
        row.endpoint,
      ]).catch(() => {});
      dead++;
    } else {
      console.error("falha:", row.endpoint.slice(0, 60), e?.statusCode || e);
    }
  }
}
console.log(
  `broadcast: ${sent} enviadas, ${dead} assinaturas mortas removidas, ${r.rows.length} no total.`
);
await pool.end();
