import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  visibleLinks,
  finaleDevCopy,
  caseBlocks,
} from "../js/content.js";

describe("visibleLinks", () => {
  it("omits null github and demo links", () => {
    const links = visibleLinks({ github: null, demo: null });
    assert.deepEqual(links, []);
  });

  it("keeps only non-null https links", () => {
    const links = visibleLinks({
      github: "https://github.com/Ramses994/medkvadrat-patient-web",
      demo: null,
    });
    assert.equal(links.length, 1);
    assert.equal(links[0].kind, "github");
  });
});

describe("finaleDevCopy", () => {
  it("keeps resume and github when both exist", () => {
    const copy = finaleDevCopy({
      resume: "https://example.com/cv",
      github: "https://github.com/Ramses994",
    });
    assert.equal(copy.showResume, true);
    assert.equal(copy.showGithub, true);
    assert.equal(copy.thanksOnly, false);
    assert.match(copy.lead, /Спасибо за внимание/);
  });

  it("hides a null resume and keeps github", () => {
    const copy = finaleDevCopy({
      resume: null,
      github: "https://github.com/Ramses994",
    });
    assert.equal(copy.showResume, false);
    assert.equal(copy.showGithub, true);
    assert.equal(copy.thanksOnly, false);
  });

  it("falls back to thanks and return-to-projects when both links are empty", () => {
    const copy = finaleDevCopy({ resume: null, github: null });
    assert.equal(copy.thanksOnly, true);
    assert.equal(copy.showResume, false);
    assert.equal(copy.showGithub, false);
    assert.equal(copy.lead, "Спасибо за внимание");
    assert.equal(copy.backLabel, "Вернуться к проектам");
  });

  it("keeps the concepts lead and notes closed repositories when some case links are empty", () => {
    const copy = finaleDevCopy(
      { resume: null, github: "https://github.com/Ramses994" },
      [
        { links: { github: "https://github.com/Ramses994/medkvadrat-patient-web" } },
        { links: { github: null } },
      ],
    );
    assert.equal(
      copy.lead,
      "Спасибо за внимание. Больше о моём опыте и открытых проектах",
    );
    assert.match(copy.note, /закрыт/i);
  });
});

describe("caseBlocks", () => {
  it("returns story metaphor and text in story mode", () => {
    const blocks = caseBlocks(
      {
        title: "Личный кабинет пациента и API",
        category: "MedTech",
        story: { metaphor: "Календарь на холодильнике", text: "Текст истории." },
        dev: {
          problem: "Проблема",
          solution: "Разработал интерфейс.",
          stack: ["Go"],
          effect: "Эффект",
        },
      },
      "story",
    );
    assert.equal(blocks.heading, "Календарь на холодильнике");
    assert.equal(blocks.body, "Текст истории.");
    assert.equal(blocks.sections, undefined);
  });

  it("returns Problem → Solution → Stack → Effect in that order for dev mode", () => {
    const blocks = caseBlocks(
      {
        title: "Личный кабинет пациента и API",
        category: "MedTech",
        story: { metaphor: "Календарь на холодильнике", text: "Текст истории." },
        dev: {
          problem: "Проблема",
          solution: "Разработал интерфейс.",
          stack: ["Go", "React"],
          effect: "Эффект",
        },
      },
      "dev",
    );
    assert.equal(blocks.heading, "Личный кабинет пациента и API");
    assert.equal(blocks.category, "MedTech");
    assert.deepEqual(
      blocks.sections.map((section) => section.label),
      ["Проблема", "Решение", "Стек", "Эффект"],
    );
    assert.match(blocks.sections[1].text, /Разработал/);
  });
});
