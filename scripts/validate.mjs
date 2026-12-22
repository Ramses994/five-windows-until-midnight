import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { validateDataset } from "./lib/validate-data.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const includeDrafts = process.argv.includes("--include-drafts");

const dataset = JSON.parse(readFileSync(join(root, "cases.json"), "utf8"));
const schema = JSON.parse(readFileSync(join(root, "cases.schema.json"), "utf8"));
const result = await validateDataset(dataset, schema, { includeDrafts });

if (!result.ok) {
  console.error("Валидация cases.json не прошла:");
  for (const error of result.errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(
  includeDrafts
    ? `cases.json валиден для локального превью (${result.publishable.length} окон).`
    : `cases.json валиден для публикации (${result.publishable.length} ready-кейсов).`,
);
