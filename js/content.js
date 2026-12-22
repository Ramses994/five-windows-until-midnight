const DEV_SECTIONS = [
  { key: "problem", label: "Проблема" },
  { key: "solution", label: "Решение" },
  { key: "stack", label: "Стек" },
  { key: "effect", label: "Эффект" },
];

export function visibleLinks(links = {}) {
  const result = [];
  if (links.github) {
    result.push({ kind: "github", href: links.github, label: "GitHub ↗" });
  }
  if (links.demo) {
    result.push({ kind: "demo", href: links.demo, label: "Демо ↗" });
  }
  return result;
}

export function finaleDevCopy(profile = {}, cases = []) {
  const showResume = Boolean(profile.resume);
  const showGithub = Boolean(profile.github);
  const thanksOnly = !showResume && !showGithub;
  const hasClosedRepos = cases.some((item) => !item?.links?.github);

  return {
    lead: thanksOnly
      ? "Спасибо за внимание"
      : "Спасибо за внимание. Больше о моём опыте и открытых проектах",
    note:
      !thanksOnly && hasClosedRepos
        ? "Часть репозиториев закрыта: исходный код этих проектов не публикуется."
        : null,
    showResume,
    showGithub,
    thanksOnly,
    resumeHref: profile.resume || null,
    githubHref: profile.github || null,
    backLabel: "Вернуться к проектам",
  };
}

export function caseBlocks(caseItem, mode) {
  if (mode === "dev") {
    return {
      heading: caseItem.title,
      category: caseItem.category,
      sections: DEV_SECTIONS.map((section) => {
        if (section.key === "stack") {
          return {
            label: section.label,
            items: caseItem.dev.stack,
          };
        }
        return {
          label: section.label,
          text: caseItem.dev[section.key],
        };
      }),
    };
  }

  return {
    heading: caseItem.story.metaphor,
    body: caseItem.story.text,
  };
}

export const COVER_COPY = {
  story: {
    title: "Пять окон до полуночи",
    text: "За первым окном кто-то ищет записку о приёме у врача. За последним уже наряжают ёлку. А между ними — мой год в ИТ клиники. Заглянем?",
    cta: "Зажечь первое окно →",
  },
  dev: {
    title: "Разработка, DevOps и ИТ в медицине",
    text: "В 2026 году я сам разработал пять решений для клиники — от кабинета пациента до автоматизации обновлений.",
    cta: "К проектам ↓",
  },
};

export const FINALE_STORY =
  "Ноутбук закрыт. Кот проследит. Спасибо, что были рядом в этом году. Пусть в 2027-м мы чаще встречаемся за одним столом. С Новым годом!";

export const WINDOW_DETAILS = [
  "Записка на холодильнике",
  "Принтер с бумажным самолётиком",
  "Папка с закладками",
  "Ёлка в дверном проёме",
  "Гирлянда в руках",
];
