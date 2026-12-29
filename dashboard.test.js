const test = require("node:test");
const assert = require("node:assert/strict");
const { clean, server } = require("./server");
const { summarize, compare } = require("./metrics");
const rows = clean(require("./service-usage.json"));

test("one record per observed service day, with the gateway gap preserved", () => {
  assert.equal(rows.length, 239);
  assert.equal(new Set(rows.map((r) => r.service + r.date)).size, 239);
  assert.equal(rows.filter((r) => r.service === "payments-api").length, 30);
  assert.ok(
    !rows.some((r) => r.service === "web-gateway" && r.date === "2026-10-19"),
  );
});
test("weight errors by request volume", () => {
  assert.equal(
    summarize([
      { requests: 10, errors: 1 },
      { requests: 90, errors: 0 },
    ]).rate,
    1,
  );
  assert.equal(summarize([]).rate, null);
});
test("compare complete windows only", () => {
  const dates = [...new Set(rows.map((r) => r.date))].sort();
  const search = rows.filter((r) => r.service === "search");
  assert.equal(compare(search, dates).delta.toFixed(2), "1.85");
  assert.equal(
    compare(
      rows.filter((r) => r.service === "web-gateway"),
      dates,
    ),
    null,
  );
  assert.equal(compare(search, dates.slice(-1)), null);
});
test("API serves cleaned data and limits file access", async (t) => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  assert.deepEqual(await (await fetch(base + "/api/usage")).json(), rows);
  assert.equal((await fetch(base + "/.git/config")).status, 404);
});
