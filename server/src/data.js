import { query } from "./db.js";

// Helpers de dados compartilhados entre index.js e push.js.

export async function getCollectionMap(userId) {
  const r = await query(
    "SELECT sticker_id, state FROM collections WHERE user_id = $1",
    [userId]
  );
  const map = {};
  for (const row of r.rows) map[row.sticker_id] = row.state;
  return map;
}

export async function loadUser(userId) {
  const r = await query(
    `SELECT u.id, u.email, p.name, p.uf, p.city_id, p.city_name, p.heart_team
       FROM users u JOIN profiles p ON p.user_id = u.id
      WHERE u.id = $1`,
    [userId]
  );
  if (!r.rows.length) return null;
  const row = r.rows[0];
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    uf: row.uf,
    cityId: row.city_id,
    cityName: row.city_name,
    heartTeam: row.heart_team,
    collection: await getCollectionMap(userId),
  };
}

export function publicUser(u) {
  return {
    id: u.id,
    name: u.name,
    uf: u.uf,
    cityId: u.cityId,
    cityName: u.cityName,
    heartTeam: u.heartTeam,
  };
}

export async function isBlockedBetween(u1, u2) {
  const r = await query(
    `SELECT 1 FROM blocks
      WHERE (blocker_id = $1 AND blocked_id = $2)
         OR (blocker_id = $2 AND blocked_id = $1) LIMIT 1`,
    [u1, u2]
  );
  return r.rows.length > 0;
}

export const orderedPair = (a, b) => (a < b ? [a, b] : [b, a]);
