import {
  COVER_COPY,
  FINALE_STORY,
  WINDOW_DETAILS,
  caseBlocks,
  finaleDevCopy,
  visibleLinks,
} from "./content.js";
import {
  buildRoute,
  nextCaseIndex,
  parseRoute,
  prevCaseIndex,
  resolveCaseRef,
} from "./router.js";

const state = {
  mode: "story",
  view: "cover",
  caseIndex: 0,
  data: null,
};

const els = {
  body: document.body,
  heroKicker: document.getElementById("hero-kicker"),
  heroTitle: document.getElementById("hero-title"),
  heroLead: document.getElementById("hero-lead"),
  heroCta: document.getElementById("hero-cta"),
  windows: [...document.querySelectorAll(".window")],
  street: document.getElementById("street"),
  labels: document.getElementById("dev-labels"),
  panel: document.getElementById("case-panel"),
  caseMeta: document.getElementById("case-meta"),
  caseHeading: document.getElementById("case-heading"),
  caseCategory: document.getElementById("case-category"),
  caseBody: document.getElementById("case-body"),
  caseLinks: document.getElementById("case-links"),
  prevCase: document.getElementById("prev-case"),
  nextCase: document.getElementById("next-case"),
  toFinale: document.getElementById("to-finale"),
  finale: document.getElementById("finale"),
  finaleText: document.getElementById("finale-text"),
  finaleLinks: document.getElementById("finale-links"),
  backToProjects: document.getElementById("back-to-projects"),
  modeButtons: [...document.querySelectorAll(".mode-switch__btn")],
};

function cases() {
  return state.data?.cases ?? [];
}

function currentCase() {
  return cases()[state.caseIndex] ?? null;
}

function setMode(mode) {
  state.mode = mode === "dev" ? "dev" : "story";
  els.body.dataset.mode = state.mode;
  for (const button of els.modeButtons) {
    button.setAttribute(
      "aria-checked",
      button.dataset.mode === state.mode ? "true" : "false",
    );
  }
}

function writeUrl({ replace = false } = {}) {
  const next = buildRoute({
    mode: state.mode,
    view: state.view,
    caseIndex: state.caseIndex,
  });
  const url = new URL(next, window.location.href);
  const method = replace ? "replaceState" : "pushState";
  history[method]({ view: state.view, caseIndex: state.caseIndex }, "", url);
}

function renderCover() {
  const copy = COVER_COPY[state.mode];
  els.heroKicker.textContent =
    state.mode === "dev" ? "Портфолио 2026" : "Новогодняя открытка";
  els.heroTitle.textContent = copy.title;
  els.heroLead.textContent = copy.text;
  els.heroCta.textContent = copy.cta;
}

function renderWindows() {
  els.windows.forEach((button, index) => {
    const item = cases()[index];
    const detail = WINDOW_DETAILS[index];
    const title = item
      ? state.mode === "dev"
        ? item.title
        : item.story.metaphor
      : detail;
    button.setAttribute(
      "aria-label",
      `Окно ${String(index + 1).padStart(2, "0")}, ${title}`,
    );
    button.classList.toggle("is-active", state.view === "case" && state.caseIndex === index);
    button.setAttribute("aria-pressed", state.view === "case" && state.caseIndex === index ? "true" : "false");
  });
}

function renderDevLabels() {
  const show = state.mode === "dev";
  els.labels.hidden = !show;
  if (!show) {
    els.labels.replaceChildren();
    return;
  }

  const fragment = document.createDocumentFragment();
  cases().forEach((item, index) => {
    const label = document.createElement("div");
    label.className = "dev-label";
    const title = document.createElement("strong");
    title.textContent = item.title;
    const tags = document.createElement("span");
    tags.textContent = [item.category, ...(item.dev.stack || []).slice(0, 2)].join(" · ");
    label.append(title, tags);
    fragment.append(label);
  });
  els.labels.replaceChildren(fragment);
}

function renderLinks(container, links) {
  container.replaceChildren();
  for (const link of links) {
    const anchor = document.createElement("a");
    anchor.href = link.href;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.textContent = link.label;
    container.append(anchor);
  }
}

function renderCase() {
  const item = currentCase();
  if (!item) {
    els.panel.hidden = true;
    return;
  }

  const blocks = caseBlocks(item, state.mode);
  els.panel.hidden = false;
  els.caseMeta.textContent = `Окно ${String(state.caseIndex + 1).padStart(2, "0")} · ${WINDOW_DETAILS[state.caseIndex]}`;
  els.caseHeading.textContent = blocks.heading;
  els.caseBody.replaceChildren();

  if (state.mode === "dev") {
    els.caseCategory.hidden = false;
    els.caseCategory.textContent = blocks.category;
    for (const section of blocks.sections) {
      const wrap = document.createElement("section");
      wrap.className = "case-section";
      const heading = document.createElement("h3");
      heading.textContent = section.label;
      wrap.append(heading);
      if (section.items) {
        const list = document.createElement("ul");
        list.className = "stack";
        for (const tag of section.items) {
          const li = document.createElement("li");
          li.textContent = tag;
          list.append(li);
        }
        wrap.append(list);
      } else {
        const text = document.createElement("p");
        text.textContent = section.text;
        wrap.append(text);
      }
      els.caseBody.append(wrap);
    }
    renderLinks(els.caseLinks, visibleLinks(item.links));
  } else {
    els.caseCategory.hidden = true;
    const text = document.createElement("p");
    text.textContent = blocks.body;
    els.caseBody.append(text);
    els.caseLinks.replaceChildren();
  }

  els.prevCase.disabled = state.caseIndex === 0;
  els.nextCase.hidden = state.caseIndex === cases().length - 1;
  els.toFinale.hidden = state.caseIndex !== cases().length - 1;
}

function renderFinale() {
  els.finale.hidden = false;
  els.street.classList.add("is-finale");
  els.finaleLinks.replaceChildren();

  if (state.mode === "story") {
    els.finaleText.textContent = FINALE_STORY;
    els.backToProjects.hidden = false;
    return;
  }

  const copy = finaleDevCopy(state.data.profile, cases());
  els.finaleText.textContent = copy.note ? `${copy.lead} ${copy.note}` : copy.lead;
  if (copy.showResume) {
    const resume = document.createElement("a");
    resume.href = copy.resumeHref;
    resume.target = "_blank";
    resume.rel = "noopener noreferrer";
    resume.textContent = "Посмотреть резюме";
    els.finaleLinks.append(resume);
  }
  if (copy.showGithub) {
    const github = document.createElement("a");
    github.href = copy.githubHref;
    github.target = "_blank";
    github.rel = "noopener noreferrer";
    github.textContent = "GitHub ↗";
    els.finaleLinks.append(github);
  }
  els.backToProjects.hidden = false;
}

function render() {
  renderCover();
  renderWindows();
  renderDevLabels();
  els.street.classList.toggle("is-finale", state.view === "finale");
  els.panel.hidden = state.view !== "case";
  els.finale.hidden = state.view !== "finale";

  if (state.view === "case") {
    renderCase();
  }
  if (state.view === "finale") {
    renderFinale();
  }
}

function applyRoute({ focus = false } = {}) {
  const route = parseRoute(window.location.search, window.location.hash);
  setMode(route.mode);

  if (route.view === "case") {
    const resolved = resolveCaseRef(route.caseRef, cases());
    if (resolved) {
      state.view = "case";
      state.caseIndex = resolved.index;
    } else {
      state.view = "cover";
    }
  } else {
    state.view = route.view;
  }

  render();

  if (focus && state.view === "case") {
    els.panel.focus();
  }
  if (focus && state.view === "finale") {
    els.finale.focus();
  }
}

function goTo(view, caseIndex = state.caseIndex, { replace = false, focus = true } = {}) {
  const scrollY = window.scrollY;
  state.view = view;
  state.caseIndex = caseIndex;
  writeUrl({ replace });
  render();
  window.scrollTo(0, scrollY);
  if (focus && view === "case") {
    els.panel.focus();
  }
  if (focus && view === "finale") {
    els.finale.focus();
  }
}

function switchMode(mode) {
  const scrollY = window.scrollY;
  setMode(mode);
  writeUrl({ replace: true });
  render();
  window.scrollTo(0, scrollY);
}

function openWindow(index) {
  goTo("case", index);
}

function onWindowKey(event) {
  const index = Number(event.currentTarget.dataset.index);
  if (event.key === "ArrowRight" || event.key === "ArrowDown") {
    event.preventDefault();
    const next = nextCaseIndex(index, els.windows.length);
    els.windows[next].focus();
  } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
    event.preventDefault();
    const prev = prevCaseIndex(index, els.windows.length);
    els.windows[prev].focus();
  } else if (event.key === "Home") {
    event.preventDefault();
    els.windows[0].focus();
  } else if (event.key === "End") {
    event.preventDefault();
    els.windows[els.windows.length - 1].focus();
  }
}

async function loadData() {
  const response = await fetch("./cases.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Не удалось загрузить cases.json");
  }
  state.data = await response.json();
}

function bindEvents() {
  for (const button of els.modeButtons) {
    button.addEventListener("click", () => switchMode(button.dataset.mode));
  }

  els.heroCta.addEventListener("click", () => {
    if (state.mode === "dev") {
      document.getElementById("scene").scrollIntoView({ block: "start" });
      els.windows[0].focus();
      return;
    }
    openWindow(0);
  });

  els.windows.forEach((button) => {
    button.addEventListener("click", () => openWindow(Number(button.dataset.index)));
    button.addEventListener("keydown", onWindowKey);
  });

  els.prevCase.addEventListener("click", () => {
    goTo("case", prevCaseIndex(state.caseIndex, cases().length));
  });
  els.nextCase.addEventListener("click", () => {
    goTo("case", nextCaseIndex(state.caseIndex, cases().length));
  });
  els.toFinale.addEventListener("click", () => goTo("finale"));
  els.backToProjects.addEventListener("click", () => goTo("cover", 0, { focus: false }));

  window.addEventListener("popstate", () => applyRoute({ focus: true }));
  window.addEventListener("hashchange", () => applyRoute({ focus: true }));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && state.view !== "cover") {
      goTo("cover", state.caseIndex, { focus: false });
      els.windows[state.caseIndex]?.focus();
    }
  });
}

async function main() {
  els.body.dataset.mode = "story";
  bindEvents();
  try {
    await loadData();
    applyRoute();
  } catch (error) {
    els.heroLead.textContent = error.message;
  }
}

main();
