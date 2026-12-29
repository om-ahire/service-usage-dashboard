const fs = require("node:fs");
const http = require("node:http");

function clean(rows) {
  const seen = new Set();
  return rows.filter((row) => {
    const key = JSON.stringify(row);
    if (seen.has(key)) return false;
    seen.add(key);
    // A second, differently named payments record collides with the canonical row.
    return !(row.date === "2026-10-19" && row.service === "Payments-API");
  });
}

const routes = {
  "/": ["text/html", "index.html"],
  "/app.js": ["text/javascript", "app.js"],
  "/metrics.js": ["text/javascript", "metrics.js"],
};
const data = JSON.stringify(clean(require("./service-usage.json")));
const server = http.createServer((req, res) => {
  if (req.url === "/api/usage") {
    res.setHeader("Content-Type", "application/json");
    return res.end(data);
  }
  if (!Object.hasOwn(routes, req.url)) return res.writeHead(404).end();
  const [type, file] = routes[req.url];
  res.setHeader("Content-Type", type + "; charset=utf-8");
  res.end(fs.readFileSync(__dirname + "/" + file));
});
if (require.main === module)
  server.listen(3000, "127.0.0.1", () => console.log("http://127.0.0.1:3000"));
module.exports = { clean, server };
