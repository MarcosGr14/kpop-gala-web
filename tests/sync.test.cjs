const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const code = readFileSync(join(__dirname, "../kpop-gala-web/js/sync-merge.js"), "utf8");
const merge = runInNewContext(code + "\nbloomrankMerge;");
const state = (canciones = []) => ({
  data: { canciones, artistas: [], albumes: [], bsides: [] },
  settings: {}, catalog: {}, hallOfFame: {},
  seasons: [{ id: "2026" }], activeSeasonId: "2026",
});
const ids = result => Array.from(result.snapshot.data.canciones, row => row.id);

test("sync merges independent additions and deletions without losing changes", () => {
  const original = { id: "old", puntaje: 5 };
  const result = merge(state([original]), state([{ id: "mobile" }]), state([original, { id: "web" }]));
  assert.deepEqual(ids(result), ["web", "mobile"]);
  assert.equal(result.conflicts.length, 0);
});

test("sync reports concurrent edits and preserves unrelated changes after resolution", () => {
  const base = state([{ id: "entry", puntaje: 5 }]);
  const local = state([{ id: "entry", puntaje: 10 }, { id: "mobile" }]);
  const remote = state([{ id: "entry", puntaje: 20 }, { id: "web" }]);
  assert.deepEqual(Array.from(merge(base, local, remote).conflicts), ["canciones"]);
  const resolved = merge(base, local, remote, "remote");
  assert.equal(resolved.snapshot.data.canciones[0].puntaje, 20);
  assert.deepEqual(ids(resolved), ["entry", "web", "mobile"]);
});
