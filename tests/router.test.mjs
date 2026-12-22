import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseRoute,
  buildRoute,
  resolveCaseRef,
  caseHash,
  nextCaseIndex,
  prevCaseIndex,
} from "../js/router.js";

const cases = [
  { id: "patient-portal" },
  { id: "it-support" },
  { id: "service-approval" },
  { id: "database-guard" },
  { id: "clinic-deploy" },
];

describe("parseRoute", () => {
  it("defaults to story mode and cover when query and hash are empty", () => {
    const route = parseRoute("", "");
    assert.equal(route.mode, "story");
    assert.equal(route.view, "cover");
    assert.equal(route.caseRef, null);
  });

  it("reads mode=dev from the query string", () => {
    const route = parseRoute("?mode=dev", "");
    assert.equal(route.mode, "dev");
    assert.equal(route.view, "cover");
  });

  it("treats unknown mode values as story", () => {
    const route = parseRoute("?mode=hr", "#case-03");
    assert.equal(route.mode, "story");
    assert.equal(route.view, "case");
    assert.equal(route.caseRef, "03");
  });

  it("maps #case-03 to a case view", () => {
    const route = parseRoute("?mode=dev", "#case-03");
    assert.equal(route.mode, "dev");
    assert.equal(route.view, "case");
    assert.equal(route.caseRef, "03");
  });

  it("accepts a case id hash", () => {
    const route = parseRoute("", "#case-service-approval");
    assert.equal(route.view, "case");
    assert.equal(route.caseRef, "service-approval");
  });

  it("opens the finale from #finale", () => {
    const route = parseRoute("?mode=dev", "#finale");
    assert.equal(route.view, "finale");
    assert.equal(route.caseRef, null);
  });
});

describe("resolveCaseRef", () => {
  it("maps a 1-based window number to the matching case id", () => {
    const resolved = resolveCaseRef("03", cases);
    assert.equal(resolved.index, 2);
    assert.equal(resolved.caseItem.id, "service-approval");
  });

  it("maps a padded or unpadded number", () => {
    assert.equal(resolveCaseRef("3", cases).caseItem.id, "service-approval");
    assert.equal(resolveCaseRef("01", cases).caseItem.id, "patient-portal");
  });

  it("resolves a stable case id", () => {
    const resolved = resolveCaseRef("database-guard", cases);
    assert.equal(resolved.index, 3);
    assert.equal(resolved.caseItem.id, "database-guard");
  });

  it("returns null for an unknown or out-of-range ref", () => {
    assert.equal(resolveCaseRef("09", cases), null);
    assert.equal(resolveCaseRef("missing", cases), null);
  });
});

describe("buildRoute", () => {
  it("keeps the active case when switching mode", () => {
    const url = buildRoute({
      mode: "dev",
      view: "case",
      caseIndex: 2,
    });
    assert.equal(url, "?mode=dev#case-03");
  });

  it("omits the default story mode from the query", () => {
    const url = buildRoute({
      mode: "story",
      view: "case",
      caseIndex: 0,
    });
    assert.equal(url, "#case-01");
  });

  it("builds cover and finale hashes", () => {
    assert.equal(buildRoute({ mode: "story", view: "cover" }), "./");
    assert.equal(buildRoute({ mode: "dev", view: "finale" }), "?mode=dev#finale");
  });
});

describe("caseHash", () => {
  it("pads the window number to two digits", () => {
    assert.equal(caseHash(0), "case-01");
    assert.equal(caseHash(4), "case-05");
  });
});

describe("case navigation", () => {
  it("moves forward and stops at the last case", () => {
    assert.equal(nextCaseIndex(0, 5), 1);
    assert.equal(nextCaseIndex(4, 5), 4);
  });

  it("moves backward and stops at the first case", () => {
    assert.equal(prevCaseIndex(2, 5), 1);
    assert.equal(prevCaseIndex(0, 5), 0);
  });
});
