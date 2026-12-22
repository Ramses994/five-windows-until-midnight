import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { selectPublishableCases, validateDataset } from "./lib/validate-data.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const includeDrafts = process.argv.includes("--include-drafts");

const dataset = JSON.parse(readFileSync(join(root, "cases.json"), "utf8"));
const schema = JSON.parse(readFileSync(join(root, "cases.schema.json"), "utf8"));
const result = await validateDataset(dataset, schema, { includeDrafts });

if (!result.ok) {
  console.error("Сборка остановлена: данные не прошли валидацию.");
  for (const error of result.errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const entry of ["index.html", "css", "js", "assets"]) {
  cpSync(join(root, entry), join(dist, entry), { recursive: true });
}

const published = {
  ...dataset,
  cases: selectPublishableCases(dataset.cases, includeDrafts),
};

writeFileSync(join(dist, "cases.json"), `${JSON.stringify(published, null, 2)}\n`);
writeFileSync(
  join(dist, "404.html"),
  readFileSync(join(root, "index.html")),
);

const siteUrl = process.env.SITE_URL;
if (siteUrl) {
  const htmlPath = join(dist, "index.html");
  const html = readFileSync(htmlPath, "utf8")
    .replaceAll("./assets/og-cover.png", `${siteUrl.replace(/\/$/, "")}/assets/og-cover.png`);
  writeFileSync(htmlPath, html);
}

console.log(
  includeDrafts
    ? "Собрано локальное превью в dist/ (черновики включены)."
    : "Собрана публичная версия в dist/.",
);
