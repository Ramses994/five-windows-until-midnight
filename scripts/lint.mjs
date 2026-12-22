import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];

function read(path) {
  return readFileSync(join(root, path), "utf8");
}

const html = read("index.html");
const css = read("css/styles.css");
const cases = JSON.parse(read("cases.json"));
JSON.parse(read("cases.schema.json"));

const requiredHtml = [
  ['lang="ru"', "html lang"],
  ['name="viewport"', "viewport"],
  ['property="og:title"', "OpenGraph title"],
  ['property="og:image"', "OpenGraph image"],
  ['name="twitter:card"', "Twitter Card"],
  ["Для друзей и семьи", "story mode label"],
  ["Для инженеров и HR", "dev mode label"],
  ['id="window-01"', "window 01"],
  ['id="window-05"', "window 05"],
  ["window__art", "SVG window art"],
  ["window__cat", "cat illustration"],
];

for (const [needle, label] of requiredHtml) {
  if (!html.includes(needle)) {
    errors.push(`index.html: нет ${label}`);
  }
}

if (!css.includes('[data-mode="dev"]') || !css.includes("--blueprint")) {
  errors.push("css/styles.css: нет переменных Dev Mode");
}

const labelsAt = html.indexOf('id="dev-labels"');
const sceneAt = html.indexOf('id="street"');
if (labelsAt === -1 || sceneAt === -1 || labelsAt < sceneAt) {
  errors.push("index.html: подписи Dev Mode должны быть ниже сцены");
}

if (html.includes('id="dev-labels"') && html.indexOf('id="street"') > html.indexOf('id="dev-labels"')) {
  errors.push("index.html: блок dev-labels оказался внутри сцены");
}

if (html.includes('href="null"') || html.includes("href='null'")) {
  errors.push("index.html: найдена ссылка href=null");
}

for (const item of cases.cases) {
  for (const [key, value] of Object.entries(item.links)) {
    if (value === "null") {
      errors.push(`${item.id}.links.${key} записан строкой null`);
    }
  }
}

if (cases.profile.resume === "null" || cases.profile.github === "null") {
  errors.push("profile содержит строку null вместо JSON null");
}

if (errors.length) {
  console.error("Lint не прошёл:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Lint: HTML, CSS и JSON в порядке.");
