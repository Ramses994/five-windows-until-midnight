import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  validateDataset,
  selectPublishableCases,
  scanForLeaks,
  COVER_WINDOW_COUNT,
} from "../scripts/lib/validate-data.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const schema = JSON.parse(readFileSync(join(root, "cases.schema.json"), "utf8"));
const dataset = JSON.parse(readFileSync(join(root, "cases.json"), "utf8"));

describe("validateDataset", () => {
  it("accepts the repository cases.json against the schema", async () => {
    const result = await validateDataset(dataset, schema, { includeDrafts: true });
    assert.equal(result.ok, true, result.errors.join("\n"));
  });

  it("rejects duplicate case ids", async () => {
    const clone = structuredClone(dataset);
    clone.cases[1].id = clone.cases[0].id;
    const result = await validateDataset(clone, schema, { includeDrafts: true });
    assert.equal(result.ok, false);
    assert.match(result.errors.join("\n"), /уникальн/i);
  });

  it("fails public validation while every case is still a draft", async () => {
    const clone = structuredClone(dataset);
    for (const item of clone.cases) item.status = "draft";
    const result = await validateDataset(clone, schema, { includeDrafts: false });
    assert.equal(result.ok, false);
    assert.match(result.errors.join("\n"), /ready|черновик|обложк/i);
  });

  it("accepts the repository cases.json for public release when every case is ready", async () => {
    const result = await validateDataset(dataset, schema, { includeDrafts: false });
    assert.equal(result.ok, true, result.errors.join("\n"));
    assert.ok(dataset.cases.every((item) => item.status === "ready"));
  });

  it("requires the publishable case count to match the five cover windows", async () => {
    const clone = structuredClone(dataset);
    for (const item of clone.cases) item.status = "ready";
    const result = await validateDataset(clone, schema, { includeDrafts: false });
    assert.equal(result.ok, true, result.errors.join("\n"));
    assert.equal(COVER_WINDOW_COUNT, 5);
  });

  it("drops every draft from the public case list", () => {
    const clone = structuredClone(dataset);
    for (const item of clone.cases) item.status = "draft";
    clone.cases[0].status = "ready";
    clone.cases[1].status = "ready";
    const published = selectPublishableCases(clone.cases, false);
    assert.deepEqual(
      published.map((item) => item.id),
      ["patient-portal", "it-support"],
    );
    assert.ok(published.every((item) => item.status === "ready"));
  });
});

describe("selectPublishableCases", () => {
  it("drops drafts unless includeDrafts is set", () => {
    const mixed = structuredClone(dataset);
    for (const item of mixed.cases) item.status = "draft";
    mixed.cases[0].status = "ready";
    assert.equal(selectPublishableCases(mixed.cases, false).length, 1);
    assert.equal(selectPublishableCases(mixed.cases, true).length, 5);
  });
});

describe("scanForLeaks", () => {
  it("flags private IPv4 addresses", () => {
    const leaks = scanForLeaks({ note: "сервер 192.168.1.20" });
    assert.ok(leaks.some((item) => item.includes("192.168.1.20")));
  });

  it("flags emails and phone-like personal data", () => {
    const leaks = scanForLeaks({
      contact: "ivan.petrov@clinic.local",
      phone: "+7 916 123-45-67",
    });
    assert.ok(leaks.length >= 2);
  });

  it("allows public https github links", () => {
    const leaks = scanForLeaks({
      github: "https://github.com/Ramses994",
    });
    assert.deepEqual(leaks, []);
  });

  it("does not flag the current cases.json", () => {
    assert.deepEqual(scanForLeaks(dataset), []);
  });
});
