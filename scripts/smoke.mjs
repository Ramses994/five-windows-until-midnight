import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const errors = [];

function mustExist(path) {
  if (!existsSync(path)) {
    errors.push(`нет файла ${path}`);
  }
}

mustExist(join(dist, "index.html"));
mustExist(join(dist, "cases.json"));
mustExist(join(dist, "css", "styles.css"));
mustExist(join(dist, "js", "app.js"));

if (existsSync(join(dist, "index.html"))) {
  const html = readFileSync(join(dist, "index.html"), "utf8");
  const windows = html.match(/class="window"/g) || [];
  if (windows.length !== 5) {
    errors.push(`ожидалось 5 окон, найдено ${windows.length}`);
  }
  if (html.includes('href="null"')) {
    errors.push("в HTML есть href=null");
  }
}

if (existsSync(join(dist, "cases.json"))) {
  const data = JSON.parse(readFileSync(join(dist, "cases.json"), "utf8"));
  if (!Array.isArray(data.cases) || data.cases.length !== 5) {
    errors.push("в dist/cases.json должно быть 5 кейсов");
  }
  for (const item of data.cases) {
    if (item.links.github === null && item.links.demo === null) {
      continue;
    }
    for (const value of Object.values(item.links)) {
      if (value === "null") {
        errors.push(`${item.id}: ссылка записана строкой null`);
      }
    }
  }
}

const allowed = new Set([
  "index.html",
  "404.html",
  "cases.json",
  "css/styles.css",
  "js/app.js",
  "js/content.js",
  "js/router.js",
  "assets/favicon.svg",
  "assets/og-cover.png",
  "assets/og-cover.svg",
]);

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walk(full);
      continue;
    }
    const rel = relative(dist, full).replaceAll("\\", "/");
    if (!allowed.has(rel)) {
      errors.push(`в dist/ попал служебный файл ${rel}`);
    }
  }
}

if (existsSync(dist)) {
  walk(dist);
}

if (existsSync(join(dist, "index.html"))) {
  const html = readFileSync(join(dist, "index.html"), "utf8");
  if (!html.includes("window__art") || !html.includes("window__cat")) {
    errors.push("в окнах нет SVG-иллюстраций");
  }
  const labelsIndex = html.indexOf('id="dev-labels"');
  const sceneClose = html.indexOf('id="scene-hint"');
  const streetClose = html.indexOf('id="street"');
  if (labelsIndex === -1 || labelsIndex < streetClose || labelsIndex > sceneClose) {
    errors.push("подписи Dev Mode должны стоять ниже сцены");
  }
}

if (errors.length) {
  console.error("Smoke-чек не прошёл:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Smoke: сборка содержит сцену, пять окон и валидный cases.json.");
