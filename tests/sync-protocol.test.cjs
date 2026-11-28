const test = require("node:test");
const assert = require("node:assert/strict");
const { timingSafeEqual } = require("node:crypto");

test("outdated clients can neither pull nor write synced data", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(crypto.subtle, "timingSafeEqual");
  // Cloudflare extends SubtleCrypto with this method. Node exposes it directly.
  Object.defineProperty(crypto.subtle, "timingSafeEqual", {
    configurable: true,
    value: timingSafeEqual,
  });
  try {
    const { onRequest } = await import("../functions/api/sync.js");
    const key = "a".repeat(64);
    const env = {
      BLOOMRANK_SYNC_KEY: key,
      BLOOMRANK_DB: {
        prepare() {
          return { first: async () => ({ revision: 0, snapshot: null }) };
        },
      },
    };
    const url = "https://bloomrank.example/api/sync";
    const authorization = { Authorization: `Bearer ${key}` };
    for (const method of ["GET", "PUT"]) {
      const response = await onRequest({ request: new Request(url, { method, headers: authorization }), env });
      assert.equal(response.status, 426);
      assert.deepEqual(await response.json(), { error: "update_required" });
    }
    assert.equal((await onRequest({ request: new Request(url), env })).status, 401);
    const headers = { ...authorization, "X-BloomRank-Sync-Version": "2" };
    const response = await onRequest({ request: new Request(url, { headers }), env });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { revision: 0, snapshot: null });
  } finally {
    if (descriptor) Object.defineProperty(crypto.subtle, "timingSafeEqual", descriptor);
    else delete crypto.subtle.timingSafeEqual;
  }
});
