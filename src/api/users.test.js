import test from "node:test";
import assert from "node:assert/strict";
import { getUsers } from "./users.js";

const FILTERS = {
  search: "",
  status: "",
  team: "",
  sort: "name",
  direction: "asc",
  page: 1,
  pageSize: 10,
};

const VALID_RESPONSE = {
  users: [],
  total: 0,
  page: 1,
  pageSize: 10,
  pageCount: 0,
  teams: [],
  stats: { total: 0, active: 0, pending: 0, teamCounts: {} },
};

function mockResponse(body) {
  return async () => ({
    ok: true,
    status: 200,
    json: async () => body,
  });
}

test("getUsers accepts the expected API response shape", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = mockResponse(VALID_RESPONSE);

  assert.deepEqual(await getUsers(FILTERS), VALID_RESPONSE);
});

test("getUsers rejects malformed successful responses", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = mockResponse({ users: [] });

  await assert.rejects(getUsers(FILTERS), /invalid employee list/i);
});
