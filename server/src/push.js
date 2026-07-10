import webpush from "web-push";
import { query } from "./db.js";
import { loadUser } from "./data.js";
import { computeMatch, hasRealMatch } from "./match.js";

const PUB = process.env.VAPID_PUBLIC_KEY;
const PRIV = process.env.VAPID_PRIVATE_KEY;
const SUBJECT = process.env.VAPID_SUBJECT || "mailto:contato@nutef.com";
const enabled = !!(PUB && PRIV);

if (enabled) {
  webpush.setVapidDetails(SUBJECT, PUB, PRIV);
  console.log("Web Push habilitado.");
} else {
  console.warn("Web Push DESABILITADO (faltam VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY).");
}

export const pushEnabled = () => enabled;
export const vapidPublicKey = () => PUB || null;

export async function saveSubscription(userId, sub) {
  if (!sub || !sub.endpoint) return;
  const keys = sub.keys || {};
  await query(
    `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (endpoint)
     DO UPDATE SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`,
    [userId, sub.endpoint, keys.p256dh || "", keys.auth || ""]
  );
}

export async function removeSubscription(endpoint) {
  if (!endpoint) return;
  await query("DELETE FROM push_subscriptions WHERE endpoint = $1", [endpoint]);
}

// Envia uma notificação para todas as assinaturas do usuário (e remove as mortas).
export async function sendToUser(userId, payload) {
  if (!enabled) return;
  const r = await query(
    "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1",
    [userId]
  );
  await Promise.all(
    r.rows.map(async (row) => {
      const subscription = {
        endpoint: row.endpoint,
        keys: { p256dh: row.p256dh, auth: row.auth },
      };
      try {
        await webpush.sendNotification(subscription, JSON.stringify(payload));
      } catch (e) {
        if (e && (e.statusCode === 404 || e.statusCode === 410)) {
          await query("DELETE FROM push_subscriptions WHERE endpoint = $1", [
            row.endpoint,
          ]).catch(() => {});
        }
      }
    })
  );
}

export function messagePayload(senderName, body, conversationId) {
  return {
    type: "message",
    title: senderName || "Nova mensagem",
    body: body.length > 120 ? body.slice(0, 117) + "…" : body,
    url: `/app/conversas/${conversationId}`,
  };
}

export function tradePayload(otherName, conversationId, confirmed) {
  return {
    type: "trade",
    title: confirmed ? "Troca confirmada! 🎉" : "Troca realizada 🤝",
    body: confirmed
      ? `Vocês dois confirmaram a troca. Bom negócio!`
      : `${otherName || "Seu match"} marcou a troca de vocês como realizada. Confirme no app!`,
    url: `/app/conversas/${conversationId}`,
  };
}

function matchPayload(other) {
  return {
    type: "match",
    title: "Novo match no TrocaFig!",
    body: `${other.name} tem figurinhas para trocar com você.`,
    url: "/app/matches",
  };
}

// Debounce por usuário: após marcar figurinhas, checa novos matches uma vez.
const timers = new Map();

export function scheduleMatchCheck(userId) {
  if (timers.has(userId)) clearTimeout(timers.get(userId));
  timers.set(
    userId,
    setTimeout(() => {
      timers.delete(userId);
      checkNewMatches(userId).catch((e) => console.error("checkNewMatches", e));
    }, 6000)
  );
}

async function checkNewMatches(userId) {
  const me = await loadUser(userId);
  if (!me) return;

  const profiles = await query(
    `SELECT p.user_id FROM profiles p
      WHERE p.user_id <> $1
        AND p.user_id NOT IN (
          SELECT blocked_id FROM blocks WHERE blocker_id = $1
          UNION
          SELECT blocker_id FROM blocks WHERE blocked_id = $1
        )`,
    [userId]
  );

  for (const row of profiles.rows) {
    const other = await loadUser(row.user_id);
    if (!other) continue;
    if (!hasRealMatch(computeMatch(me, other))) continue;

    const [low, high] =
      userId < row.user_id ? [userId, row.user_id] : [row.user_id, userId];
    const ins = await query(
      `INSERT INTO match_notifications (user_low, user_high)
       VALUES ($1, $2)
       ON CONFLICT (user_low, user_high) DO NOTHING
       RETURNING id`,
      [low, high]
    );
    if (ins.rows.length) {
      // par novo → notifica os dois lados
      await sendToUser(userId, matchPayload(other));
      await sendToUser(row.user_id, matchPayload(me));
    }
  }
}
