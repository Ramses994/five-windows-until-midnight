import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const includeDrafts = process.argv.includes("--include-drafts");
const port = Number(process.env.PORT || 4173);

const build = spawnSync(
  process.execPath,
  [join(root, "scripts", "build.mjs"), ...(includeDrafts ? ["--include-drafts"] : [])],
  { stdio: "inherit" },
);

if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

const dist = join(root, "dist");
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

const server = createServer((req, res) => {
  const url = new URL(req.url || "/", `http://127.0.0.1:${port}`);
  let filePath = join(dist, decodeURIComponent(url.pathname));
  if (url.pathname === "/") {
    filePath = join(dist, "index.html");
  }
  const safe = normalize(filePath);
  if (!safe.startsWith(dist) || !existsSync(safe) || statSync(safe).isDirectory()) {
    filePath = join(dist, "index.html");
  } else {
    filePath = safe;
  }
  res.writeHead(200, {
    "Content-Type": types[extname(filePath)] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  createReadStream(filePath).pipe(res);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Превью: http://127.0.0.1:${port}/`);
});
