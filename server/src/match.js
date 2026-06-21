// Lógica de match — espelha src/lib/match.ts do frontend.
// Mesma-cidade por city_id (fallback uf + cityName normalizado), nunca só texto.

function idsByState(collection, state) {
  const set = new Set();
  for (const id in collection) if (collection[id] === state) set.add(id);
  return set;
}

export function normalizeCity(name) {
  // NFD decompõe acentos em marcas combinantes (categoria Unicode "M"), que removemos.
  return (name || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase();
}

export function isSameCity(a, b) {
  if (a.cityId && b.cityId) return String(a.cityId) === String(b.cityId);
  if (a.uf && b.uf && a.cityName && b.cityName) {
    return a.uf === b.uf && normalizeCity(a.cityName) === normalizeCity(b.cityName);
  }
  return false;
}

export function computeMatch(me, other) {
  const myNeed = idsByState(me.collection, "need");
  const myHave = idsByState(me.collection, "have");
  const theirHave = idsByState(other.collection, "have");
  const theirNeed = idsByState(other.collection, "need");

  const theyHaveForMe = [...myNeed].filter((id) => theirHave.has(id));
  const iHaveForThem = [...myHave].filter((id) => theirNeed.has(id));

  const sameCity = isSameCity(me, other);
  const mutual = Math.min(theyHaveForMe.length, iHaveForThem.length);
  const total = theyHaveForMe.length + iHaveForThem.length;
  const score = total + mutual * 2 + (sameCity ? 3 : 0);

  return { theyHaveForMe, iHaveForThem, sameCity, score };
}

export function hasRealMatch(m) {
  return m.theyHaveForMe.length > 0 || m.iHaveForThem.length > 0;
}
