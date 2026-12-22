const CASE_HASH = /^case-(.+)$/;

export function parseRoute(search = "", hash = "") {
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  const mode = params.get("mode") === "dev" ? "dev" : "story";
  const rawHash = String(hash || "").replace(/^#/, "");

  if (!rawHash) {
    return { mode, view: "cover", caseRef: null };
  }

  if (rawHash === "finale") {
    return { mode, view: "finale", caseRef: null };
  }

  const match = rawHash.match(CASE_HASH);
  if (match) {
    return { mode, view: "case", caseRef: match[1] };
  }

  return { mode, view: "cover", caseRef: null };
}

export function resolveCaseRef(ref, cases) {
  if (!ref || !Array.isArray(cases) || cases.length === 0) {
    return null;
  }

  if (/^\d+$/.test(ref)) {
    const index = Number(ref) - 1;
    if (index < 0 || index >= cases.length) {
      return null;
    }
    return { index, caseItem: cases[index] };
  }

  const index = cases.findIndex((item) => item.id === ref);
  if (index === -1) {
    return null;
  }
  return { index, caseItem: cases[index] };
}

export function caseHash(index) {
  return `case-${String(index + 1).padStart(2, "0")}`;
}

export function buildRoute({ mode, view, caseIndex }) {
  const query = mode === "dev" ? "?mode=dev" : "";

  if (view === "cover") {
    return query || "./";
  }

  if (view === "finale") {
    return `${query}#finale`;
  }

  return `${query}#${caseHash(caseIndex ?? 0)}`;
}

export function nextCaseIndex(index, total) {
  return Math.min(index + 1, Math.max(total - 1, 0));
}

export function prevCaseIndex(index, total) {
  if (total <= 0) {
    return 0;
  }
  return Math.max(index - 1, 0);
}
