import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

export const COVER_WINDOW_COUNT = 5;

const PRIVATE_IPV4 =
  /\b(?:10(?:\.\d{1,3}){3}|127(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})\b/g;
const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE = /(?:\+7|8)[\s-]?\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/g;
const SECRETISH =
  /\b(?:api[_-]?key|secret|password|passwd|token|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY)\b/gi;
const INTERNAL_HOST = /\b(?:localhost|127\.0\.0\.1|.*\.local|.*\.internal)\b/gi;

function walkStrings(value, path, visit) {
  if (typeof value === "string") {
    visit(value, path);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkStrings(item, `${path}[${index}]`, visit));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) {
      walkStrings(nested, path ? `${path}.${key}` : key, visit);
    }
  }
}

export function scanForLeaks(dataset) {
  const leaks = [];

  walkStrings(dataset, "", (text, path) => {
    const checks = [
      [PRIVATE_IPV4, "внутренний IP"],
      [EMAIL, "email / ПДн"],
      [PHONE, "телефон / ПДн"],
      [SECRETISH, "секрет"],
      [INTERNAL_HOST, "внутренний хост"],
    ];

    for (const [pattern, label] of checks) {
      pattern.lastIndex = 0;
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          leaks.push(`${path}: найден ${label} «${match}»`);
        }
      }
    }
  });

  return leaks;
}

export function selectPublishableCases(cases, includeDrafts) {
  if (includeDrafts) {
    return [...cases];
  }
  return cases.filter((item) => item.status === "ready");
}

function uniqueIdErrors(cases) {
  const seen = new Set();
  const errors = [];
  for (const item of cases) {
    if (seen.has(item.id)) {
      errors.push(`Идентификаторы кейсов должны быть уникальны: повтор «${item.id}»`);
    }
    seen.add(item.id);
  }
  return errors;
}

export async function validateDataset(dataset, schema, { includeDrafts = false } = {}) {
  const errors = [];
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(schema);

  if (!validate(dataset)) {
    for (const issue of validate.errors || []) {
      errors.push(`${issue.instancePath || "/"} ${issue.message}`);
    }
  }

  if (!dataset || !Array.isArray(dataset.cases)) {
    return { ok: false, errors: errors.length ? errors : ["Нет массива cases"] };
  }

  errors.push(...uniqueIdErrors(dataset.cases));
  errors.push(...scanForLeaks(dataset));

  const publishable = selectPublishableCases(dataset.cases, includeDrafts);
  if (publishable.length !== COVER_WINDOW_COUNT) {
    errors.push(
      includeDrafts
        ? `Число кейсов (${publishable.length}) не совпадает с пятью окнами обложки`
        : `Публичная сборка ждёт ${COVER_WINDOW_COUNT} кейсов со статусом ready, сейчас ${publishable.length}. Черновики отсекаются; для локального превью используйте --include-drafts`,
    );
  }

  return { ok: errors.length === 0, errors, publishable };
}
