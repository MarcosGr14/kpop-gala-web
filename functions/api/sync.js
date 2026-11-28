const MAX_BYTES = 1_500_000;
const RECORD_TYPES = ["canciones", "artistas", "albumes", "bsides"];
const ACCESS_KEY = /^[a-f0-9]{64}$/;

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

async function authorized(request, secret) {
  const supplied = request.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (!ACCESS_KEY.test(secret ?? "") || !ACCESS_KEY.test(supplied ?? "")) return false;
  const encoder = new TextEncoder();
  return crypto.subtle.timingSafeEqual(encoder.encode(supplied), encoder.encode(secret));
}

const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
const validId = id => (typeof id === "string" && id.length > 0 && id.length <= 128)
  || (Number.isSafeInteger(id) && id >= 0);

function validRows(rows) {
  return Array.isArray(rows)
    && rows.every(row => isObject(row) && validId(row.id))
    && new Set(rows.map(row => String(row.id))).size === rows.length;
}

function validSnapshot(snapshot) {
  return isObject(snapshot)
    && Object.keys(snapshot).every(key => ["data", "settings", "catalog", "seasons", "activeSeasonId", "hallOfFame"].includes(key))
    && isObject(snapshot.data)
    && Object.keys(snapshot.data).length === RECORD_TYPES.length
    && RECORD_TYPES.every(type => validRows(snapshot.data[type]))
    && validRows(snapshot.seasons)
    && snapshot.seasons.some(season => season.id === snapshot.activeSeasonId)
    && isObject(snapshot.settings)
    && isObject(snapshot.catalog)
    && isObject(snapshot.hallOfFame);
}

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;

  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let body = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return JSON.parse(body + decoder.decode());
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch {
    await reader.cancel().catch(() => {});
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function onRequest({ request, env }) {
  if (!env.BLOOMRANK_DB || !ACCESS_KEY.test(env.BLOOMRANK_SYNC_KEY ?? "")) {
    return json({ error: "sync_unavailable" }, 503);
  }
  if (!await authorized(request, env.BLOOMRANK_SYNC_KEY)) return json({ error: "unauthorized" }, 401);

  // Older clients silently drop profile photos and competition state when applying a snapshot.
  if (request.headers.get("X-BloomRank-Sync-Version") !== "2") {
    return json({ error: "update_required" }, 426);
  }

  if (request.method === "GET") {
    const state = await env.BLOOMRANK_DB.prepare(
      "SELECT revision, snapshot FROM bloomrank_sync WHERE id = 1"
    ).first();
    if (!state) return json({ error: "sync_unavailable" }, 503);
    return json({ revision: state.revision, snapshot: JSON.parse(state.snapshot) });
  }

  if (request.method !== "PUT") return json({ error: "method_not_allowed" }, 405);
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return json({ error: "invalid_origin" }, 403);
  }
  if (request.headers.get("Content-Type") !== "application/json") {
    return json({ error: "invalid_content_type" }, 415);
  }

  const body = await readBody(request);
  if (!Number.isSafeInteger(body?.revision) || body.revision < 0 || !validSnapshot(body.snapshot)) {
    return json({ error: "invalid_snapshot" }, 400);
  }

  const result = await env.BLOOMRANK_DB.prepare(
    "UPDATE bloomrank_sync SET snapshot = ?, revision = revision + 1 WHERE id = 1 AND revision = ?"
  ).bind(JSON.stringify(body.snapshot), body.revision).run();
  if (result.meta.changes !== 1) return json({ error: "revision_conflict" }, 409);
  return json({ revision: body.revision + 1 });
}
