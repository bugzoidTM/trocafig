import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { migrate, query, pool } from "./db.js";
import {
  hashPassword,
  verifyPassword,
  requireAuth,
  setAuthCookie,
  clearAuthCookie,
} from "./auth.js";
import { computeMatch, hasRealMatch } from "./match.js";
import {
  getCollectionMap,
  loadUser,
  publicUser,
  isBlockedBetween,
  orderedPair,
} from "./data.js";
import {
  pushEnabled,
  vapidPublicKey,
  saveSubscription,
  removeSubscription,
  sendToUser,
  messagePayload,
  tradePayload,
  scheduleMatchCheck,
} from "./push.js";
import { CEO_REPORT_TO, escapeHtml, sendMail } from "./mail.js";

const app = express();
app.set("trust proxy", 1); // atrás do Traefik (X-Forwarded-For)

// CORS restrito: só a origem do app (e same-origin/curl, sem header Origin).
const ALLOWED_ORIGINS = (
  process.env.CORS_ORIGINS || "https://trocafig.nutef.com"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "256kb" }));
app.use(cookieParser());

const wrap = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((err) => {
    console.error(err);
    res.status(500).json({ error: "Erro interno." });
  });

// ---------- rate limiters ----------

const limiterOpts = { standardHeaders: true, legacyHeaders: false };
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  ...limiterOpts,
  message: { error: "Muitas tentativas. Tente de novo em alguns minutos." },
});
const messageLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  ...limiterOpts,
  message: { error: "Você está enviando mensagens rápido demais." },
});
const safetyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 40,
  ...limiterOpts,
  message: { error: "Muitas ações em pouco tempo. Tente mais tarde." },
});
// bucket próprio (por usuário) para não consumir o limite das ações de
// segurança (/blocks, /reports) — a rota roda depois do requireAuth
const feedbackLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => String(req.userId),
  ...limiterOpts,
  message: { error: "Muitos envios em pouco tempo. Tente mais tarde." },
});

// ---------- helpers ----------

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (s) => typeof s === "string" && UUID_RE.test(s);

function validSignup(b) {
  if (!b || typeof b !== "object") return "Dados inválidos.";
  const req = ["name", "email", "password", "uf", "cityId", "cityName", "heartTeam"];
  for (const k of req) if (!b[k] || !String(b[k]).trim()) return "Preencha todos os campos.";
  if (!/^\S+@\S+\.\S+$/.test(b.email)) return "E-mail inválido.";
  if (String(b.password).length < 4) return "A senha precisa de pelo menos 4 caracteres.";
  return null;
}

// ---------- health ----------

app.get("/health", (_req, res) => res.json({ ok: true }));

// ---------- auth ----------

app.post(
  "/auth/signup",
  authLimiter,
  wrap(async (req, res) => {
    const b = req.body || {};
    const err = validSignup(b);
    if (err) return res.status(400).json({ error: err });

    const email = String(b.email).trim().toLowerCase();
    const exists = await query("SELECT 1 FROM users WHERE email = $1", [email]);
    if (exists.rows.length)
      return res.status(409).json({ error: "Esse e-mail já está cadastrado." });

    // referral (item 3): só usa se for um usuário válido e diferente
    let invitedBy = null;
    if (isUuid(b.invitedBy)) {
      const inv = await query("SELECT 1 FROM users WHERE id = $1", [b.invitedBy]);
      if (inv.rows.length) invitedBy = b.invitedBy;
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const u = await client.query(
        "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id",
        [email, await hashPassword(String(b.password))]
      );
      const userId = u.rows[0].id;
      await client.query(
        `INSERT INTO profiles (user_id, name, uf, city_id, city_name, heart_team, invited_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          userId,
          String(b.name).trim(),
          String(b.uf).trim(),
          String(b.cityId).trim(),
          String(b.cityName).trim(),
          String(b.heartTeam).trim(),
          invitedBy,
        ]
      );
      await client.query("COMMIT");
      setAuthCookie(res, userId);
      return res.status(201).json({ user: await loadUser(userId) });
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
  })
);

app.post(
  "/auth/login",
  authLimiter,
  wrap(async (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const r = await query(
      "SELECT id, password_hash FROM users WHERE email = $1",
      [email]
    );
    // mensagem genérica: não revela se o e-mail existe (anti-enumeração)
    const invalid = () =>
      res.status(401).json({ error: "E-mail ou senha inválidos." });
    if (!r.rows.length) return invalid();
    const ok = await verifyPassword(password, r.rows[0].password_hash);
    if (!ok) return invalid();
    setAuthCookie(res, r.rows[0].id);
    return res.json({ user: await loadUser(r.rows[0].id) });
  })
);

app.post("/auth/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

app.get(
  "/auth/me",
  requireAuth,
  wrap(async (req, res) => {
    const user = await loadUser(req.userId);
    if (!user) return res.status(404).json({ error: "Usuário não encontrado." });
    return res.json({ user });
  })
);

app.delete(
  "/auth/account",
  requireAuth,
  wrap(async (req, res) => {
    await query("DELETE FROM users WHERE id = $1", [req.userId]);
    clearAuthCookie(res);
    return res.json({ ok: true });
  })
);

// ---------- profile ----------

app.put(
  "/profile",
  requireAuth,
  wrap(async (req, res) => {
    const b = req.body || {};
    for (const k of ["name", "uf", "cityId", "cityName", "heartTeam"])
      if (!b[k] || !String(b[k]).trim())
        return res.status(400).json({ error: "Preencha todos os campos." });
    await query(
      `UPDATE profiles
          SET name = $2, uf = $3, city_id = $4, city_name = $5, heart_team = $6,
              updated_at = now()
        WHERE user_id = $1`,
      [
        req.userId,
        String(b.name).trim(),
        String(b.uf).trim(),
        String(b.cityId).trim(),
        String(b.cityName).trim(),
        String(b.heartTeam).trim(),
      ]
    );
    return res.json({ user: await loadUser(req.userId) });
  })
);

// ---------- collection ----------

app.get(
  "/collection",
  requireAuth,
  wrap(async (req, res) => {
    return res.json({ collection: await getCollectionMap(req.userId) });
  })
);

app.put(
  "/collection/:stickerId",
  requireAuth,
  wrap(async (req, res) => {
    const stickerId = String(req.params.stickerId);
    const state = req.body?.state ?? null;
    if (state === null) {
      await query(
        "DELETE FROM collections WHERE user_id = $1 AND sticker_id = $2",
        [req.userId, stickerId]
      );
    } else if (state === "have" || state === "need") {
      await query(
        `INSERT INTO collections (user_id, sticker_id, state)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, sticker_id)
         DO UPDATE SET state = EXCLUDED.state, updated_at = now()`,
        [req.userId, stickerId, state]
      );
    } else {
      return res.status(400).json({ error: "Estado inválido." });
    }
    scheduleMatchCheck(req.userId); // avisa novos matches (debounced)
    return res.json({ ok: true });
  })
);

// ---------- matches ----------

app.get(
  "/matches",
  requireAuth,
  wrap(async (req, res) => {
    const me = await loadUser(req.userId);
    if (!me) return res.status(404).json({ error: "Usuário não encontrado." });

    const profiles = await query(
      `SELECT p.user_id, p.name, p.uf, p.city_id, p.city_name, p.heart_team
         FROM profiles p
        WHERE p.user_id <> $1
          AND p.user_id NOT IN (
            SELECT blocked_id FROM blocks WHERE blocker_id = $1
            UNION
            SELECT blocker_id FROM blocks WHERE blocked_id = $1
          )`,
      [req.userId]
    );
    if (!profiles.rows.length) return res.json({ matches: [] });

    const ids = profiles.rows.map((r) => r.user_id);
    const cols = await query(
      "SELECT user_id, sticker_id, state FROM collections WHERE user_id = ANY($1)",
      [ids]
    );
    const byUser = new Map();
    for (const id of ids) byUser.set(id, {});
    for (const row of cols.rows) byUser.get(row.user_id)[row.sticker_id] = row.state;

    const matches = profiles.rows
      .map((r) => {
        const other = {
          id: r.user_id,
          name: r.name,
          uf: r.uf,
          cityId: r.city_id,
          cityName: r.city_name,
          heartTeam: r.heart_team,
          collection: byUser.get(r.user_id) || {},
        };
        return { user: publicUser(other), ...computeMatch(me, other) };
      })
      .filter(hasRealMatch)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.sameCity !== b.sameCity) return a.sameCity ? -1 : 1;
        return b.theyHaveForMe.length - a.theyHaveForMe.length;
      });

    return res.json({ matches });
  })
);

app.get(
  "/matches/:otherId",
  requireAuth,
  wrap(async (req, res) => {
    const me = await loadUser(req.userId);
    const other = await loadUser(req.params.otherId);
    if (!me || !other)
      return res.status(404).json({ error: "Usuário não encontrado." });
    return res.json({ user: publicUser(other), ...computeMatch(me, other) });
  })
);

// ---------- conversations ----------

app.post(
  "/conversations",
  requireAuth,
  wrap(async (req, res) => {
    const otherId = String(req.body?.otherUserId || "");
    if (!otherId || otherId === req.userId)
      return res.status(400).json({ error: "Usuário inválido." });

    const me = await loadUser(req.userId);
    const other = await loadUser(otherId);
    if (!other) return res.status(404).json({ error: "Usuário não encontrado." });
    if (await isBlockedBetween(req.userId, otherId))
      return res.status(403).json({ error: "Conversa indisponível." });
    if (!hasRealMatch(computeMatch(me, other)))
      return res
        .status(403)
        .json({ error: "Vocês ainda não têm uma troca compatível." });

    const [a, b] = orderedPair(req.userId, otherId);
    await query(
      `INSERT INTO conversations (user_a_id, user_b_id)
       VALUES ($1, $2) ON CONFLICT (user_a_id, user_b_id) DO NOTHING`,
      [a, b]
    );
    const c = await query(
      "SELECT id, last_message_at FROM conversations WHERE user_a_id = $1 AND user_b_id = $2",
      [a, b]
    );
    return res.status(201).json({
      conversation: {
        id: c.rows[0].id,
        lastMessageAt: c.rows[0].last_message_at,
        otherUser: publicUser(other),
      },
    });
  })
);

app.get(
  "/conversations",
  requireAuth,
  wrap(async (req, res) => {
    const r = await query(
      `SELECT c.id, c.last_message_at,
              other.user_id AS other_id, other.name, other.uf,
              other.city_id, other.city_name, other.heart_team,
              (SELECT body FROM messages m WHERE m.conversation_id = c.id
                ORDER BY m.created_at DESC LIMIT 1) AS last_body,
              (SELECT count(*) FROM messages m
                WHERE m.conversation_id = c.id AND m.sender_id <> $1
                  AND m.read_at IS NULL) AS unread,
              (SELECT count(*) FROM trade_confirmations t
                WHERE t.conversation_id = c.id) AS trade_confs,
              (SELECT count(*) FROM trade_confirmations t
                WHERE t.conversation_id = c.id AND t.user_id = $1) AS trade_mine
         FROM conversations c
         JOIN profiles other
           ON other.user_id = CASE WHEN c.user_a_id = $1 THEN c.user_b_id ELSE c.user_a_id END
        WHERE c.user_a_id = $1 OR c.user_b_id = $1
        ORDER BY c.last_message_at DESC`,
      [req.userId]
    );
    const conversations = r.rows.map((row) => ({
      id: row.id,
      lastMessageAt: row.last_message_at,
      lastBody: row.last_body,
      unread: Number(row.unread) || 0,
      tradeDoneByMe: Number(row.trade_mine) > 0,
      tradeDoneByOther: Number(row.trade_confs) - Number(row.trade_mine) > 0,
      tradeConfirmed: Number(row.trade_confs) >= 2,
      otherUser: {
        id: row.other_id,
        name: row.name,
        uf: row.uf,
        cityId: row.city_id,
        cityName: row.city_name,
        heartTeam: row.heart_team,
      },
    }));
    return res.json({ conversations });
  })
);

// Status do botão "Troca realizada" numa conversa, do ponto de vista de userId.
async function tradeStatus(convId, userId) {
  const r = await query(
    "SELECT user_id, created_at FROM trade_confirmations WHERE conversation_id = $1",
    [convId]
  );
  const mine = r.rows.find((x) => x.user_id === userId);
  const other = r.rows.find((x) => x.user_id !== userId);
  return {
    tradeDoneByMe: !!mine,
    tradeDoneByOther: !!other,
    tradeConfirmed: !!(mine && other),
  };
}

async function loadConversationFor(convId, userId) {
  if (!isUuid(convId)) return null;
  const r = await query(
    `SELECT c.id, c.user_a_id, c.user_b_id, c.last_message_at,
            other.user_id AS other_id, other.name, other.uf,
            other.city_id, other.city_name, other.heart_team
       FROM conversations c
       JOIN profiles other
         ON other.user_id = CASE WHEN c.user_a_id = $2 THEN c.user_b_id ELSE c.user_a_id END
      WHERE c.id = $1 AND (c.user_a_id = $2 OR c.user_b_id = $2)`,
    [convId, userId]
  );
  return r.rows[0] || null;
}

app.get(
  "/conversations/:id",
  requireAuth,
  wrap(async (req, res) => {
    const row = await loadConversationFor(req.params.id, req.userId);
    if (!row) return res.status(404).json({ error: "Conversa não encontrada." });
    const trade = await tradeStatus(row.id, req.userId);
    return res.json({
      conversation: {
        id: row.id,
        lastMessageAt: row.last_message_at,
        ...trade,
        otherUser: {
          id: row.other_id,
          name: row.name,
          uf: row.uf,
          cityId: row.city_id,
          cityName: row.city_name,
          heartTeam: row.heart_team,
        },
      },
    });
  })
);

// Marca a troca desta conversa como realizada (idempotente por usuário).
// Quando os DOIS participantes marcam, a troca fica "confirmada".
app.post(
  "/conversations/:id/trade-done",
  requireAuth,
  safetyLimiter,
  wrap(async (req, res) => {
    const row = await loadConversationFor(req.params.id, req.userId);
    if (!row) return res.status(404).json({ error: "Conversa não encontrada." });
    if (await isBlockedBetween(req.userId, row.other_id))
      return res.status(403).json({ error: "Conversa indisponível." });

    const ins = await query(
      `INSERT INTO trade_confirmations (conversation_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT (conversation_id, user_id) DO NOTHING
       RETURNING id`,
      [row.id, req.userId]
    );
    const trade = await tradeStatus(row.id, req.userId);

    if (ins.rows.length) {
      const me = await query("SELECT name FROM profiles WHERE user_id = $1", [
        req.userId,
      ]);
      sendToUser(
        row.other_id,
        tradePayload(me.rows[0]?.name, row.id, trade.tradeConfirmed)
      ).catch(() => {});
    }
    return res.json(trade);
  })
);

app.get(
  "/conversations/:id/messages",
  requireAuth,
  wrap(async (req, res) => {
    const row = await loadConversationFor(req.params.id, req.userId);
    if (!row) return res.status(404).json({ error: "Conversa não encontrada." });
    await query(
      `UPDATE messages SET read_at = now()
        WHERE conversation_id = $1 AND sender_id <> $2 AND read_at IS NULL`,
      [req.params.id, req.userId]
    );
    const r = await query(
      `SELECT id, sender_id, body, created_at, read_at
         FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC`,
      [req.params.id]
    );
    const messages = r.rows.map((m) => ({
      id: m.id,
      senderId: m.sender_id,
      body: m.body,
      createdAt: m.created_at,
      readAt: m.read_at,
      mine: m.sender_id === req.userId,
    }));
    return res.json({ messages });
  })
);

app.post(
  "/conversations/:id/messages",
  requireAuth,
  messageLimiter,
  wrap(async (req, res) => {
    const body = String(req.body?.body || "").trim();
    if (!body) return res.status(400).json({ error: "Mensagem vazia." });
    if (body.length > 2000)
      return res.status(400).json({ error: "Mensagem muito longa." });

    const row = await loadConversationFor(req.params.id, req.userId);
    if (!row) return res.status(404).json({ error: "Conversa não encontrada." });
    if (await isBlockedBetween(req.userId, row.other_id))
      return res.status(403).json({ error: "Conversa indisponível." });

    const m = await query(
      `INSERT INTO messages (conversation_id, sender_id, body)
       VALUES ($1, $2, $3) RETURNING id, sender_id, body, created_at, read_at`,
      [req.params.id, req.userId, body]
    );
    await query(
      "UPDATE conversations SET last_message_at = now() WHERE id = $1",
      [req.params.id]
    );

    // push para o destinatário (caixa de correio)
    const sender = await query(
      "SELECT name FROM profiles WHERE user_id = $1",
      [req.userId]
    );
    sendToUser(
      row.other_id,
      messagePayload(sender.rows[0]?.name, body, req.params.id)
    ).catch(() => {});

    const msg = m.rows[0];
    return res.status(201).json({
      message: {
        id: msg.id,
        senderId: msg.sender_id,
        body: msg.body,
        createdAt: msg.created_at,
        readAt: msg.read_at,
        mine: true,
      },
    });
  })
);

// ---------- segurança ----------

app.post(
  "/blocks",
  requireAuth,
  safetyLimiter,
  wrap(async (req, res) => {
    const blockedId = String(req.body?.blockedId || "");
    if (!isUuid(blockedId) || blockedId === req.userId)
      return res.status(400).json({ error: "Usuário inválido." });
    await query(
      `INSERT INTO blocks (blocker_id, blocked_id) VALUES ($1, $2)
       ON CONFLICT (blocker_id, blocked_id) DO NOTHING`,
      [req.userId, blockedId]
    );
    return res.json({ ok: true });
  })
);

app.post(
  "/reports",
  requireAuth,
  safetyLimiter,
  wrap(async (req, res) => {
    const conversationId = isUuid(req.body?.conversationId)
      ? req.body.conversationId
      : null;
    const reason = req.body?.reason ? String(req.body.reason).slice(0, 1000) : null;
    await query(
      "INSERT INTO reports (reporter_id, conversation_id, reason) VALUES ($1, $2, $3)",
      [req.userId, conversationId, reason]
    );
    return res.json({ ok: true });
  })
);

// Bugs e sugestões dos usuários (triagem via psql na VPS)
app.post(
  "/feedback",
  requireAuth,
  feedbackLimiter,
  wrap(async (req, res) => {
    const kind =
      req.body?.kind === "bug"
        ? "bug"
        : req.body?.kind === "sugestao"
          ? "sugestao"
          : null;
    if (!kind) return res.status(400).json({ error: "Tipo inválido." });
    const body = String(req.body?.body || "").trim();
    if (!body) return res.status(400).json({ error: "Escreva sua mensagem." });
    if (body.length > 2000)
      return res.status(400).json({ error: "Mensagem muito longa." });
    const appVersion = req.body?.appVersion
      ? String(req.body.appVersion).slice(0, 40)
      : null;
    await query(
      "INSERT INTO feedback (user_id, kind, body, app_version) VALUES ($1, $2, $3, $4)",
      [req.userId, kind, body, appVersion]
    );

    // encaminha na hora para o e-mail do CEO (assíncrono; falha não afeta o usuário)
    if (CEO_REPORT_TO) {
      query("SELECT name FROM profiles WHERE user_id = $1", [req.userId])
        .then((r) => {
          const who = r.rows[0]?.name || "usuário";
          const label = kind === "bug" ? "🐞 Bug" : "💡 Sugestão";
          return sendMail(
            CEO_REPORT_TO,
            `TrocaFig — ${label} de ${who}`,
            `<p><b>${label}</b> · ${escapeHtml(who)} · v${escapeHtml(appVersion || "?")}</p>` +
              `<p style="white-space:pre-wrap">${escapeHtml(body)}</p>`,
            `${label} de ${who} (v${appVersion || "?"}):\n\n${body}`
          );
        })
        .catch((e) => console.error("feedback mail:", e?.message || e));
    }

    return res.status(201).json({ ok: true });
  })
);

// ---------- web push + notificações ----------

app.get("/push/public-key", (_req, res) =>
  res.json({ key: vapidPublicKey(), enabled: pushEnabled() })
);

app.post(
  "/push/subscribe",
  requireAuth,
  wrap(async (req, res) => {
    await saveSubscription(req.userId, req.body?.subscription);
    return res.json({ ok: true });
  })
);

app.post(
  "/push/unsubscribe",
  requireAuth,
  wrap(async (req, res) => {
    await removeSubscription(req.body?.endpoint);
    return res.json({ ok: true });
  })
);

app.get(
  "/notifications/summary",
  requireAuth,
  wrap(async (req, res) => {
    const unread = await query(
      `SELECT count(*) AS n FROM messages m
         JOIN conversations c ON c.id = m.conversation_id
        WHERE (c.user_a_id = $1 OR c.user_b_id = $1)
          AND m.sender_id <> $1 AND m.read_at IS NULL`,
      [req.userId]
    );
    const newMatches = await query(
      `SELECT count(*) AS n FROM match_notifications mn
        WHERE (mn.user_low = $1 OR mn.user_high = $1)
          AND mn.created_at > COALESCE(
            (SELECT matches_seen_at FROM profiles WHERE user_id = $1),
            'epoch'::timestamptz)`,
      [req.userId]
    );
    return res.json({
      unreadMessages: Number(unread.rows[0].n) || 0,
      newMatches: Number(newMatches.rows[0].n) || 0,
      pushEnabled: pushEnabled(),
    });
  })
);

app.post(
  "/notifications/matches-seen",
  requireAuth,
  wrap(async (req, res) => {
    await query(
      "UPDATE profiles SET matches_seen_at = now() WHERE user_id = $1",
      [req.userId]
    );
    return res.json({ ok: true });
  })
);

// ---------- start ----------

const PORT = process.env.PORT || 8080;

migrate()
  .then(() => {
    app.listen(PORT, () => console.log(`trocafig-api ouvindo na porta ${PORT}`));
  })
  .catch((err) => {
    console.error("Falha na migration:", err);
    process.exit(1);
  });
