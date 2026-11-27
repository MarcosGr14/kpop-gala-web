const BLOOMRANK_SYNC_TYPES = ["canciones", "artistas", "albumes", "bsides"];
const BLOOMRANK_SYNC_SECTIONS = ["settings", "catalog", "seasons", "activeSeasonId", "hallOfFame"];

function bloomrankEqual(left, right) {
  if (left === right) return true;
  if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;
  if (Array.isArray(left) !== Array.isArray(right)) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length
    && keys.every(key => Object.hasOwn(right, key) && bloomrankEqual(left[key], right[key]));
}

function bloomrankMerge(base, local, remote, preference) {
  const conflicts = [];
  const choose = (before, here, there, label) => {
    if (bloomrankEqual(here, before)) return there;
    if (bloomrankEqual(there, before) || bloomrankEqual(here, there)) return here;
    conflicts.push(label);
    return preference === "remote" ? there : here;
  };
  const snapshot = { data: {} };
  for (const type of BLOOMRANK_SYNC_TYPES) {
    const rows = [base, local, remote].map(state => new Map(state.data[type].map(row => [String(row.id), row])));
    const [before, here, there] = rows;
    const ids = new Set([...there.keys(), ...here.keys(), ...before.keys()]);
    snapshot.data[type] = [...ids].map(id => choose(before.get(id), here.get(id), there.get(id), type)).filter(Boolean);
  }
  for (const section of BLOOMRANK_SYNC_SECTIONS) {
    snapshot[section] = choose(base[section], local[section], remote[section], section);
  }
  // Keep the active season valid when a concurrent change removed that season.
  if (!snapshot.seasons.some(season => season.id === snapshot.activeSeasonId)) {
    conflicts.push("activeSeasonId");
    const preferred = preference === "remote" ? remote : local;
    snapshot.seasons = preferred.seasons;
    snapshot.activeSeasonId = preferred.activeSeasonId;
  }
  return { snapshot, conflicts };
}
