# Пять окон до полуночи · 2026 → 2027

Новогодний интерактивный подарок и портфолио по концепции **«01 / Пять окон до полуночи»** из `concepts.md`.

Два режима с общим состоянием:

- **Для друзей и семьи** — истории окон (`story.metaphor`, `story.text`)
- **Для инженеров и HR** — кейсы в порядке «Проблема → Решение → Стек → Эффект»

Прямая ссылка вида `?mode=dev#case-03` открывает третье окно в техническом режиме.

## Дерево репозитория

```
.
├── index.html
├── cases.json
├── cases.schema.json
├── concepts.md
├── css/styles.css
├── js/
│   ├── app.js
│   ├── content.js
│   └── router.js
├── assets/
├── scripts/
│   ├── validate.mjs
│   ├── build.mjs
│   ├── lint.mjs
│   ├── smoke.mjs
│   ├── serve.mjs
│   └── lib/validate-data.mjs
├── tests/
├── Dockerfile
├── nginx.conf
├── compose.yaml
└── .github/workflows/deploy.yml
```

## Локальный запуск

Нужен Node.js 20+.

```bash
npm install
npm test
npm run lint
npm run preview
```

`npm run preview` собирает сайт с флагом `--include-drafts` и открывает его на [http://127.0.0.1:4173/](http://127.0.0.1:4173/). Публичная сборка включает только кейсы со статусом `ready`.

Публичная сборка:

```bash
npm run validate
npm run build
npm run smoke
```

Если снова появятся черновики, публичная сборка остановится. Для локального превью:

```bash
npm run validate:preview
npm run build:preview
```

## Docker

Локальный образ с черновиками собирается так:

```bash
docker compose up --build
```

Сайт будет на [http://127.0.0.1:8080/](http://127.0.0.1:8080/). Публичный образ без черновиков:

```bash
docker build -t five-windows .
```

## Публикация

Workflow `.github/workflows/deploy.yml` ставит зависимости, гоняет тесты, lint, JSON Schema и smoke-чек. GitHub Pages выкладывается только после успешной публичной сборки, когда все пять кейсов имеют `status: "ready"`.

Перед публикацией:

1. Проставьте `ready` готовым кейсам.
2. Убедитесь, что в JSON нет внутренних IP, почты, телефонов и секретов.
3. При необходимости задайте `SITE_URL` для абсолютных OpenGraph-ссылок.

Ссылки `github`, `demo`, `resume` со значением `null` на сайте скрываются.
