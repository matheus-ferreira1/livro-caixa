# Project status & roadmap

_Last updated: 2026-12-08, after the Competência invoice row fix at 375px (PR #75). Before it: 2026-12-08, after Phase 11 wave 5 (the company e2e, the demo company and the final validation, PR #74), which completes Phase 11. Before it: 2026-12-08, after the Phase 11 wave 5 handoff notes. Before it: 2026-12-08, after Phase 11 wave 4 (the company Visão geral tab). Before it: 2026-12-08, after the Phase 11 handoff notes for a new session. Before it: 2026-12-08, after Phase 11 wave 3 (the company ledger API, the Competência and Lançamentos tabs). Before it: 2026-12-08, after Phase 11 wave 2 (the company ledger domain and its i18n keys). Before it: 2026-12-08, after Phase 11 wave 1 (the US-16 spec). Before it: 2026-12-07, after Phase 11 (Empresa v2, US-16) was planned with the owner. Before it: 2026-12-04, after US-15 was marked done in the user stories (PR #66). Before it: 2026-12-03, after Phase 10 wave 5 (final validation and the status pass, PR #65). Before it: 2026-12-03, after Phase 10 wave 4 (the company e2e, PR #64). Before it: 2026-12-03, after Phase 10 wave 3 (the company API and the Empresa page, PR #62) and its handoff notes. Before it: 2026-12-03, after Phase 10 wave 2 (the company domain and its i18n keys). Before it: the Phase 10 execution plan and the review and CI workflow were recorded. Before it: the simplified company area (US-15, Phase 10) was specified. Before it: 2026-11-29, after the Gerar recorrentes list scroll fix (PR #57). Before it: the API test clock fix (PR #58). Before it: the project site's recurring entries card and weekly demo series (PR #56). Before it: weekly recurring entries (US-14, Phase 9, PR #55). Before it: US-14 was written and planned. Before it: the project site's dark screenshots (PR #52). Before it: dark mode in the app (US-13, PR #51). Before it: the project site gained a dark mode that follows the OS (PR #50). Before it: the Configurações category lists stopped growing with the catalog (PR #49). Before it: the security hardening that followed an audit of the code and of a live instance (PR #48). Before it: the Visão geral chart's balance strip (PR #44). Before it: the HTTP error status and SPA fallback fixes (PR #43). Before it: the static serving fix for a path under a dot-directory (PR #42). Before it: the preferences and settings follow-ups (US-12, Phase 7): the preferences loading and retry behavior, and the selects showing the picked value. Before it: language and currency selection (US-12, Phase 7), then the project site (PR #37), the public GitHub Pages site in `apps/site`. Before it: the entry validation fix (PR #31), the login burst fix (PR #32), the sticky header (PRs #34, #35), the shared e2e helpers (PR #36), Phase 6 (PRs #20, #21, #22), the `parseMoney` fix (PR #23), the quote status on Patrimônio (PR #25), the closing's quote copy (PR #26), the MIT license (PR #27), the phone layout (PR #28) and the split of `CLAUDE.md` (PR #30). Phases 0 to 11 are built. See [What comes next](#what-comes-next)._

## Summary

| Phase | Scope | Status |
|---|---|---|
| 0 — Bootstrap | Repo, CLAUDE.md, tooling (Bun workspaces, TS strict, ESLint, Prettier) | ✅ Done (commit `13b93f3`) |
| 1 — Core ledger | US-01 Sign in, US-02 Sign out & shell, US-03 Month list, US-04 "Todos" list, US-05 Create/edit | ✅ Done (PRs #1, #2, #3) |
| 1.5 — Hardening | CI, Docker verification, small follow-ups from phase 1 | ✅ Done (PRs #6–#12) |
| 2 — Configurações | US-11 Categories and partner split settings | ✅ Done (PRs #13, #49) |
| 3 — Acerto & recorrentes | US-06 Gerar acerto, US-07 Gerar recorrentes | ✅ Done (PRs #14, #15) |
| 4 — Resumo mensal | US-08 | ✅ Done (PR #17) |
| 5 — Visão geral | US-09 (the app's landing page after sign-in, not the project site) | ✅ Done (PRs #19, #44) |
| 6 — Patrimônio | US-10 Net worth and monthly closing | ✅ Done (PRs #20, #21, #22) |
| 7 — Language and currency | US-12 `en` and pt-BR, BRL, USD, EUR and GBP, chosen in Configurações | ✅ Done (PRs #38, #39, #40, #41) |
| 8 — Dark mode | US-13 Light, dark or system theme per device, chosen in Configurações; the project site follows the system | ✅ Done (PRs #50, #51, #52) |
| 9 — Weekly recurrence | US-14 Recurring entries that repeat on chosen weekdays, generated per date | ✅ Done |
| 10 — Empresa | US-15 Opt-in company area: monthly revenue, DAS, pró-labore, Fator R and dividends, generating the personal receitas | ✅ Done (PRs #59, #61, #62, #64, #65); superseded by Phase 11 |
| 11 — Empresa v2 | US-16 Company cash book: the competência is the invoice month, derived entries on their due dates, company Lançamentos and Visão geral, the account balance, personal receitas kept in step | ✅ Done (PRs #67, #68, #69, #70, #72, #74) |
| Project site | Public site for contributors and self-hosters in `apps/site`, deployed to GitHub Pages at https://matheus-ferreira1.github.io/livro-caixa/ | ✅ Built (PR #37); live once Pages is enabled |

## What comes next

**Phases 0 to 11 are done. Phase 11 — Empresa v2 (US-16) finished with wave 5 (PR #74): the company e2e, the demo company in `seed:demo`, the retaken site screenshots and the final validation.** It replaced the US-15 company area, which a live instance showed to be stuck once generated, a month off from the accountant's competência, and blind to the company account. See [Phase 11](#phase-11--empresa-v2-company-cash-book-us-16). No new phase is planned yet; the owner picks the next one from the open items below. Before deploying `main`, read the owner's steps in the Phase 11 handoff notes ("Owner, when deploying `main`"). What is left:

- **Follow-ups of the company area (US-15, US-16)**, none of them blocking:
  - reopening or regenerating a generated competência is out of scope (generating again is 409); Phase 11 replaces generation with the sync
  - on `/empresa`, `RevenueCard` moves focus after a delete through a per-call `mutate` `onSuccess`, which TanStack skips if the row unmounts first; moving the focus into the parent is sturdier
  - `mergeUntouched` keeps a typed value the server normalized (e.g. "6," shown while the stored value is "6,00") until the user edits it again
  - money inputs are prefilled without a thousands separator (`money.toInput`, app-wide, like every other money field)
  - changing the DAS rate, honorários or minimum wage defaults in Configurações › Empresa does not update the competências already stored; each month keeps its values until edited on the Competência tab
  - the company tabs (Visão geral, Lançamentos, Competência) show no loading state while their query runs, only the month navigation; one needs new copy
  - the company and dashboard charts tint the hovered month with `bg-ink/5` and `bg-ink/10`, which apps/web/CLAUDE.md forbids and the token-ban test misses (the `/opacity` form), and in dark mode it is a light overlay; a themed hover token would fix both charts
  - the demo company (`seed-demo-company.ts`) stops at the demo "today", 26 Oct 2026, like the ledger. A dev instance opened later syncs the months up to the real today with no invoice, so it shows overdue dues and the negative-balance banner; the site capture pins the clock, so its screenshots are not affected
  - the site's screenshots now show the "Company" nav item and the Portuguese pró-labore and dividend descriptions; a company screenshot on the site was left out by the owner's choice

- **Follow-ups of weekly recurrence (US-14)**, none of them blocking:
  - deleting the last occurrences of a month makes those dates candidates again (the known trade-off in US-14)
  - a weekly date cannot be edited in Gerar recorrentes
  - "every N weeks" and an end date for a series are not built

- **Follow-ups of dark mode (US-13)**, none of them blocking:
  - two category colors, `#008300` and `#6250D6`, are under 3:1 on the dark card (2.9 and 2.5). Every swatch sits next to the category name, so color is never the only cue; an outline in dark mode is the fix if that changes
  - the light Despesas chart color `#E8894A` is 2.6:1 on white, as in the design; the contrast test checks it only in dark mode

- **Left open by the security audit of 2026-11-15**, most useful first:
  - changing the password from the app, with the other sessions signed out (today only the CLI does it), and a second factor
  - zod 3 has a published advisory (GHSA-mrhx-c7xc-m3w5, fixed in zod 4); the 100 KB body limit and the `.max()` on arrays limit the exposure. Moving to zod 4 is a breaking upgrade, and `bun audit` is not yet a CI step
  - the compose file does not run the container with a read-only root filesystem (untested: Bun's caches may need a writable path), and base images and GitHub Actions are pinned by tag, not by digest
  - a login body is parsed up to the general 100 KB limit before its fields are bounded

- **Web tests on Node 26**: they need `NODE_OPTIONS=--no-experimental-webstorage` locally, because Node's own `localStorage` shadows happy-dom's. CI runs them under Bun and is not affected.

- **Not-found shape without a static root** (development, or a `STATIC_DIR` that does not exist, such as a mistyped one): a non-API miss still gets Express's HTML "Cannot GET" page, not the JSON 404, so the shape differs by configuration. Not blocking.
- **Follow-ups of language and currency (US-12)**, none of them blocking:
   - the demo seed (`seed-demo.ts`) and the 12 seeded categories stay in Portuguese, so the site's English screenshots show Portuguese descriptions and category names
   - `nameFromEmail` still falls back to "Usuário" for the name of a user created from the CLI, since it is stored data
   - the preferences are read once per page load; a change made on another device shows after a reload

0. **Turn on the project site.** After PR #37 merges, the repository owner enables Pages with Source = GitHub Actions (Settings › Pages), and the repository must be public. Then run the "Project site" workflow once (or push a change under `apps/site`). Follow-ups for the site, none of them blocking:
   - retake the screenshots with `bun run capture:site` whenever a captured screen changes, so the site never shows an old UI (the capture sets the instance to English and USD through the API)
1. **Small cleanups left from the review of PR #25**, none of them a bug:
   - the footer's "edite o ativo" also shows during a temporary provider failure
   - `dayAndMonth` could be shared with the closing's date label
   - `Date.now()` is read during render on Patrimônio and in the closing dialog
   - one web test uses a made-up fixture value
   - requests that join a refresh already running wait for it even when it started before their own read
2. **Keep typed values when leaving the closing to edit an asset.** The dialog restarts from stored values on each open, so following its advice loses what was typed. Editing the price inside the dialog would solve both.
3. **Found in the review of 2026-11-10 and not started**, most useful first:
   - backup and export: there is no way to get the data out or restore it
   - a closing cannot be corrected or undone
   - pages show nothing when a query fails
   - the password can only be changed from the CLI
   - no handler for `SIGTERM` closes the server and the database

Phases are ordered by dependency. Configurações comes first because acerto, recorrentes and the dashboard need editable categories and partner settings. US-09 links into US-06, US-07 and US-08, so it comes after them.

## What is built

| PR | Branch | Delivered |
|---|---|---|
| [#1](https://github.com/matheus-ferreira1/livro-caixa/pull/1) | `feat/auth-login` | Session auth, login throttling, admin CLI, login page, app shell, Docker image |
| [#2](https://github.com/matheus-ferreira1/livro-caixa/pull/2) | `feat/transactions-list` | Money, date, settlement and list rules; ledger schema; read, toggle and delete endpoints; Lançamentos page in both modes; demo seed |
| [#3](https://github.com/matheus-ferreira1/livro-caixa/pull/3) | `feat/transaction-form` | Form rules; create/replace endpoints; Novo/Editar lançamento sheet; Playwright e2e; SPA path fix |
| [#6](https://github.com/matheus-ferreira1/livro-caixa/pull/6) | `chore/ci` | GitHub Actions CI (lint, typecheck, test, build, e2e); fixed a timing race in the web form test |
| [#7](https://github.com/matheus-ferreira1/livro-caixa/pull/7) | `chore/purge-expired-sessions` | Expired sessions purged on boot and every hour |
| [#8](https://github.com/matheus-ferreira1/livro-caixa/pull/8) | `feat/session-expiry-redirect` | A 401 on any data request sends the user to `/entrar` and back after sign-in |
| [#9](https://github.com/matheus-ferreira1/livro-caixa/pull/9) | `feat/login-ip-rate-limit` | Per-IP login limit on top of the per-account lock |
| [#10](https://github.com/matheus-ferreira1/livro-caixa/pull/10) | `chore/bundle-size` | Lazy routes and a long-cached `framework` chunk |
| [#11](https://github.com/matheus-ferreira1/livro-caixa/pull/11) | `feat/trust-proxy` | Express `trust proxy` comes from the `TRUST_PROXY` env var (default `loopback`), parsed and validated at boot in `config.ts` and passed to `createApp`; documented in `docker-compose.yml`, `.env.example` and the env table |
| [#12](https://github.com/matheus-ferreira1/livro-caixa/pull/12) | `chore/login-bundle` | Smaller initial JS on `/entrar`: `packages/domain` is `"sideEffects": false`, `loginRequestSchema` moved to `auth/login-request.ts` so zod leaves the login page, and production builds alias `react-router` to its `dist/production` entry |
| [#13](https://github.com/matheus-ferreira1/livro-caixa/pull/13) | `feat/settings` | Category and partner split rules; category CRUD and settings endpoints; Configurações page; restored nav item, user-menu item and "Gerenciar categorias" |
| [#14](https://github.com/matheus-ferreira1/livro-caixa/pull/14) | `feat/settlement` | `buildShareText` and `settlementEntry`; themed shadcn `Dialog`; Acerto de contas dialog; restored "Gerar acerto" on Lançamentos |
| [#15](https://github.com/matheus-ferreira1/livro-caixa/pull/15) | `feat/recurring` | Recurring candidate rules; candidates and generate endpoints (one SQLite transaction); Gerar recorrentes dialog; recurring banner with "Agora não"; restored "Gerar recorrentes" |
| [#17](https://github.com/matheus-ferreira1/livro-caixa/pull/17) | `feat/monthly-summary` | `monthSummary`, `summaryStatus` and `yearSummary`; summary endpoint; Resumo mensal page with tiles, balance chart and table; restored nav item |
| [#19](https://github.com/matheus-ferreira1/livro-caixa/pull/19) | `feat/dashboard` | `buildDashboard` and its KPI, donut, open-item and acerto rules; dashboard endpoint; Visão geral page with tiles, bars chart, donut, "Em aberto" and acerto card; Visão geral as the landing page |
| [#20](https://github.com/matheus-ferreira1/livro-caixa/pull/20) | `feat/wealth-assets` | Migration `003_wealth`; asset, quantity, KPI, evolution and allocation rules; asset CRUD and `GET /api/wealth`; Patrimônio page with tiles, chart, allocation, table and asset sheet; demo portfolio |
| [#21](https://github.com/matheus-ferreira1/livro-caixa/pull/21) | `feat/wealth-closing` | Closing availability and math; `POST /api/wealth/closings`, atomic across the snapshot and its assets; closing dialog and banners; e2e flow |
| [#22](https://github.com/matheus-ferreira1/livro-caixa/pull/22) | `feat/wealth-quotes` | `QuoteProvider` port, brapi adapter, `RefreshQuotes` on `GET /api/wealth`, optional `BRAPI_TOKEN` |
| [#23](https://github.com/matheus-ferreira1/livro-caixa/pull/23) | `fix/parse-money-thousands` | `parseMoney` reads a dot before three digits as a thousands separator |
| [#25](https://github.com/matheus-ferreira1/livro-caixa/pull/25) | `feat/quote-status` | Migration `004_quote_status`; `quoteStatus` and `elapsedLabel`; the brapi quote time; "Atualizada há…" and "Cotação indisponível" on the assets table |
| [#26](https://github.com/matheus-ferreira1/livro-caixa/pull/26) | `fix/closing-quote-copy` | The closing's copy and rows use the quote status; the sheet points cripto and câmbio to manual; quotes are requested one at a time |
| [#27](https://github.com/matheus-ferreira1/livro-caixa/pull/27) | `chore/add-license` | MIT license, which makes the login page's "Código aberto" true |
| [#28](https://github.com/matheus-ferreira1/livro-caixa/pull/28) | `feat/mobile-layout` | Phone layout: bottom nav bar, stacked rows in place of sideways-scrolling tables, charts that fit the screen, a shorter login panel; e2e spec at 375px |
| [#30](https://github.com/matheus-ferreira1/livro-caixa/pull/30) | `chore/slim-claude-md` | `CLAUDE.md` keeps the rules every task needs; the status moved to `docs/status.md`, the user stories to `docs/user-stories.md` and the design system to `apps/web/CLAUDE.md` |
| [#31](https://github.com/matheus-ferreira1/livro-caixa/pull/31) | `fix/entry-validation` | `isIsoDate` accepts only real calendar days from 1900 on; an entry's amount is capped at `MAX_ENTRY_CENTS` |
| [#32](https://github.com/matheus-ferreira1/livro-caixa/pull/32) | `fix/login-throttle-burst` | `Login` handles one attempt per client IP at a time (`KeyedQueue`), so a burst cannot outrun the lock |
| [#34](https://github.com/matheus-ferreira1/livro-caixa/pull/34) | `fix/sticky-navbar` | The header sticks to the top from 768px; `scroll-padding-top` keeps focus and anchors clear of it; only on screens at least 480px tall; e2e spec at 1440px, 768px, 844×390 and 375px |
| [#35](https://github.com/matheus-ferreira1/livro-caixa/pull/35) | `fix/sticky-header-height` | The header takes its minimum height from `--sticky-header-height`, the variable `scroll-padding-top` reads, so the two cannot drift; e2e guard at 1440px and 768px |
| [#36](https://github.com/matheus-ferreira1/livro-caixa/pull/36) | `chore/e2e-shared-helpers` | The e2e specs share one `signIn` in `e2e/helpers.ts`; the sticky header spec seeds its entries once and checks every response |
| [#37](https://github.com/matheus-ferreira1/livro-caixa/pull/37) | `feat/project-site` | The project site (`apps/site`): one static page with real screenshots, a screenshot capture script, the Pages workflow, `CONTRIBUTING.md`, and the site built in CI |
| [#38](https://github.com/matheus-ferreira1/livro-caixa/pull/38) | `feat/language-currency` | Language (pt-BR, en) and currency (BRL, USD, EUR, GBP) chosen in the Configurações "Idioma e moeda" section; migration `005_language_and_currency`; `PUT /api/settings` takes any subset of fields; public `GET /api/preferences`; typed message catalogs, `translator` and `moneyFormat`; every screen translated and formatted by the currency; site screenshots retaken in English with dollars |
| [#39](https://github.com/matheus-ferreira1/livro-caixa/pull/39) | `fix/preferences-load-and-save` | `PreferencesProvider` renders nothing until the preferences load, with a bilingual error and retry on failure; `useSaveSettings` takes the preferences from the server response instead of the values it sent |
| [#40](https://github.com/matheus-ferreira1/livro-caixa/pull/40) | `fix/settings-save-order-and-error-screen` | Settings saves share a mutation scope so a late answer cannot overwrite a newer one; the preferences request is aborted after 10 s; the error screen uses `AlertBanner` and `Button`, marks each language with `lang` and keeps focus on the retry button |
| [#41](https://github.com/matheus-ferreira1/livro-caixa/pull/41) | `fix/preferences-follow-ups` | A timed-out preferences request is not retried, with `MAX_PREFERENCES_RETRIES` and a labelled spinner after `SPINNER_DELAY_MS`; a save made offline fails promptly with the unreachable-server toast; the language and currency selects show the picked value while saving and revert on failure |
| [#42](https://github.com/matheus-ferreira1/livro-caixa/pull/42) | `fix/static-under-dot-directory` | The SPA fallback sends `index.html` with `root`, so a checkout under a dot-directory (such as `.claude/worktrees`) is served instead of failing with a 500 |
| [#43](https://github.com/matheus-ferreira1/livro-caixa/pull/43) | `fix/api-error-and-fallback-statuses` | The error handler keeps the 4xx status of framework errors (400, 413, 415, 404) instead of answering 500; the SPA fallback serves `index.html` only for navigations, so a missing asset or file answers the JSON 404 |
| [#44](https://github.com/matheus-ferreira1/livro-caixa/pull/44) | `feat/dashboard-chart-balance` | "Receitas e despesas" chart: acerto stacked on the income bar, a balance strip (▲ / ▼ / ·) under the bars, the viewed month tinted, legend (Acertos, Sobrou, Faltou) and aria label with sobrou / faltou; the signed amount shows from 1024px up; the existing `dashboard.chartHint` is rewritten and the existing `dashboard.monthAria` gains a sobrou / faltou suffix in both catalogs; no API or schema change |
| [#48](https://github.com/matheus-ferreira1/livro-caixa/pull/48) | `fix/security-hardening` | Login e-mail and password lengths bounded before the e-mail pattern runs; a per-e-mail login limit and throttle keys dropped when finished; CSP, anti-framing, `nosniff`, referrer and HSTS headers; `no-store` on `/api`; cross-site writes refused; `__Host-lc_session` over HTTPS; 12-character passwords; the compose port on `127.0.0.1` with capabilities dropped |
| [#49](https://github.com/matheus-ferreira1/livro-caixa/pull/49) | `feat/settings-category-search` | Each Configurações category list scrolls inside its card (8 rows), and one search above both lists filters them by name, ignoring case and accents; `searchCategories` in the domain; five new catalog keys in both languages; no API or schema change |
| [#50](https://github.com/matheus-ferreira1/livro-caixa/pull/50) | `feat/site-dark-mode` | The project site follows the OS color scheme: the app's dark palette in `@media (prefers-color-scheme: dark)`, `surface-strong` / `on-strong` split from ink, Tailwind white replaced by tokens, WCAG contrast tests for both themes, and `capture:site` shooting every screen in dark too (dark screenshots wait for the app's dark mode) |
| [#51](https://github.com/matheus-ferreira1/livro-caixa/pull/51) | `feat/dark-mode` | Dark mode in the app (US-13): a light, dark or system theme per device in Configurações › Aparência, applied before the app loads by `theme-init.js`; ink split into text, `surface-strong` and `primary` tokens; raw colors replaced by tokens, with a guard test and a contrast test over both themes |
| [#52](https://github.com/matheus-ferreira1/livro-caixa/pull/52) | `chore/site-dark-screenshots` | The project site's dark screenshots: every screenshot retaken in both schemes, and each wrapped in a `<picture>` whose dark source comes first |
| [#55](https://github.com/matheus-ferreira1/livro-caixa/pull/55) | `feat/weekly-recurrence` | Weekly recurrence: `recurrence` on entries, migration `006_weekly_recurrence`, weekly candidates per date, generate matching per series and date, Frequência and weekday chips in the form, weekly rows in Gerar recorrentes, e2e |
| [#56](https://github.com/matheus-ferreira1/livro-caixa/pull/56) | `chore/site-weekly-recurrence` | Project site: a Recurring entries card covering weekly recurrence, a Gerar recorrentes screenshot with a weekly series, a weekly Diarista series in the demo seed, all screenshots retaken |
| [#57](https://github.com/matheus-ferreira1/livro-caixa/pull/57) | `fix/dialog-table-scroll` | Gerar recorrentes: the table no longer shrinks to the dialog and clips its last rows, so the list scrolls to the end at every size; e2e at 1440px and 375px |

### Project site (`apps/site`)

Not to be confused with Visão geral, the app's landing page after sign-in. This is the public page for contributors and self-hosters, at https://matheus-ferreira1.github.io/livro-caixa/.

- One static `index.html` styled with Tailwind 4 through Vite 7, with the app's tokens and self-hosted `@fontsource` fonts. No framework, no external request of any kind, no analytics. It works with JavaScript off; the only script shows the "Copy commands" buttons when the clipboard API exists.
- Vite's `base` is `/livro-caixa/`, the Pages path. Canonical, Open Graph and Twitter URLs are absolute, because Vite does not rewrite `<meta>` content.
- Screenshots in `apps/site/public/screenshots/` (WebP) and `public/og-image.jpg` are real captures of the app. `bun run capture:site` runs `apps/site/scripts/capture-screenshots.ts` with Playwright (`scripts/capture.config.ts`): it builds the SPA, seeds the demo data into a throwaway database in the OS temp directory, starts the API on port 4175 with every variable set explicitly, removes the old database with a small Bun script (no shell `rm`, so it runs on Windows too), signs in with the e2e helper and pins the browser clock to 26 Oct 2026. It never reads `./data` or `.env`.
- The site has a "Recurring entries" card right after Entries, covering monthly and weekly recurrence. Its Gerar recorrentes screenshot (`recorrentes.webp`, with the weekly Diarista row expanded) is captured in November 2026, so the site shows a pending weekly series.
- Commands: `bun run dev:site` (port 5174, fixed, because the app's dev server pins 5173), `bun run build:site` (into `apps/site/dist`), `bun run --filter '@livro-caixa/site' preview`, `bun run capture:site`. Root `build` still builds only the app.
- Deploy: `.github/workflows/pages.yml` runs on pushes to `main` that touch `apps/site/**`, the workflow, or what the site's build and tests read outside it (`bun.lock`, the root `package.json`, `tsconfig.base.json`, `README.md`, the app's favicon), and on demand. It tests and builds the site, uploads `apps/site/dist` and deploys it to the `github-pages` environment. CI also runs `bun run build:site` on every PR.
- Dark mode follows `prefers-color-scheme` only; there is no toggle. `styles.css` overrides the color tokens in `@media (prefers-color-scheme: dark) { :root { … } }` with the app's dark palette and sets `color-scheme: light dark`. The ink band (header, hero, terminal blocks, contribute section, footer) is `surface-strong` with `on-strong` text, dark in both themes; `ink` is text only and turns light. `card` replaces Tailwind's `white`, `on-mint` is the dark text on mint buttons, and `focus` is the focus ring (#8FA9F2 in dark). `capture:site` shoots every screen in both schemes (`*-dark.webp`); the Open Graph image stays light.
- The Docker image copies `apps/site/package.json` into its manifests stage only so `bun install --frozen-lockfile` matches `bun.lock`; the site is not built or shipped in the image.

### Web routes

| Route | Screen | Notes |
|---|---|---|
| `/entrar` | Login (US-01) | Redirects to `/visao-geral` (or the page you came from) when already signed in. Shows the `notice` passed in router state after sign-out. |
| `/` | — | Redirects to `/visao-geral` |
| `/visao-geral` | Visão geral (US-09) | The landing page. State lives in the URL: `mes` and `modo` (`proj`). Defaults (the current month, `real`) are left out of the URL. |
| `/lancamentos` | Lançamentos (US-03 to US-07) | State lives in the URL: `modo` (`all`), `mes`, `tipo`, `status`, `busca`, `periodo`, `de`, `ate`, `categoria`, `ordem`, `direcao`, `pagina`, `itens`. Defaults are left out of the URL. |
| `/patrimonio` | Patrimônio (US-10) | Grouping and "Modo tranquilo" are local state, and calm mode starts on at each visit. |
| `/empresa` | Empresa (US-16) | Layout with the tab nav "Seções da empresa" (links with `aria-current`): Visão geral, Lançamentos and Competência. `?mes` is carried across the tabs. The area runs the sync once per visit and renders the tabs after it settles. Visão geral has the account tiles, the upcoming dues with "Confirmar", the month's cash timeline and the 12-month chart. |
| `/empresa/lancamentos` | Empresa › Lançamentos (US-16) | State lives in the URL: `mes`, `modo`, `tipo`, `status`, `busca`, `ordem`, `direcao`, `pagina`, `itens`; `novo=faturamento` and `editar=<id>` open the sheet from the Competência tab. |
| `/empresa/competencia` | Empresa › Competência (US-16) | The month's invoices, pró-labore, DAS and results, and its derived entries. "Recalcular" lives only here. |
| `/resumo` | Resumo mensal (US-08) | State lives in the URL: `ano` and `modo` (`proj`). Defaults (the current year, `real`) are left out of the URL. |
| `/configuracoes` | Configurações (US-11) | Categories (create, inline edit, delete, search once a list has more than 8), Divisão de contas, Empresa (US-16, autosaved), Idioma e moeda, and Aparência (the theme, kept on the device). Reached from the nav, the user menu and the form's "Gerenciar categorias" link. |
| any other path | — | Redirects to `/visao-geral`; every route except `/entrar` requires a session. Paths with a file extension or under `/assets/` are not routes: the API answers them with the JSON 404 |

### API

All routes except `/api/health`, `/api/preferences` and `/api/auth/login` require the session cookie: `lc_session`, or `__Host-lc_session` when `SECURE_COOKIES=true`. Every response carries a Content-Security-Policy that allows only the app's own origin, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer` and, with `SECURE_COOKIES=true`, HSTS; `/api` responses are `Cache-Control: no-store`. A write (anything but GET, HEAD, OPTIONS) whose `Sec-Fetch-Site` is neither `same-origin` nor `none` is refused. Errors look like `{ error: { code, message } }`; the codes are `validation_error` (400), `invalid_credentials` / `unauthenticated` (401), `forbidden` (403), `not_found` (404), `conflict` (409) and `too_many_attempts` (429). Errors raised by the framework keep their own 4xx status: malformed JSON is 400, an oversized body 413, an unsupported charset 415, and a static root with no `index.html` is not one of them: it is a server fault, logged and answered 500 `internal_error`. Messages follow the instance language: the pt-BR copy from the design, or its English translation.

| Method & path | Use case | Notes |
|---|---|---|
| `GET /api/health` | — | `{ ok: true }`; used by the Docker healthcheck |
| `POST /api/auth/login` | `Login` | Body `{ email, password, remember }`. Locks e-mail + IP for 60 s after 5 failures. A cookie that lasts 30 days with `remember`, a browser-session cookie otherwise (the server still expires it after 12 h). |
| `POST /api/auth/logout` | `Logout` | 204; deletes the session |
| `GET /api/auth/me` | `Authenticate` | `{ user: { id, email, name } }` |
| `GET /api/categories` | `ListCategories` | `{ categories, usage }`; `usage` maps a category id to its number of entries |
| `POST /api/categories` | `CreateCategory` | 201; body `{ name, type: receita\|despesa, color }`, color from the palette. 400 "Dê um nome para a categoria.", 409 "Já existe uma categoria com esse nome nesse tipo." (case-insensitive, per type) |
| `PATCH /api/categories/:id` | `UpdateCategory` | Body `{ name, color }` only; the type cannot change. Same 400/409 rules. |
| `DELETE /api/categories/:id` | `DeleteCategory` | 204; 409 "{nome} está em uso e não pode ser excluída" while any entry uses it or the company selects it |
| `GET /api/settings` | — | `{ settings: { partnerName, partnerShare, language, currency } }` |
| `PUT /api/settings` | `UpdateSettings` | Body with any of `{ partnerName, partnerShare, language, currency }`; fields left out keep their stored value, so each section of Configurações saves only its own. The name is trimmed, the share is an integer 0–100 in steps of 5, 400 for an unknown language or currency. |
| `GET /api/preferences` | — | No session needed: `{ language, currency }`, for the sign-in page |
| `GET /api/transactions?month=YYYY-MM` | `ListMonthTransactions` | The month's entries; the client filters and sorts them |
| `GET /api/transactions/search` | `SearchTransactions` | Query params `type, status, category ('all' \| id \| 'none'), q, from, to, sort, dir, page, pageSize (25\|50\|100)`. Returns `{ items, page, totalPages, start, end, total, totals, groups[{ monthKey, count, netCents, ids }] }`. Filters run in the domain over all rows. |
| `POST /api/transactions` | `SaveTransaction` | 201; body is `TransactionInput` (`valueCents` as an integer). Accepts and returns `recurrence`: `{ frequency: 'monthly' }` or `{ frequency: 'weekly', weekdays }`, weekdays `0` = dom … `6` = sáb, unique, stored sorted. An empty weekly list is 400 "Escolha ao menos um dia da semana."; other invalid shapes are 400 "Dados inválidos.". "Registrar acerto" posts `settlementEntry(...)` here. |
| `PUT /api/transactions/:id` | `SaveTransaction` | Full replace; keeps `seriesId`; accepts and returns `recurrence` as `POST` does |
| `PATCH /api/transactions/:id` | `ToggleTransactionFlags` | `{ confirmed?, split? }`; only expenses can be split |
| `DELETE /api/transactions/:id` | `DeleteTransaction` | 204 |
| `GET /api/recurring/candidates?month=YYYY-MM` | `ListRecurringCandidates` | `{ candidates: [{ seriesId, date, valueCents, source }] }`; `source` is the latest earlier occurrence; one candidate per date for weekly series, and `source.recurrence` is included |
| `POST /api/recurring/generate` | `GenerateRecurring` | 201 `{ transactions }`; body `{ month, items: [{ seriesId, date, valueCents }] }`. Candidates are recomputed on the server: 400 with "Selecione ao menos um lançamento." or "Revise “{descrição}”: …", 409 when an item no longer matches: monthly items match by series (one per series, date in the month), weekly items by `(seriesId, date)`, each date once; anything else is 409 too. All entries are inserted in one transaction. |
| `GET /api/summary?year=YYYY&mode=real\|proj` | `GetYearSummary` | `{ year, mode, months[12], totals }` in cents; `mode` defaults to `real`. "Atual" and the default year come from the client. |
| `GET /api/dashboard?month=YYYY-MM&mode=real\|proj` | `GetDashboard` | `{ month, mode, partnerName, kpis, series[12], categories, open, settlement }` in cents; `mode` defaults to `real`. `open` and `settlement` ignore the mode. Relative due labels come from the client, from `relativeDue` and its own "today". |
| `GET /api/wealth?today=YYYY-MM-DD` | `GetWealth` | `{ totalCents, investedCents, dayChangeCents, openMonth, closingAvailable, assets, kpis, evolution }` in cents. `today` comes from the client. Grouping happens on the client, from `groupAssets`. Automatic assets carry `quotedAt` (epoch ms, null when never quoted) and `quoteFailed`. With a `BRAPI_TOKEN`, it first refreshes quotes older than 30 minutes (`RefreshQuotes`), one at a time, waiting at most 3 s; a failure never fails the read, and assets not reached stay due for the next read. |
| `POST /api/wealth/closings` | `RegisterClosing` | 201 `{ snapshot }`; body `{ month, today, items: [{ assetId, flowCents, currentCents }] }`, one item per manual asset. The server recomputes the open month and total. 409 when the month is not open or the items do not match the manual assets, 400 "Revise os valores de “{nome}” ({instituição})." for a negative value. The snapshot and the assets are written in one transaction. |
| `POST /api/assets` | `CreateAsset` | 201 `{ asset }`; body is `AssetInput` (amounts in cents, `quantityE8` scaled by 1e8, `today`). 400 with the design's messages. |
| `PUT /api/assets/:id` | `UpdateAsset` | Full replace; may switch the pricing mode, which drops the old mode's fields |
| `DELETE /api/assets/:id` | `DeleteAsset` | 204 |
| `GET /api/company/settings` | `GetCompanySettings` | 200 `{ enabled, firstMonth, minimumWageCents, initialMonths, dasRateBps, accountingCents, proLaboreCategoryId, dividendsCategoryId, openingBalanceCents, openingBalanceDate, proLaboreDay, accountingDay, dividendsDelayDays }`; defaults until the first save. Not behind the company-enabled check. |
| `PUT /api/company/settings` | `UpdateCompanySettings` | 200 with the settings; a partial body, the rest keep their stored value; runs the sync when enabled. 400 for a day outside 1–31, a delay outside 0–31, an invalid date, a changed first competência once data exists, or a selected category that is missing or not a receita. Not behind the company-enabled check. |
| `POST /api/company/sync` | `SyncCompany` | Body `{ today }`; 200 `{ createdMonths }`, idempotent. The only call that extends the plan to today's month. 400 "Escolha a primeira competência." when none is set. |
| `GET /api/company/overview?month=&today=` | `GetCompanyOverview` | 200 with the balances, the free-to-transfer and uncovered-cost figures, the Fator R, the upcoming dues, the month's timeline and a 12-month series. `today` is accepted but not used; relative labels come from the client. |
| `GET /api/company/entries` | `ListCompanyEntries` | Query `month` (`YYYY-MM` or `all`), `kind`, `status`, `q`, `sort`, `dir`, `page`, `pageSize`; 200 `{ items, page, totalPages, start, end, total, totals }`. Dismissed entries are excluded. |
| `POST /api/company/entries` | `CreateCompanyEntry` | 201 `{ entry }`; runs the sync. 400 for an invalid kind, date, issue date, value, description or category, or a date before the opening balance date. |
| `PUT /api/company/entries/:id` | `UpdateCompanyEntry` | 200 `{ entry }`; a derived entry accepts only date, value and description (400 otherwise, "Este lançamento é calculado: só data, valor e descrição podem mudar."); an unknown id is 404 "Lançamento não encontrado.". |
| `DELETE /api/company/entries/:id` | `DeleteCompanyEntry` | 204; a pending derived entry is dismissed, not removed; 400 "Desmarque a confirmação antes de excluir." for a confirmed derived entry. |
| `PATCH /api/company/entries/:id/confirmed` | `SetCompanyEntryConfirmed` | Body `{ confirmed }`; 200 `{ entry }`; confirms or returns to pending the linked personal receita too. |
| `POST /api/company/entries/:id/personal` | `RecreatePersonalReceita` | 201 `{ entry }` ("Recriar na PF"); 400 for a kind without a personal receita, 409 when it already exists. |
| `GET /api/company/months/:month` | `GetCompanyMonth` | 200 with `values`, `computed`, `suggestion`, `fatorR` and the derived `entries` of the competência; the defaults with `saved: false` after the last competência; 400 before the first. |
| `PUT /api/company/months/:month` | `SaveCompanyMonthValues` | Body `{ dasRateBps?, accountingCents?, irrfCents?, proLaboreCents? }` (the pró-labore and IRRF values only once confirmed); 200 as `GET`; runs the sync. 400 for an invalid rate or value, or an IRRF above the pró-labore less INSS. |
| `POST /api/company/months/:month/confirm-pro-labore` | `ConfirmProLabore` | Body `{ proLaboreCents? }` (default: the value shown); 200 as `GET`; 409 once confirmed. |
| `POST /api/company/months/:month/recalculate` | `RecalculateCompanyMonth` | 200 as `GET`; clears the adjusted and dismissed marks so the plan applies again. |
| `GET /api/company/categories` | `ListCompanyCategories` | 200 `{ categories, usage }`. |
| `POST /api/company/categories` | `CreateCompanyCategory` | Body `{ name, color }`; 201 `{ category }`; 400 for an empty name, 409 for a duplicate name. |
| `PATCH /api/company/categories/:id` | `UpdateCompanyCategory` | Body `{ name, color }`; 200 `{ category }`; same errors. |
| `DELETE /api/company/categories/:id` | `DeleteCompanyCategory` | 204; 409 "{nome} está em uso e não pode ser excluída" while any entry uses it. |

### Database (SQLite, `apps/api/src/infrastructure/db/migrations.ts`)

Migrations are append-only and tracked in `schema_migrations`.

- `001_users_and_sessions`:
  - `users(id, email UNIQUE, name, password_hash, created_at)`
  - `sessions(token_hash PK, user_id, expires_at, persistent)`; only the SHA-256 of the token is stored
- `002_ledger`:
  - `categories(id, name, type receita|despesa, color, UNIQUE(type, name NOCASE))`, seeded with the 12 default categories from the design
  - `transactions(id, date YYYY-MM-DD, description, note, type, category_id, value_cents > 0, split, confirmed, recurring, series_id, recurrence_frequency ('monthly'|'weekly', default 'monthly'), recurrence_weekdays (e.g. "1,5", null unless weekly), created_at, updated_at)`
  - `settings(id = 1, partner_name, partner_share 0–100)`, seeded with `('Companheira', 50)`
- `003_wealth`:
  - `assets(id, institution, name, asset_class, pricing auto|manual, quantity_e8, avg_price_cents, price_cents, invested_cents, current_cents, day_change_bps, quote_checked_at, updated_at, created_at)`; a CHECK requires quantity and price for `auto` and the current value for `manual`
  - `snapshots(month PK, total_cents, contributions_cents, created_at)`
- `005_language_and_currency`:
  - `settings` gains `language` (`pt-BR` or `en`, default `pt-BR`) and `currency` (`BRL`, `USD`, `EUR` or `GBP`, default `BRL`), each with a CHECK
- `004_quote_status`:
  - `assets` gains `quoted_at` (epoch ms) and `quote_failed`; `quote_checked_at` and `day_change_bps` are reset so the next read checks every quote again
- `006_weekly_recurrence`:
  - `transactions` gains `recurrence_frequency` and `recurrence_weekdays`, with the defaults above, so every existing series stays monthly
- `007_company`:
  - `company_settings(id = 1, enabled, first_month, minimum_wage_cents, initial_months, das_rate_bps, accounting_cents, pro_labore_category_id, dividends_category_id)`, seeded with one row (`initial_months` 2, the rest off or zero)
  - `company_months(month PK, das_rate_bps, accounting_cents, pro_labore_cents, irrf_cents, receipt_date, das_confirmed, inss_confirmed, irrf_confirmed, accounting_confirmed, generated_at)`
  - `company_revenues(id, month, value_cents > 0, description, created_at)`, indexed by `month`
- `008_company_ledger`:
  - `company_settings` gains `opening_balance_cents`, `opening_balance_date`, `pro_labore_day`, `accounting_day` and `dividends_delay_days`
  - `company_months` is recreated as `(month PK, das_rate_bps, accounting_cents, pro_labore_cents, pro_labore_confirmed, irrf_cents)`; `company_revenues` is dropped
  - `company_legacy_generated(month PK)` keeps the months whose personal receitas US-15 generated (`generated_at` not null), so the sync does not send them to the personal ledger again
  - `company_entries(id TEXT, kind, month, date, issue_date, value_cents > 0, description, category_id, confirmed, derived, revenue_id, adjusted, dismissed, complement, personal_transaction_id REFERENCES transactions ON DELETE SET NULL, personal_synced_cents, personal_synced_date, personal_confirmed_by_sync, created_at)`, with two partial unique indexes: one per competência and kind (a complementary DAS has its own key) and one per invoice for dividends
  - `company_categories(id, name, color)`, seeded by the first enable rather than by the migration

### Domain (`packages/domain`)

- `auth/`: login validation and messages, `nameFromEmail`, `initialsOf`
- `i18n/`: the message catalogs (`messages/pt-BR/*` define the keys, `messages/en/*` must match, one pair of files per section), `translator(language)` returning `t(key, ...values)`, `localization(language, currency)` returning `{ language, currency, t, money }`
- `money/`: `moneyFormat(currency)` returning `{ format, formatSigned, formatPercent, parse, parseSigned, toInput, symbol, formatQuantity, parseQuantity, toQuantityInput }`, `formatCompactAmount(cents, language)`, `percentOf`, `numberMarks`
- `dates/`: `monthLabel`, `monthName`, `monthShortName`, `shiftMonth`, `lastDayOfMonth`, `dateParts`, `todayIso`, `daysBetween`, `defaultDateForMonth`, `elapsedLabel`, `weekdayOf`, `datesOfMonth`
- `transactions/transaction.ts`: the `Transaction`, `Category` and `Settings` types, `signedCents`, `displayPartnerName`
- `transactions/month-summary.ts`: `computeSettlement` (the acerto calculation) and `monthTiles`
- `transactions/recurrence.ts`: `Recurrence`, `Weekday`, `MONTHLY_RECURRENCE`, `weeklyRecurrence`, `recurrenceSchema`
- `transactions/recurring.ts`: `recurringCandidates`, `matchRecurringItems`, `validateRecurringSelection`, `RECURRING_MESSAGES`, `recurringEntry`; `recurring-request.ts` holds `recurringGenerateSchema`
- `transactions/settlement-share.ts`: `buildShareText` (the WhatsApp message, worded as the prototype) and `settlementEntry` (the pending acerto that "Registrar acerto" creates)
- `transactions/year-summary.ts`: `monthSummary`, `summaryStatus`, `yearSummary` (the Resumo mensal, with the running total and year totals)
- `transactions/list-query.ts`: filters, `periodRange`, sorting (pt-BR collation, `compareByDate`), `paginate`, `pageList`, `groupByMonth`, `totalsOf`
- `dashboard/kpis.ts`: `compareToAverage` and `dashboardKpis`
- `dashboard/category-breakdown.ts`: `categoryBreakdown` (top 6 plus "Outras (n)", compared with the history)
- `dashboard/open-items.ts`: `openItems`, `relativeDue`
- `dashboard/dashboard.ts`: `buildDashboard`, `niceAxis`, `settlementCard`
- `categories/`: `CATEGORY_PALETTE`, `CATEGORY_MESSAGES`, `validateCategoryName`, `categoryInputSchema`, `categoryPatchSchema`, `categoryUsageCounts`, `categoriesOfType`, `searchCategories`, `toPaletteColor`
- `settings/`: `LANGUAGES`, `CURRENCIES`, defaults, `Preferences`, `settingsInputSchema`, `PARTNER_SHARE_STEP`, `splitExample`
- `wealth/asset.ts`: the `Asset` and `Snapshot` types, `ASSET_CLASSES`, `assetValue`, `assetCost`, `valueAssets`, `institutionsOf`
- `wealth/quote-status.ts`: `quoteStatus` (updated, or unavailable with the last quote's time), `unavailableQuoteCount`
- `wealth/quantity.ts`: `QUANTITY_SCALE`, `parseQuantity`, `formatQuantity`, `toQuantityInput`
- `wealth/asset-input.ts`: the sheet draft, `ASSET_MESSAGES`, `validateAssetFields`, `draftToAssetInput`, `assetInputSchema`, `toAsset`
- `wealth/closing.ts`: `openMonth`, `closingAvailable`, `closingDraft`, `closingRequestFrom`, `applyClosing`, `closingRequestSchema`, `CLOSING_MESSAGES`
- `wealth/kpis.ts`, `wealth/evolution.ts`, `wealth/allocation.ts`, `wealth/wealth.ts`: `wealthKpis`, `evolutionSeries`, `groupAssets`, `allocationSegments`, `buildWealth`
- `transactions/transaction-input.ts`: the form draft, `applyTypeChange`, `applyFrequencyChange`, `toggleWeekday`, `validateInput`, `draftToInput`, `toTransaction` (the entry rules), `transactionInputSchema`

- `company/company.ts`: the `CompanySettings`, `CompanyMonth` and `CompanyRevenue` types and the limits (`MAX_DAS_RATE_BPS`, the initial-months bounds, `MAX_REVENUE_DESCRIPTION_LENGTH`)
- `company/month-computation.ts`: `computeCompanyMonth` (DAS, INSS, net pró-labore, dividends and shortfall, half-up in cents), `sumRevenue`, `dasOf`, `inssOf`
- `company/month-dates.ts`: `monthsBetween`, `isMonthBefore`, `firstBusinessDayOf`, `defaultReceiptDate`, `isInitialMonth`
- `company/fator-r.ts`: `computeFatorR` (M−11..M, target 28%) and `suggestProLabore`, which returns its reason (`initialMonths`, `fatorR`, `minimumWage`)
- `company/company-input.ts`: the range rules and their messages (`validateRevenueInput`, `validateMonthValues`, `validateSettings`, `validateFirstMonthChange`) and `validateGenerate`, which returns a `GenerateProblem` key
- `company/company-defaults.ts`: `unsavedMonthDefaults` (the `GET` defaults) and `monthTotalsOf` (the Fator R history)
- `company/company-request.ts`: the structural zod request schemas and the response types (`CompanyMonthResponse`, `CompanyGenerateResponse`)

### Tests (all green on `main` and in CI)

| Suite | Count | Command |
|---|---|---|
| Domain unit | 621 | `bun run --filter '@livro-caixa/domain' test` |
| API integration | 477 | `bun run --filter '@livro-caixa/api' test` |
| Web component | 588 in 38 files (of them 80 check that no component uses a raw color and 59 check token contrast in both themes) | `bun run --filter '@livro-caixa/web' test` |
| Project site | 28: every screenshot with a dark version chosen before any light source, and the hero's phone source with its dark twin first; the page (one h1, landmarks and skip link, every in-page anchor has a target, external links only to the repository or brapi, the quick-start commands equal the README's across its steps, every copy button named for what it copies, no copy target with a prompting or long-running command before another command, the hero's phone image, every image sized and present, every picture source present, screenshots described and lazy below the hero, no external script, style or font, meta and absolute Open Graph image, the app's favicon unchanged, no hyphen before `R$`), the color themes (WCAG contrast for every drawn pair in light and dark, the ink band and mint unchanged in dark, `color-scheme`, no fixed white, no surface painted with ink) and the copy button (hidden without the clipboard API, copies, reports a failure) | `bun run --filter '@livro-caixa/site' test` |
| E2E | 22 tests: the company cash book (Configurações › Empresa → an invoice, with its edit and delete buttons on one line at 375px → its derived entries on their due dates → "Confirmar pró-labore" → the receitas in the personal Lançamentos → a due confirmed on the Visão geral tab → the invoice deleted with its pending dividend and receita, then the receitas removed and the company turned off for the specs that follow) and the theme (a dark system from the first paint, on the sign-in page too; Claro kept across a reload while the system is dark, and back to Sistema) and language and currency (switch to English and USD, an amount typed and shown that way, the choice kept across a reload and the sign-in page in English) and the top navigation while scrolling (sticky at 1440px and 768px, the header as tall as its scroll padding at both, scrolling away at 844×390 and at 375px with the bottom bar kept) and the phone layout (every screen and the two table dialogs at 375px, with nothing scrolling sideways or cut off and the nav on one line) and a chart tooltip staying on the screen for every month and a toast staying above the nav bar at 700px and the entry form scrolling to its last option on a short screen and the portfolio (add an asset → first closing → waiting banner → remove the asset) and the ledger (login error → login → create → confirm → edit → Todos → register and delete an acerto → delete → logout) and recorrentes (create a recurring entry → next month's banner → review → generate) and the recurring review scrolling to its last row with 14 series at 1440px and 375px and recorrentes semanais (a Monday+Friday weekly entry → next month's banner with 8 occurrences → uncheck one date → generate 7) and the summary (create a pending split bill → Resumo in both modes → open the month) and the dashboard (land after sign-in → pending split bill in both modes → the viewed month's cell of the chart's balance strip → "Confirmar") | `bun run test:e2e` |

CI (`.github/workflows/ci.yml`) runs all of these, plus `lint`, `typecheck`, `build` and `build:site`, on every PR and on every push to `main`. Its two jobs are "Lint, typecheck, test, build" and "E2E (Playwright, Chromium)". Both are required status checks on `main`, for admins too.

### Decisions taken in Phase 1

- After sign-in the user landed on **Lançamentos** until US-09 existed. Since Phase 5 the landing page is Visão geral.
- The money parser accepts `1.234,56`, `1.234`, `1234,56`, `180`, `10.5` and `R$ 10,5`, and rejects anything else.
- A dot before exactly three digits is a thousands separator, so `10.012` is R$ 10.012,00 and never R$ 10,12. A dot before one or two digits is the decimal mark (`10.5`, `10.50`). Thousands groups must be well formed: `1234.567` and `0.123` are rejected, because guessing could silently store the wrong amount.
- Currency formatting keeps Intl's no-break space after `R$`, and negatives use U+2212 (`−R$ 50,00`).
- The "Todos" filters run in the domain over all rows instead of in SQL, which is fine at household scale. Revisit only if the data grows past ~50k entries.
- The month view loads the whole month and filters on the client, because the tiles need the full month anyway.
- The login lockout counters live in memory, so a restart clears them. This is acceptable for a single container.
- Login throttling has two in-memory limits: 5 failures per e-mail + IP lock that pair for 60 s, and 20 failures per IP within 15 min lock that IP for 15 min. Only failures count, and a success does not clear the IP counter. Both answer 429 "Muitas tentativas. Tente de novo em {N} s.". Attempts of one IP are handled one at a time, so the limits also hold for attempts sent together (PR #32). `req.ip` honors `X-Forwarded-For` only from the proxies that `TRUST_PROXY` allows (default `loopback`).
- Expired sessions are purged on boot and then every hour (`startSessionPurge` in `apps/api/src/session-purge.ts`, use case `PurgeExpiredSessions`). `Authenticate` still drops an expired session as soon as its cookie comes back.
- The fonts ship as `@fontsource` Latin subsets instead of a CDN, so the "data stays on your instance" promise holds.
- Single-choice segmented controls are shadcn `ToggleGroup`s, which render as `radiogroup`/`radio`. Category chips and row toggles are buttons with `aria-pressed`.
- Demo data (`seed:demo`) is for development only and never loads into a part of the database that already has data (see Phase 6).
- **The app is individual (decided 2026-10-29).** One person uses each instance. The partner is only a name and a split share in `settings` and never gets a login. Do not add per-user data, partner accounts or sharing features. The CLI can still create more accounts, which all see the same ledger; keep that for admin and recovery only.
- The API tests' `FakeClock` starts at the real time, not a fixed date. supertest's cookie jar expires cookies by the real clock, so from 2026-11-28 12:00 UTC (the fixed 2026-10-29 plus the 30-day remembered session) every authenticated integration test got a 401.

### Decisions taken in Phase 2

- Divisão de contas saves on its own, as in the design: there is no save button, and edits are sent 500 ms after the last change, so a slider drag makes one request. The settings query is updated from the response, so Lançamentos picks up the new share at once.
- Category usage counts come from the domain over all entries (`categoryUsageCounts`), like the "Todos" filters. The delete check uses the same data.
- New and edited categories take a color from the 8-color palette; the API rejects any other color. The type is fixed after creation.
- Deleting an unused category needs no confirmation, as in the prototype.
- `useCategories` and `useSettings` now live in `features/settings/api.ts`; `useCategoryCatalog` adds the usage counts for Configurações.

### Decisions taken for the category lists (PR #49)

- No state of the page grows with the number of categories. Each list scrolls inside its card, capped at `CATEGORY_LIST_ROWS` (8) rows of 60px, so the other list and the sections after it (Divisão de contas, Idioma e moeda) stay a short scroll away. With 500 categories the page is about 1,600px tall at 1440px and 2,700px at 375px, against about 28,000px before.
- Rejected: a "Mostrar todas" button (opening it brings the long page back), a Receitas / Despesas toggle (it drops the design's two cards and hides a list behind a click) and pagination (heavy for a settings list; search plus scroll reaches any row sooner).
- One search above both cards filters by name, ignoring case and accents (`searchCategories`: "saude" finds "Saúde"). It shows only once a list has more than 8 categories, so a small instance looks exactly as designed, and it stays while a query is typed. Each card's count shows its matches, and a card with none says "Nenhuma categoria encontrada para “{busca}”".
- Creating a category clears the search and scrolls the new row into view, so the toast never confirms a row the user cannot see. The row being edited stays in the list whatever the query, so unsaved input never disappears.
- Once shown, the search stays for the visit, even if deletes bring every list back under the limit, so it never disappears under the caret. A new query also cancels the scroll to a just-created row.
- Each list is a labelled, focusable region ("Lista de receitas", "Lista de despesas") with a focus ring, so it scrolls from the keyboard.

### Decisions taken in Phase 3

- "Registrar acerto" uses the existing `POST /api/transactions`; there is no acerto endpoint. The balance and the entry come from the domain (`computeSettlement`, `settlementEntry`) on the client, from the month already loaded for the tiles.
- The Acerto dialog follows the prototype where the story is silent: the share text says "Já combinado" for scheduled acertos, the copy-failure note is a `role="status"` in amber, and "Incluir contas previstas" resets to on each time the dialog opens.
- "Gerar acerto" shows in month mode only, as in the prototype.
- On phones the dialog's money columns shrink to 88px so bill names stay readable.
- "Agora não" on the recurring banner is stored in `localStorage` (`livro-caixa:recurring-dismissed:{YYYY-MM}`), per month and per browser. When storage is unavailable, the banner stays hidden until the page reloads.
- `POST /api/recurring/generate` recomputes the candidates and refuses any series that is no longer one (409), so a second tab or a double click cannot duplicate entries. The 409 message "Esses lançamentos já foram gerados. Atualize a página e revise de novo." is not in the design; it was written for this case.
- The recurring candidates query lives under the `transactions` query key, so any change to the ledger refreshes the banner.
- On phones the Gerar recorrentes table scrolled sideways, like the prototype's 880px table, until PR #28 stacked its rows.
- The Gerar recorrentes table is `shrink-0` in its scroll body. As a flex item with `overflow: hidden` (for the rounded border) its minimum height was 0, so with many series it shrank to the body and clipped its last rows, leaving nothing to scroll. The Fechamento tables sit inside section wrappers and the Acerto dialog scrolls as a whole, so neither had the bug.

### Decisions taken in Phase 4

- The current `partnerShare` applies to past months in "Com previstos", as in the prototype, because `settings` holds one share. Changing it restates the expected acerto of earlier months.
- The chart is CSS bars with no chart library, as in the prototype, so route chunks stay small.
- The Resumo table is a real `<table>`, unlike the prototype's grid. Its columns are slightly narrower than the design's, with a 1140px minimum width, because the design's own minimums overflow the 1232px page and would scroll sideways on a desktop.
- The month link is a 44px `Link`, not the prototype's 40px button: it navigates, and the touch-target rule applies.
- Bar labels use U+2212 for negatives, where the prototype keeps Intl's hyphen.
- The summary query lives under the `transactions` key, so any change to the ledger refreshes it. A share change needs no invalidation: it happens on another route, and the summary refetches when `/resumo` mounts.
- `SummaryTiles` moved to `shared/` now that two screens use it.
- Like the other screens, Resumo shows no page-level message when its query fails, and the design has no copy for one.

### Decisions taken in Phase 5

- The averages use the 12 months before the viewed month, while the bars use the 12 months ending at it, as in the prototype. Averages skip months with no data, and the donut's history divides by the months that had a counted expense.
- "Abrir acerto" and "Revisar e gerar" open their dialogs in place on Visão geral, so closing returns to the dashboard. The prototype goes to Lançamentos instead; this departure was approved for Phase 5.
- The banner in "Em aberto no mês" is the prototype's compact one, not `RecurringBanner`. It has no "Agora não" and ignores a dismissal made on Lançamentos.
- Unknown paths redirect to Visão geral, the same home as `/` and the login.
- "Confirmar", "Ver tabela" and "Revisar e gerar" are 44px, not the prototype's 36px, and "Abrir acerto" is 44px, not 40px, because of the touch-target rule.
- "{n} contas divididas" reads "1 conta dividida" for one bill, where the prototype always uses the plural.
- A negative net-spend average divides by its absolute value, so "acima" and "abaixo" stay correct where the prototype would invert them.
- On phones "Confirmar" takes its own line in each row, or the description would have no room. The date column is 64px, not 56px, so "Em 10 dias" stays on one line.
- The axis scale starts at R$ 4, not the prototype's R$ 1, so an empty chart shows whole reais instead of rounded quarters.
- The bars take keyboard focus and show the tooltip, and their aria label adds acertos and balanço, which the prototype leaves to the mouse.
- The "Receitas e despesas" chart departs from the prototype, by approval, so the sign of a month's balance can be read without the tooltip. The acerto is stacked on the income bar as a blue segment (`bg-settlement`, at least 3px tall, with a dark line above it, drawn as a shadow so it takes no height, as a non-color cue) but is still not counted as income. The axis maximum is `max(income + settlement, expense)`. A balance strip under the bars shows ▲ / ▼ / · and the signed compact value (`text-income`, `text-expense`, muted for zero), only for months with data, and only the glyph below 1024px (`lg`), because the pt-BR amount does not fit a column any narrower. The viewed month's column is tinted with a translucent `bg-ink/5`, so the gridlines show through, and hovering it darkens it to `bg-ink/10`. A balance whose compact text rounds to zero shows the zero glyph and "0", while the month's aria label keeps the exact balance and its sobrou/faltou word. The legend adds Acertos, Sobrou and Faltou, `dashboard.chartHint` is rewritten, and the month aria label ends with "sobrou" or "faltou" (nothing for zero). No API, domain calculation or schema change was made.
- The acerto badge keeps the prototype's rule: a 0% share with split bills reads "Sem contas divididas".
- While another month loads, the cards keep the last data and name that data's month. The heading already shows the new month.
- `SummaryTiles` gained `hint` and `delta`; tiles with a hint use the design's ink label and 28px value.

### Decisions taken in Phase 6

- Quantities are integers scaled by 1e8 (`quantity_e8`), so `0,0038961` needs no float math. In a quantity with no comma, a dot is the decimal separator (`4.89`), because many decimals are common and thousands are not.
- Amounts stay in integer cents, so a quote below R$ 0,01 cannot be represented. Nothing in the prototype's classes needs one today.
- The app can start with no closings, which the prototype cannot. The open month is then the previous calendar month. Tiles show "—" with "Primeiro fechamento", the labels drop the month ("Desde o fechamento", "Último fechamento"), the hint reads "Nenhum fechamento registrado", and the chart shows only the open month. None of this copy is in the design.
- An empty portfolio reads "Nenhum ativo na carteira.", which is not in the design either.
- "Modo tranquilo" is not saved, as in the prototype: it starts on at each visit.
- Row buttons and the grouping control are 44px, not the prototype's 40px and 36px, because of the touch-target rule. The actions column grew from 84px to 92px to fit.
- `SummaryTiles` gained `valueTone` for colored values. On a dark tile, its hint and delta now use the on-dark color, because the muted gray was too low in contrast. No earlier dark tile has a hint or a delta, so Lançamentos and Resumo look the same.
- Grouping and the "Hoje" column are computed on the client from the asset list, like the month view's filters.
- Institution colors follow the order assets were added, so removing an institution's first asset can recolor the others, as in the prototype.
- The first closing opens at once for the previous calendar month, and only once there is an asset, so an empty portfolio shows no banner and a disabled "Fechamento em dia". The first closing's dialog reads "Primeiro fechamento", with "—" for Variação and Rendimento.
- `today` in a closing comes from the client, like every "today" here, so the 25th rule follows the user's calendar. The server's check is against double submits, not against a client that lies about the date.
- The 409 message "Esse fechamento não está mais em aberto ou a carteira mudou. Atualize a página e revise de novo." is not in the design; it was written for this case.
- Buying more of an automatic asset by editing it raises the total but is not a contribution, so it counts as rendimento in the next closing, as in the prototype. Only manual assets have an "Aporte / resgate" field.
- A skipped month closes in sequence, with today's values, as in the prototype.
- A withdrawal larger than the invested amount stops it at zero, where the prototype lets it go negative. What is left is all gain, and a negative cost would break the row's result and the sheet's validation. The full flow still counts in the closing's Aportes.
- The "Aporte / resgate" input is plain text with no decimal keypad hint, because phone decimal keypads often have no minus key.
- Quotes come from brapi and only with `BRAPI_TOKEN` (decided 2026-11-03). With no token nothing leaves the instance, so "sem conta em serviço de terceiros" stays true. Only the `etf` and `fii` classes are quoted, which is what the free token covers; `cripto` and `cambio` keep a typed price.
- Quotes refresh when Patrimônio is read, not on a timer: at one request per asset, a 30-minute timer costs 1,440 requests per asset per month against the free plan's 15,000. A failed lookup still stamps `quote_checked_at`, so a bad ticker is not retried on every page load, and it clears the daily change, which would be an old one. Editing an asset clears the stamp, since its ticker may have changed, so a found quote replaces a price typed by hand.
- The ticker is the asset's name, upper-cased, as the sheet's placeholder suggests.
- The closing uses the stored quotes and does not refresh them: the page has already done so when it loaded.
- `seed:demo` checks the ledger and the portfolio separately, so a dev database from before this phase can still get its demo portfolio.

### Decisions taken for the quote status (PR #25)

- The asset tag replaces the design's "Cotação automática" with the quote's real state. None of this copy is in the design: "Atualizada agora", "Atualizada há {n} min", "Atualizada há {n} h", "Atualizada há {n} dia(s)", "Cotação indisponível", and the footer's extra line "Sem cotação, o ativo usa o último preço salvo. Para atualizar, edite o ativo.". The sheet keeps "Cotação automática" as the name of the pricing mode.
- "Há…" measures brapi's `regularMarketTime`, not our check, because the page checks on load: our own time would almost always read "agora", and a Friday close would look fresh on a Saturday. Without a usable time from the source, it falls back on the time of the check.
- One tag covers every reason for no quote: a class that is never quoted, no `BRAPI_TOKEN`, an unknown ticker, a provider failure. On an instance with no token, every automatic asset shows it, and that is intended: no one is fetching that price.
- The tag uses the "Previsto" amber, since the price asks for attention but nothing is wrong, and takes its own line under the institution, so every such row breaks the same way.
- An unavailable price is aged under it in the Cotação column: "em dd/mm" for a price only ever typed, "há…" for the last quote found.
- An edit that changes the ticker, the class or the price forgets the quote and dates the price today, because the price may now be typed. Other edits, such as the institution or the quantity, keep the quote and the price's date, so renaming a broker does not make an old price look recent. Either way, the next read checks again.
- A daily change exists only alongside a quote. A failed check, a forgotten quote and a missing provider all clear it, so "Hoje" never shows a change next to "Cotação indisponível". The demo seed loses its sample changes for this reason.
- With no `BRAPI_TOKEN`, each read marks earlier quotes unavailable (`markQuotesUnavailable`), so removing the token does not leave them green. The time of the last quote stays under the price.
- The label is computed at render and does not tick while the page stays open.
- `seed:demo` stores no quote, so the demo portfolio's automatic assets read "Cotação indisponível" without a token.

### Decisions taken for the closing's quote copy (PR #26)

- **Quotes come only from brapi's free plan (decided 2026-11-03).** No paid plan and no second provider. What it does not cover, `cripto` and `cambio` included, is kept by hand.
- The design's "As cotações automáticas já estão em dia" and "Já atualizadas, nada a fazer" show only when every automatic asset has a current quote. Otherwise the banner reads "{n} ativos sem cotação usam o último preço salvo." and the dialog adds "Para atualizar o preço, edite o ativo antes de fechar.". The status stays after that edit, because the price is still typed. This copy is not in the design. A missing quote warns and never blocks the closing, so a provider outage cannot stop one.
- Each row of "2. Cotações automáticas" shows the same tag as the assets table.
- The sheet's hints differ from the design because its promise was false: "Cotação automática" reads "FIIs e ETFs", and "Manual, no fechamento" adds "cripto e câmbio", since the closing asks for a manual asset's value each month. An automatic asset in a class with no quote is still allowed, and its price field reads "Esta classe não tem cotação automática. Mantenha o preço atualizado aqui ou use o modo manual.".
- Quotes are requested one at a time, because brapi's free plan allows one simultaneous request. A real token took about 1.3 s for 6 lookups, so the 3 s limit covers around 14 assets per read. Assets not reached stay due and are not marked, and so does a lookup cut short after an earlier one used the time, or a large portfolio would flag a healthy ticker on every round. The first lookup of a round had all 3 s, so it counts as failed; a hung provider costs one slow page load per asset and not one per read forever.

### Decisions taken for the phone layout (PR #28)

The design has no phone drawing beyond stacking, so everything here was decided in code. Breakpoints: stacked tables and the nav bar below 768px (`md`), fitted charts and the short login panel below 640px (`sm`).

- **One DOM, restyled with CSS.** Nothing is rendered twice for phones, because happy-dom ignores media queries and duplicated controls would break role queries. A stacked row is the same grid with other placements (`[grid-area:…]`), and labels that only phones need come from `data-label` through `STACKED_CELL_LABEL` (`shared/stacked.ts`).
- Below 768px the nav is a fixed bar at the bottom with an icon over each label: Visão geral, Lançamentos, Patrimônio, Resumo mensal. Configurações does not fit a fifth slot at 320px, so on phones it is reached from the account menu. `main` and the toasts leave room for the bar through `--phone-nav-clearance` (`index.css`), which is zero from 768px. Both of Sonner's offsets use it, because Sonner's own phone layout stops at 600px. From 768px to 1023px the nav has its own header row, and from 1024px it is inline.
- Lançamentos stacks each entry in three lines: description and value, date and category, then the toggles and actions. The "Tipo" pill and the "—" of "Dividido" are hidden there, since the value's sign and color tell the type. The header keeps only the three sort buttons.
- Resumo mensal stays a `<table>` whose rows become grids, and every element states its ARIA role, because browsers drop table semantics once `display` changes. A month with no entries keeps only its first line.
- Patrimônio stacks each asset on a grid of 6: name beside the current value and result, then Qtd., Preço médio and Cotação, then Aplicado, % carteira and the actions. A manual asset has no unit line.
- The dialogs of Gerar recorrentes and Fechamento stack their rows the same way, with each input under its label.
- Below 640px the three charts shrink to the screen instead of scrolling. The first axis label wraps ("Dez" over "’25"), and Balanço por mês hides the value over each bar, which the table below repeats.
- Below 640px a chart tooltip is placed against the whole plot, not its month's column, which is narrower than the tooltip.
- The nav stays second in the DOM at every width, so keyboard focus matches the screen from 1024px. Below that, focus reaches the nav before the account button although the nav is drawn after it. Any other order would move the mismatch to the desktop, where a keyboard is most likely.
- Tailwind only sees class names written out in full, so the `[grid-area:…] md:[grid-area:auto]` pairs are literals in each file and cannot come from a helper.
- Stacked, the 36px pills get a 44px touch area from a pseudo-element, and row buttons, pager buttons and "Abrir mês" are 44px.
- On phones the login panel keeps only the logo and the headline, so the form is on the first screen.
- From 768px to about 1200px the tables still scroll sideways inside their card, as before.

### Decisions taken for entry validation (PR #31)

- `isIsoDate` accepts only a day that exists on the calendar, from 1900 on. It was a shape check, so the API stored `2026-02-31` or `2026-99-99`, which no month view would ever list. Every date the API reads goes through it: entries, the search range, recurring items and each `today`. The lower bound is there because no ledger goes back further and `Date.UTC` reads the years 0 to 99 as 1900 to 1999.
- An entry's amount, typed or generated from a recurring series, is at most `MAX_ENTRY_CENTS`, R$ 1 bilhão. A cap on each entry is what keeps totals exact: a safe-integer check alone would still let two huge entries add up past `Number.MAX_SAFE_INTEGER`. The answer above it is the generic 400 "Dados inválidos.", since the design has no copy for it.
- Entries stored before this fix with an impossible date are left as they are; nothing looks for them. Such an entry shows only in "Todos", and saving it asks for the date ("Informe a data."), which is how it gets corrected.

### Decisions taken for the login burst (PR #32)

- `Login` handles one attempt per client IP at a time (`KeyedQueue`). The lock was checked before the password and the failure counted after it, so attempts sent together were all checked before the first one counted: 30 at once meant 30 guesses, and the right password among them signed in. Now the sixth waits for the fifth, finds the lock and answers 429.
- The queue is per IP, which covers the e-mail + IP lock too. Other clients do not wait, and a locked client's queued attempts end at once, without a password check.
- Clients that share an IP share the queue, as they already share the per-IP lock: behind a reverse proxy in another container with `TRUST_PROXY` left at `loopback`, every sign-in waits its turn. At most 20 password checks stand ahead before the IP lock ends the rest. The answer is the same as for the lock: set `TRUST_PROXY`.
- The queue has no length limit. A flood from one IP keeps its requests waiting until the 20th failure locks the IP, and then they end at once. A limit would need a new answer for "too many at once", and the per-IP lock already bounds the password checks.
- `createContainer` takes an optional `hasher`, so the HTTP test counts the passwords checked with a fake one (`CountingHasher` in `test/harness.ts`).

### Decisions taken for the security hardening (2026-11-15)

- The e-mail check (`isEmailAddress`) tests the length (254) before the pattern, and the login password is capped at 1024 characters. The pattern backtracks quadratically: one unauthenticated 100 KB request held the event loop for about 3 s, before any throttle counted it. The pattern itself is unchanged, so the same addresses are accepted.
- Login has a third limit, per e-mail whatever the IP: 50 failures in an hour lock the e-mail for 5 minutes, and a successful sign-in clears the count. It caps guessing one account from many addresses. Anyone who knows the e-mail can trigger the lock, so the threshold is high and the lock short.
- Guesses for one e-mail sent together from many IPs run at once, because the queue is per IP. Each password check in flight takes one of the failures the e-mail has left, so a burst cannot check more than the limit. The e-mail is not queued: the owner must not wait behind an attacker.
- `CreateUser` and `ResetPassword` refuse a password over 1024 characters, the most the sign-in request accepts.
- The per-account (e-mail + IP) count now forgets failures after 15 minutes; before, four failures counted forever. With every policy windowed, `LoginThrottle` drops finished keys at most once per window, when a failure is registered, so its map no longer grows for the life of the process.
- Security headers are set by the app, not left to the proxy, so every instance has them. `style-src` allows inline styles because components size bars and charts with `style`. HSTS is tied to `SECURE_COOKIES=true`, the one setting that says the instance is behind HTTPS, and does not include subdomains.
- With `SECURE_COOKIES=true` the cookie is named `__Host-lc_session`, which a sibling subdomain cannot set. Sessions opened under the old name end at the first deploy of this change: users sign in once more, and that sign-in (or a sign-out) revokes the old session and clears its cookie.
- The cross-site check trusts `Sec-Fetch-Site` and lets requests without it through. Only browsers attach a victim's cookie, and every current browser sends the header; the CLI and scripts do not.
- A request with `X-Forwarded-Proto: https` while `SECURE_COOKIES` is off logs one warning. The header is read raw, whatever `TRUST_PROXY` says, because a forged one costs a log line.
- Passwords need 12 characters (`MIN_PASSWORD_LENGTH`) when created or reset. Existing passwords are not rechecked.
- `docker-compose.yml` publishes the port on `127.0.0.1` unless `BIND_ADDRESS` says otherwise, because Docker's port rules bypass `ufw`. `ADMIN_PASSWORD` is no longer required by the file, so it can be removed after the first boot; a first boot without it logs the "No users yet" hint. The container drops all capabilities and sets `no-new-privileges`.

### Decisions taken for the sticky header (PR #34)

- From 768px the header is `position: sticky; top: 0` with `z-40`, below the `z-50` dialogs, sheets and menus. On phones it scrolls away as before and the nav stays a fixed bottom bar.
- The header sticks only on screens at least 480px tall (the `tall` variant in `index.css`). A phone held sideways is 768px wide or more but under 450px tall, and the two-row header would keep over a quarter of it.
- `html` gets `scroll-padding-top: var(--sticky-header-height)` from 768px on those tall screens, so a focused field or a scroll target is not hidden under the header. The variable is 6.75rem (108px, the two-row tablet header) and 4rem (64px, the single row) from 1024px. The header's inner container takes its `min-height` from the same variable, and an e2e guard fails if the header's content ever grows taller than it.

### Decisions taken for the project site (PR #37)

- It lives in this repository as the `@livro-caixa/site` workspace and deploys from GitHub Actions, not from a `gh-pages` branch.
- Its copy is in English, for contributors and self-hosters. The app is shown in English with dollars (US-12), screens carry their English names and the pt-BR name as a gloss.
- It promises only what is built: backup, export and changing the password in the app are listed as open work, not as features.
- Screenshots are WebP, re-encoded by Chromium in the capture script, so no image library is added. Desktop shots are 1440×900 at 1x, the phone shots (the dashboard in the hero below 640px, and Lançamentos) are 375×812 at 2x, and the Open Graph image is the dashboard laid out at 1200×630.
- The header sticks to the top from 640px only, so on phones it does not take a share of the screen, as in the app.

### Decisions taken for the site's dark mode (PR #50)

- The site follows the OS only. A visitor reads one page once, so a stored per-device choice, as the app has, would be weight with no use.
- "The page rises to meet the ink": the header, hero and footer keep #17201C, and the paper darkens toward it (#1B241F, cards #222C27, bands #1F2924). The same palette as the app's dark theme, so the screenshots will sit on a page of their own colors.
- `--color-ink` was both text and a dark surface. The surfaces moved to `surface-strong` / `on-strong`, which never flip, the same split as in the app. Tailwind's `text-white` (×11) and `bg-white` (×3) went to `on-strong` and `card`.
- The rule that ink-filled primary actions turn mint in dark has no target on the site: its only filled buttons are already mint, on the ink band.
- Dark screenshots came in a follow-up (PR #52), once the app's dark mode was on `main`, since a capture before it gave light images and a `<source>` with a missing file shows a broken image. Every screenshot is a `<picture>` whose `(prefers-color-scheme: dark)` source comes before any light one, because the browser takes the first match; the hero's order is phone dark, desktop dark, phone light, then the `<img>`. A test checks that order.
- A vitest test reads both token sets from `styles.css` and checks WCAG 2.2 contrast for the pairs the page draws: 4.5:1 for text, 3:1 for the focus ring. Borders and dividers are decorative and not checked.

### Decisions taken for serving under a dot-directory (PR #42)

- `send` (1.2.1, under Express 5.3.0) applies its `dotfiles: 'ignore'` policy to every segment of an absolute path, so `sendFile(join(root, 'index.html'))` answered 500 (the error handler maps send's `NotFoundError` to `internal_error`) when the checkout sat under a dot-directory such as `.claude/worktrees`. The SPA fallback now calls `sendFile('index.html', { root })`, so only the path below the static root is checked.
- `express.static` was not affected: it already takes the root as an option. `dotfiles` is not set to `'allow'`; a request for `/.env` or `/.git/config` still never returns the file, and falls through to the SPA fallback, which answers with `index.html`.

### Decisions taken for error statuses and the SPA fallback (PR #43)

- The error handler answers an error carrying an integer `status` from 400 to 499 with that status: 404 as `not_found` (`api.routeNotFound`), every other 4xx as `validation_error` (`api.invalidData`). The raw message is never sent, since a framework message can name internals, and a 4xx is not logged. Anything else is still logged and answered 500 `internal_error`. Before, malformed JSON, an oversized body and an unsupported charset all answered 500.
- The SPA fallback serves `index.html` only when the URL path has no file extension and is not under `/assets/` (`isNavigation`). Anything else falls through to the shared JSON 404, also registered after the fallback for non-API paths, so a missing hashed asset is a 404 instead of an HTML page that the browser fails to parse as a script or stylesheet. The `/api` 404 is unchanged.
- Only extensionless dotfile requests (`/.env`, `/.git/config`) still fall back to the app, because Node reads no extension in them. One with an extension (`/.env.production`, `/.well-known/security.txt`) gets the JSON 404. No file is served either way.
- A missing `index.html` (an empty or partial `STATIC_DIR`, that is, a broken deploy) is a server fault: `sendFile` has a callback that passes the failure on as an error without send's 404 status, so it is logged and answered 500 `internal_error`, as before PR #43. If the headers already went out (a client aborting mid-download) nothing is logged or sent. The generic rule that a 4xx from the framework keeps its status is unchanged. The `sendFile` callback mirrors what Express's own default skips (`isServerFault` in `send-file-error.ts`): no error, headers already sent, `ECONNABORTED` (the client left while `send` was still stat-ing the file, before any header) and a `write` syscall error are not faults and are neither logged nor answered. Anything else, including `ENOENT`, an unreadable file and `EISDIR`, becomes the logged 500.
- A bare trailing dot (`/lancamentos.`, a link pasted from chat) is still a navigation: only a dot followed by at least one character is an extension. The error handler calls `next(err)` when headers were already sent, and the JSON body limit is the exported `JSON_BODY_LIMIT_BYTES`.

### Decisions taken for the company area (US-15)

- Simplified on purpose, after a first spec was judged overengineered: revenue entries and per-competência values only, no company ledger, recurrence, tax tables, reopen or regenerate.
- The DAS rate is typed (given by the accountant), not computed from Simples tables. The IRRF is typed, never computed.
- Fator R uses only data in the app, over M−11..M, with a fixed 28% target (a constant, not a setting).
- The initial-months rule (minimum pró-labore for the first N competências) comes from the accountant. The salário mínimo is a setting the user updates every January.
- DAS, INSS, IRRF and the accounting fee are only tracked, with "confirmado" flags. They never enter the personal ledger.
- "Gerar lançamentos" runs once per competência and creates two pending receitas. Later edits do not propagate; corrections are made in Lançamentos.
- Holidays are ignored for the receipt date, and the INSS ceiling is ignored.
- The area is opt-in, one company per instance. Disabling keeps data.
- Generated descriptions carry the month label with the year; a zero value is never generated; the selected categories are protected from deletion; the first competência is fixed once data exists.

### Decisions taken for weekly recurrence (US-14)

- The source of a series for month M is its latest occurrence on or before M's last day, and its frequency picks the rule. A later month never hides an earlier one.
- Weekly candidates are the source's weekdays after the source's date. A monthly source keeps US-07's rule.
- The generate body did not change. Monthly items match by series, and weekly items by series and date (`matchRecurringItems` in the domain). The 409 still guards a second tab and a double click.
- The form reuses `Segmented`, which gained an optional `labelledBy`, so "Frequência" is announced once.
- "Dias da semana" / "Weekdays" is new copy, not in the design. It names the chip group for screen readers.
- The repository drops stored weekdays outside 0–6, and falls back to monthly when none is left.
- The banner, the footer and the generate button count occurrences, not series.
- On phones the weekly date list is a two-column grid.

### Decisions taken for the site's recurring card

- The Gerar recorrentes screenshot was missing because every demo series already had its October 2026 occurrence, not because nothing was pending. The capture now opens November 2026, where the weekly Diarista series offers 9 occurrences.
- Diarista (Moradia, R$ 120,00 per visit, Mondays and Fridays) keeps every month positive except July 2026, which was already negative because of the vacation trip.

### Decisions taken for dark mode (US-13)

- The theme is per device (`localStorage['lc-theme']`: `system`, `light` or `dark`; default `system`), not a setting: language and currency belong to the instance, but each partner may want their own theme. No API, schema or migration change.
- `public/theme-init.js` sets `.dark` on `<html>` before the app loads, so a dark device never flashes the light page. It is a classic script from `'self'` because the CSP forbids inline scripts. `ThemeProvider` takes over after mount and follows the system only while the choice is Sistema.
- `--ink` was both text and the dark surfaces. Text keeps `--ink`, which flips. Surfaces that stay dark (header, phone nav, Saldo tile, tooltips, acerto header, avatar, login panel) use `--surface-strong` / `--on-strong`, the same in both themes. Action buttons and checked controls use `--primary`, which turns mint in dark. Filled settlement and expense buttons use `--on-accent`, which turns ink in dark.
- In dark the page (`#1B241F`) and cards (`#222C27`) rise above the unchanged ink band, which keeps a 1px line (an inset shadow, so the header's height and its scroll padding still match).
- Shadows and overlays are tokens (`shadow-segment`, `shadow-popover`, `shadow-sheet`, `shadow-tooltip`, `shadow-dialog`, `bg-overlay`). A test fails if a component uses `bg-ink`, `text-white`, `text-background`, a hex color or `rgba(`; only `NEUTRAL_SWATCH` is allowed. shadcn's own `dark:` utilities were removed, since the tokens carry the theme.
- The theme has its own "Aparência" section after "Idioma e moeda", saying it applies to this device only, instead of a third select under a title about the instance.

### Decisions taken for language and currency (US-12)

- Both are instance-wide, in the single `settings` row, and default to pt-BR and BRL. Currency is display-only: stored cents never change and nothing is converted.
- Each currency fixes its number locale (BRL pt-BR, USD en-US, EUR de-DE, GBP en-GB), so one decimal mark shows on screen at a time. Only the word in compact chart labels follows the language.
- No i18n library. A typed flat catalog in the domain: pt-BR defines the keys, `en` is typed as the same shape, and entries with values are functions. A test checks that both languages have the same keys and arities and that no key is in two sections. The catalog is split by section so each feature owns its own pair of files.
- The domain keeps no current language: validators, dates, share text and breakdown names take a translator or a money format as a required argument. Validators return the translated text.
- Use cases receive a `TranslateProvider` that reads the instance language when it is needed, so a change applies at once. `ApplicationError` carries the already-translated text, and the error handler translates the messages it raises itself (invalid data, 404, 500, expired session). The 500 path falls back to pt-BR if reading the settings fails.
- `PUT /api/settings` merges what it receives onto the stored settings. The language section and the split section each send only their own fields, so a stale draft in one cannot undo the other.
- The web reads `GET /api/preferences` (public) into one query and sets `<html lang>`. Tests seed that query, so no request is made. `PreferencesProvider` renders no app until the query has data (a blank page, or the labelled spinner below when the wait is long), so the app never shows or reads money under a guessed currency (and an English instance never flashes Portuguese). If it fails after `MAX_PREFERENCES_RETRIES` automatic retries (one), or after a single timeout, a `role="alert"` in both languages (pt-BR first, from the catalog) offers "Tentar novamente / Try again" in place of the app.
- Saving settings sets the preferences query from the server's response (the merged settings), not from what the client sent, so a change made on another device is not hidden. A language change invalidates the `['transactions']` queries; a currency-only change does not.
- Typed amounts are read with the currency's marks, mirrored from the pt-BR rules. In USD and GBP `1,234` is 1234, and `1.234` is refused rather than rounded to 1.23.
- Persisted enum values, routes, category names, entry descriptions and the description of an acerto already registered do not change with the language.
- The instance language is cached in memory by `CachedSettingsRepository` (a save replaces it) and every message goes through one translator that falls back to pt-BR when the settings cannot be read, so even the 401, 404 and 400 answers keep the error shape.
- Signing out keeps the preferences in the query cache, and the API client reads the language from them, not from `<html lang>`. Changing the language refetches the queries that carry server-written text (the dashboard).
- Settings saves run one at a time: `useSaveSettings` uses the mutation scope `settings-save`, which TanStack keeps in the mutation cache, so it is shared by every call site (language, currency, partner split). A save is sent only after the previous answer has been applied, so the caches end on the server's latest state. A test with deferred responses reproduced the race before the fix.
- The preferences request is aborted after 10 s (`PREFERENCES_TIMEOUT_MS`), so a stall ends in the error screen and its retry. The error screen uses `AlertBanner` and `Button`, marks each language with `lang`, keeps the retry button outside the alert and keeps it mounted and focused while a retry runs (`aria-disabled`, and the query's `errorUpdateCount` instead of `isError`, because a retry puts the query back to pending).
- The preferences response is validated (`isLanguage` / `isCurrency`): an empty or non-JSON 200 is a failure that ends in the error screen, never a guessed localization. The request ends when the query is cancelled or after 10 s. The initial load retries once automatically; a click on the retry button is a single attempt. While it runs the button shows a spinner and is `aria-busy`, and a polite `role="status"` says that it is retrying and that it failed again (catalog keys `preferences.retrying`, `preferences.stillFailing`, each line with its `lang`). The button's name has a visually hidden comma between the two languages.
- A timed-out preferences request (`PreferencesTimeoutError`) is not retried automatically, so a stalled server reaches the error screen after one 10 s timeout instead of three. Other failures still get the automatic retry. The manual-retry flag is cleared once the attempt settles, and the response is validated once, at the fetch boundary.
- The preferences query uses `networkMode: 'always'`: with the default, a browser reporting offline would pause it, the 10 s timeout would never start and the spinner would turn forever. The request fails instead and the error screen with its retry appears. The "still failing" status resets when a load succeeds, so a later failure does not open the error screen already saying it.
- Preferences are checked at both boundaries that bring them in, with one guard (`isPreferences`): the fetch, and the answer to a settings save. A save answered with a language or currency the app does not know leaves the preferences as they were, since localizing them would throw during render.
- The spinner's `role="status"` region is mounted from the start and filled after the delay, so screen readers announce the label.
- The retry button's spoken separator between the two languages comes from the catalog (`preferences.separator`), not from the component.
- When the first preferences load takes longer than `SPINNER_DELAY_MS` (1 s), a spinner labelled "Carregando…" / "Loading…" (`preferences.loading`) is shown, so a slow server does not look like a blank page. A fast load shows nothing.
- A settings save attempted offline fails at once with the existing "server unreachable" toast instead of pausing the shared queue (`networkMode: 'always'` on the save mutation), so one offline save cannot hold the later ones.
- The language and currency selects show the picked value while their save is pending (`usePendingSettings`, reading the mutations with `mutationKey: ['settings-save']`) and go back to the stored value if the save fails.
- Quantities read a group mark before three digits as thousands in USD, GBP and EUR; BRL keeps `1.000` as 1.
- On phones the bottom bar's labels may wrap in English ("Monthly summary"), so its items align to the top.

## Roadmap

### Phase 11 — Empresa v2: company cash book (US-16)

_Done: PRs #67 plan, #68 spec, #69 domain and i18n, #70 API and the Competência and Lançamentos tabs, #72 the Visão geral tab, #74 the e2e, the demo company and the final validation._

**Handoff for a new session (2026-12-08, after wave 4).** _Wave 5 is done (PR #74), so Phase 11 is complete; these notes stay for the deploy steps and for history._

- **Waves 1–4 are done and merged** (PRs #67, #68, #69, #70, #72). `main` has the whole US-16 feature: the API, the Competência, Lançamentos and Visão geral tabs, and Configurações › Empresa. Only wave 5 is left.
- **Wave 5, the last one, was approved by the owner and is done (PR #74)**, as planned below. E3 retook the site screenshots; the owner chose no company screenshot.

  | ID | Task | Model |
  |---|---|---|
  | E1 | New `e2e/empresa.spec.ts`, using the helpers in `e2e/helpers.ts` and the style of `e2e/visao-geral.spec.ts`. Flow: enable the company in Configurações › Empresa → add a faturamento → the derived entries appear with their due dates → "Confirmar pró-labore" → the pró-labore and dividend receitas show in the personal Lançamentos → delete the faturamento → its pending dividend and receita go away. Add a short Visão geral check: tiles, a "Confirmar" on a due, and the toast. | sonnet |
  | E2 | Company demo seed in `apps/api/src/seed-demo.ts` (`bun run seed:demo`), loaded only when the company tables are empty, like the ledger and the portfolio. Use the owner's flow below: first competência 2025-11 or the seed's first month, invoices issued on the 1st, the pró-labore confirmed in past months, past derived entries confirmed. The seed's personal receitas come from the sync, so run the sync, not raw inserts. | sonnet |
  | E3 | Site screenshots: neither `apps/site` nor `apps/site/scripts/capture.config.ts` shows the company area today. If E2 adds receitas to the personal months the site captures, run `bun run capture:site` and commit the new images. A company screenshot on the site is optional; ask the owner. | haiku |
  | V1 | `bun run test`, `lint`, `typecheck`, `build`, `test:e2e`; update this file (test counts, Phase 11 ✅, the Summary row, "What comes next"); mark US-16 done in `docs/user-stories.md` (its heading, as US-15's was) | haiku |
  | V2 | UI check of the three company tabs with the demo seed, at 1440px and 375px, light and dark | sonnet |
  | V3 | `code-review` at medium after each push, until a round finds nothing important; then a green CI and the merge | sonnet |

  E1 and E2 touch different files and can run in parallel worktrees. E3 waits for E2. Branch `feat/company-v2-e2e` (or one branch per writer, merged into it).
- **Setting up a company scenario by hand** (UI checks, the seed), as wave 4 learned:
  - throwaway database: start the API with `DATABASE_PATH=<scratch>/x.sqlite`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`; vite with `--host 127.0.0.1 --strictPort` on a free port;
  - `PUT /api/company/settings`: enabled, first competência, minimum wage 1.621,00, DAS rate 6%, honorários 159,00, pró-labore day 3, opening balance 0 and its date;
  - **the competências the enable creates keep the rates they were created with.** If the rates were set after enabling, `PUT /api/company/months/:month` on each month (or set the rates before enabling); otherwise the DAS is 0 and the dividends are wrong;
  - then `POST /api/company/entries` with the faturamento of 7.753,20 issued and received on 2026-12-01, and confirm the November pró-labore, its INSS and the December dividends. Expected with today = 2026-12-08 (the client's date, which the app sends to the sync and the overview; on another day the relative labels and the overdue dues change, so pin the browser clock or read the figures by date): balance 7.753,20 (projected 465,19), "A pagar no mês" 337,31 (2 dues), free to transfer 5.508,01 ("A cobrir pela próxima nota" 1.780,00: the December gross pró-labore 1.621,00 plus the December honorários 159,00, which no invoice has covered yet), dividends 5.508,01, net pró-labore 1.442,69, INSS 178,31, DAS 465,19 due 20/01/2027; January shows the negative-balance banner.
- **How the waves were run:**
  - the `orchestrator` skill: the main session plans and verifies, and Sonnet or Haiku subagents do the work;
  - parallel writers each get a git worktree whose first step is `git reset --hard <integration SHA>`;
  - after each push, `code-review` at medium runs in a subagent, and the fixes go back to the worker that wrote the code, test-first. A code wave takes 2–7 review rounds; stop when a round finds nothing important;
  - a worker that changes layout cannot see it: a separate UI-check worker with the built-in browser verifies every layout fix before the PR;
  - two workers committing on one branch at once must each stage only their own files;
  - the owner approves each wave's plan before it starts. Merging after review and a green CI needs no ask, except for new UI copy, which the owner reviews first.
- **Local environment quirks:**
  - web tests need `NODE_OPTIONS=--no-experimental-webstorage` on Node 26;
  - `bun run lint` reports an error in `data/import/import-planilha.ts`, which is the owner's gitignored local folder; CI never sees it;
  - a Docker app on the owner's machine also listens on port 5173, so run vite with `--host 127.0.0.1 --strictPort` and open `http://127.0.0.1:5173` for UI checks.
- **Owner, when deploying `main`:**
  - November 2026 is a legacy-generated month, so its new pró-labore entry starts without a personal receita. The owner deleted the US-15 receitas, so use "Recriar na PF" on it;
  - set the pró-labore payment day to 3 in Configurações › Empresa (the default is 5);
  - re-enter the invoice of 01/12/2026 (7.753,20), then confirm what was paid: the November pró-labore (paid 03/12), its INSS (paid 07/12) and the December dividends (03/12).
- **Still open (S1 open points):**
  - the DAS weekend rule (`DAS_WEEKEND_RULE`, today the previous business day) is to be confirmed with the accountant;
  - the IR exemption on dividends is not checked by the app.
- **Deliberate decisions that reviews keep raising:**
  - one complementary DAS per competência; once it is confirmed, a further difference only shows the computed amount;
  - a receipt date before the issue date is allowed (advance payments);
  - migration 008 drops the US-15 revenue and month data, as the owner chose.

**Why.** Using US-15 on a live instance showed three gaps. First, a generated competência could not be undone: deleting the generated receitas left `generated_at` set, with no way back. Second, the app's competência was the service month, while the accountant and the Simples Nacional use the month the invoice is issued (the PA), so the default receipt date fell a month late. Third, there was no view of the company account: what came in, what is due on which day, and what is free to move to the personal account. US-16 replaces US-15. The owner chose to start the company data from scratch: the migration drops the US-15 month and revenue tables and keeps the settings.

**The flow it models (the owner's December 2026).** The November competência has no revenue: the accountant's payslip has the minimum pró-labore (1.621,00), and its INSS (178,31) is due on 20/12. On 01/12 an invoice of 7.753,20 is issued and received, so it belongs to the December competência. On 03/12 the net November pró-labore (1.442,69) and the December dividends (5.508,01 = 7.753,20 − DAS 465,19 − honorários 159,00 − gross pró-labore 1.621,00) go to the personal account. On 20/01 the December DAS (465,19) and the December INSS are due. The December honorários are due on their configured day of January.

**Owner decisions (interview of 2026-12-07).**

| Topic | Decision |
|---|---|
| Competência | The month the invoice is issued (the Simples PA), not the service month |
| Pró-labore payment | A fixed day of M+1, set in Configurações (moved to the next business day) |
| Dividends | One distribution per invoice, N days after it is received (setting, default 2) |
| What a dividend deducts | Cash basis: the costs the invoice actually pays. An invoice of M covers the DAS of M, which it reserves for M+1, and the fixed costs of M−1 (gross pró-labore and honorários), which are paid in M. Fixed costs no invoice has covered yet carry forward to the next one. So a month with no revenue (November) shows no shortfall, because the next invoice pays it. |
| Accounting fee | A fixed day of M+1, set in Configurações |
| DAS, INSS, IRRF | Day 20 of M+1. The weekend rule is set per kind in S1: the INSS and IRRF collected through DCTFWeb move to the previous business day; the DAS rule is to be checked (Resolução CGSN 140/2018, art. 40, or the accountant) |
| Derived entries | Recomputed while pending; fixed once confirmed (paid) or edited by hand |
| Personal receitas | Created and kept in step automatically (net pró-labore and each dividend) |
| Extra scope | One-off company expenses (with a company category) and the company account balance (opening balance, current balance, free to transfer) |
| Left out | A safety-reserve target and a CSV export for the accountant |
| Existing data | Start from scratch: drop the US-15 month and revenue data and keep the settings |
| Navigation | One "Empresa" nav item with tabs, each its own route: Visão geral, Lançamentos, Competência |

**Wave 1 decisions (S1, the US-16 spec).**

- Lançamentos in month mode lists entries by their **date** (the cash view); the Competência tab groups by competência `month`. A despesa or aporte takes the month of its date.
- Defaults chosen: pró-labore day 5, honorários day 10, dividends +2 days; days 1–31 are clamped to the month's end. Entries dated before the opening balance date are not counted in any balance.
- Pró-labore: the user may type a value, and "Confirmar pró-labore" freezes what is shown; after that `PUT` can still correct it, and there is no unconfirm.
- Free to transfer = current balance − reserved, where reserved is what received invoices charged (DAS shares and covered fixed costs) minus what was already paid for it, never below zero per competência. "A pagar no mês" excludes pró-labore and dividends (transfers to the personal account).
- Review fixes (V1): same-date order is incoming before outgoing, then `created_at`, then id; a dividend's key is its invoice and it moves with it while pending; confirmed or adjusted derived entries never change (orphaned when the invoice is deleted); `reserved` is a formula over competências; "Próximos vencimentos" is relative to today and the chart ends at the viewed month; the Fator R target line falls back to the projection.
- Orchestrator decision: honorários and dividends that fall on a weekend move to the next business day, like the pró-labore (INSS and IRRF to the previous one).
- A derived entry deleted by the user is kept as `dismissed`; a confirmed derived entry is never recomputed and shows "Valor calculado". Unconfirming a company entry returns its personal receita to pending only if the propagation confirmed it and it is unchanged; a confirmed DAS that the plan later raises gets one pending "DAS complementar" entry for the difference.
- Added endpoints beyond the plan's sketch: `POST /api/company/entries/:id/personal` ("Recriar na PF") and the extra fields of the months response (`firstMonth`, `lastMonth`, `entries`). The competência tab is bounded by the first and the last competência.
- The owner's example checks out except March: 2.170,90 needs a fourth invoice of 7.753,20 in March; with three invoices the formula gives 0 and the minimum 1.621,00 applies. The spec states both.
- The DAS weekend rule stays open (`DAS_WEEKEND_RULE = 'previous'`); the Competência result card carries a note that the app does not check the IR exemption on dividends.

**Wave 2 decisions.**

- i18n: 154 `companyLedger.*` keys in `packages/domain/src/i18n/messages/{pt-BR,en}/companyLedger.ts`; identical US-15 strings are reused (`company.*`, `form.*`, `due.*`, `category.*`), so wave 3 keeps those keys when it removes the rest of US-15 (including `company.proLaboreEntry` and `company.dividendsEntry`, used by `derivedDescription`).
- Domain modules in `packages/domain/src/company/`: `ledger`, `due-dates`, `cash-allocation`, `planner`, `derived-description`, `fator-r-legal`, `reconcile`, `personal-sync`, `balance`, `ledger-input`, `ledger-request`, `ledger-views`, plus `ledger-acceptance.test.ts` with the owner's Nov 2026 – Mar 2027 example. US-15 exports stay until wave 3.
- Entry points for wave 3: `planLedger`, `reconcileDerived`, `recalculationResets`, `buildCompanyOverview`, `buildCompanyMonthView`, `listCompanyEntries` (over a `{ settings, months, entries }` snapshot), `decidePersonalSync` / `decidePersonalRemoval` / `decideConfirmationPropagation` / `decideRecreate`, and validators returning message keys.
- The overview's "a cobrir pela próxima nota" comes from the received-invoices allocation up to the viewed month; the Competência tab's comes from the full plan.
- The complementary DAS compares the plan with the confirmed main DAS only and is dated on the computed DAS due date.
- A dismissed non-dividend entry stays when its plan disappears; a dismissed dividend is removed with its invoice.
- The first competência stays frozen once data exists through the US-15 `validateFirstMonthChange`, which wave 3 keeps and calls; the planner also ignores months and invoices before it.
- Reconciliation runs over every competência, so the sync-scope rule in US-16 is an optimization the API may skip.
- Additions to the response shapes: chart `pending*` series, and `beforeOpening`, `complement` and `dismissed` on entries; category requests reuse `categoryInputSchema`.

**Wave 3 decisions.**

- API: migration `008_company_ledger`; `SqliteCompanyRepository` rewritten; use cases in `apps/api/src/application/company/{sync,support,entries,months,queries,categories,settings}.ts`; the US-15 generate, revenues and months use cases removed. Every company write re-plans and reconciles all competências in one transaction and applies the personal-receita decisions; writes plan up to the latest stored or invoice month, and only `POST /api/company/sync { today }` extends to today's month.
- The four company categories are seeded on the first enable when none exist (the story's rule), not by the migration; enabling also runs the sync, so the first competência row exists at once.
- `validateFirstMonthChange` treats as recorded data any manual entry, any confirmed, adjusted or dismissed derived entry, or a confirmed pró-labore; rows the sync creates by itself do not freeze the first competência.
- Entry writes return `{ entry }`; `PUT /entries/:id` on a derived entry accepts only date, value and description (400 otherwise); an unknown entry id is 404 "Lançamento não encontrado."; `GET /overview` takes `today` but does not use it (relative labels come from the client).
- Web: `/empresa` is a layout with a tab nav ("Seções da empresa", links with `aria-current`) and three child routes; `?mes` is carried across tabs; the area calls the sync once per visit and renders the tabs after it settles. The Visão geral tab is only the upcoming-dues list until wave 4.
- Lançamentos keeps its state in the URL (`mes`, `modo`, `tipo`, `status`, `busca`, `ordem`, `direcao`, `pagina`, `itens`); `novo=faturamento` and `editar=<id>` open the sheet from the Competência tab. "Recalcular" lives only on the Competência tab. Deleting a confirmed derived entry is refused in the client before the request.
- US-15 leftovers removed: the old page, components and e2e spec, the US-15 domain types, validators and computations (`validateFirstMonthChange` and `validateSettings` stay), and 13 unused `company.*` keys.
- Upgrade from US-15: migration 008 copies the months with `generated_at` into `company_legacy_generated(month PK)` before dropping `company_months`. A pró-labore or dividend the sync creates for one of those months starts detached from the personal ledger (no link, synced values set, like a receita the user deleted), so the receitas US-15 generated are not duplicated and "Recriar na PF" still works. A manual faturamento is refused (400 "Informe um valor válido.") when the issue month's faturamentos would total more than `MAX_MONTH_REVENUE_CENTS`; the server's horizon check refuses dates more than `MAX_MONTHS_AHEAD` (24) months ahead of the current UTC month, with one month of slack, and refuses dates more than `MAX_MONTHS_BEHIND` (120) months before the current UTC month, so a first competência or opening date cannot make the sync store thousands of months; the web clamps `?mes` (Competência and Lançamentos) to the horizon.

**Wave 4 decisions.**

- `chartSeries` takes the opening and skips entries dated before it, like `dueInMonth` and `upcomingDues`; the overview response needed no other change.
- Web: the tab lives in `apps/web/src/features/company/overview/` (`UpcomingDuesCard`, `CashFlowCard`, `CashChart`, view model). It reuses `relativeDue` (US-09 due labels), `useSetEntryConfirmed` from Lançamentos with its toast, `fatorRView`, `ArrowButton` month navigation and `lastViewableMonth` for the horizon. `SummaryTiles` gained two optional fields, `subNegative` (red sub-line) and `extraSub` (a second sub-line, for "A cobrir pela próxima nota"); other tiles are unchanged.
- The US-09 chart is tied to acerto and balance data, so `CashChart` is a separate component with the same layout and tokens; pending parts are the same color at 45% opacity, since there is no lighter token for orange or blue. Below 640px every other month label is hidden, always keeping the viewed month.
- "Ver mais {n} previstos" opens `/empresa/lancamentos?mes={mês}&modo=all&status=pending`: "Todos" mode, because overdue dues from earlier months would be hidden in month mode.
- "A pagar no mês" counts only pending outgoing entries other than pró-labore and dividends (the wave 1 rule), so overdue transfers to the personal account do not show in it.
- Phone: below 768px the "Fluxo de caixa do mês" table becomes stacked rows (description and value, then date and "Saldo previsto"); below 640px a due's description wraps and the value sits above "Confirmar".
- The Fator R sub-line reuses the Competência tab's label, so the month carries its year ("Projeção para Janeiro 2027: …").

**Wave 5 decisions.**

- `e2e/empresa.spec.ts` pins the browser clock to 08/04/2028 and uses the competências 2028-03 and 2028-04, away from the other specs' months. The specs share one in-memory database and this one runs first, so it ends by deleting the two pró-labore receitas it caused in the personal ledger and turning the company off (the nav item and the "Todos" counts of later specs would differ otherwise).
- The company switch in Configurações follows the stored value, so the spec waits for it to be checked after the click instead of using `check()`.
- The demo company lives in `apps/api/src/seed-demo-company.ts` (`seedDemoCompany`, tested in `seed-demo-company.test.ts`) and runs through the use cases: settings with the rates and `enabled` in one call, one confirmed invoice issued on the 1st of each month from 2025-11 to 2026-10 (values between 6.980,00 and 8.900,00), "Confirmar pró-labore" for every month before the demo's current month, every derived entry dated before the demo "today" confirmed, then the sync. The demo "today" is `DEMO_TODAY` = 2026-10-26, the capture's date, so the seed does not depend on the day it runs.
- The company is seeded only together with the demo ledger, never into a database whose ledger already has entries, because the sync writes pró-labore and dividend receitas into the personal ledger.
- The site screenshots were retaken with the demo company, without a company screenshot (owner's choice).
- UI check: the three company tabs with the demo seed at 1440px and 375px, light and dark, with no sideways scroll at 375px.
- Follow-up fix (PR #75): at 375px the Competência tab's invoice row put its delete button on a line of its own. On a phone the edit and delete buttons now sit beside the invoice's name, with the amount and status on the line below; from 640px the row is unchanged. `e2e/empresa.spec.ts` checks that both buttons share a line at 375px.

**Model.**

- **Company entry** (`company_entries`): one row of the company cash book. Its kind is one of `faturamento`, `aporte` (money the owner puts in) or `despesa` (manual), or one of `das`, `inss`, `irrf`, `honorarios`, `pro_labore` or `dividendos` (derived). Incoming kinds are `faturamento` and `aporte`, and every other kind is outgoing. Each row has a date (the receipt date or the due date), its competência, an amount above zero, a description, `confirmed` (paid or received) and, for the derived kinds, a stable key (`month` + `kind` + the invoice id for `dividendos`).
- **Faturamento**: has an issue date, which sets the competência, and a receipt date (by default the issue date).
- **Competência** (`company_months`): DAS rate, accounting fee, gross pró-labore, IRRF and `pro_labore_confirmed`. It exists for every month from the first competência on, revenue or not. While the pró-labore is not confirmed, it follows the suggestion. "Confirmar pró-labore" freezes it (the accountant issued the payslip).
- **Planner** (pure domain): turns a competência (its values and its invoices) into planned entries.
  - DAS = round(month revenue × rate), one entry per competência. Each invoice's share of the DAS is allocated by cumulative rounding, so the shares add up to the total.
  - INSS = 11% of the gross pró-labore; IRRF only when above 0; honorários; the net pró-labore payment.
  - Dividends per invoice (cash basis) = max(0, invoice − its DAS share − the fixed costs not yet covered).
    - The fixed costs of competência C (its gross pró-labore and its honorários) are charged to invoices received from C+1 on, in date order.
    - What one invoice does not cover moves on to the next invoice.
    - For December: 7.753,20 − 465,19 − 159,00 (the November honorários) − 1.621,00 (the November pró-labore) = 5.508,01.
  - Fixed costs still uncovered after the last invoice are shown as "a cobrir pela próxima nota". They are flagged only when the projected balance would fall below zero before they are due; an aporte is the way out.
- **Reconciliation** (pure domain): compares the stored entries with the planned ones and returns what to create, update or remove.
  - Confirmed entries are never changed. When the plan differs from one, the entry shows the computed amount next to it.
  - An entry edited by hand is marked `adjusted` and leaves the sync until "Recalcular" is used.
  - A derived entry the user deletes is marked `dismissed` and is not created again until "Recalcular".
  - Deleting an invoice removes its pending dividend; a confirmed one stays, marked as orphaned.
- **Personal receitas**: each `pro_labore` and `dividendos` entry is linked to one pending personal receita in the selected category, with the same date and amount. The sync updates the receita only while it is pending and still equal to the values the sync last wrote, so an edit made in Lançamentos is kept. Deleting the receita in Lançamentos sets the link to null (FK `ON DELETE SET NULL`), and the entry offers "Recriar na PF". Confirming the company entry also confirms the receita; confirming the receita does not touch the company entry.
- **Fator R**:
  - "Fator R do mês" follows the law: the gross pró-labore and the revenue of M−12..M−1. During the start of activity it uses the average of the months the company has existed, as the accountant does.
  - The suggestion keeps the Fator R of M+1 at 28% or more, which is what the current formula does. The initial months still use the minimum wage, which matches the accountant ("from the third month the pró-labore rises").
- **Balance**:
  - Current balance = the opening balance + the confirmed entries.
  - Projected balance = the current balance + the pending entries, by date.
  - Free to transfer = the current balance − the pending costs already charged to invoices received (their DAS shares and the fixed costs they covered). Fixed costs no invoice has covered yet are shown apart, as "a cobrir pela próxima nota". Subtracting every pending outgoing entry would show the one-month float as a deficit every month, which is wrong on a cash basis.
  - The pró-labore payment day should fall after the usual receipt day. Otherwise the projected balance dips below zero between the payment and the invoice, and the flag shows it.
  - A projected balance below zero is flagged.
- **When the sync runs**: after every company write (an entry, the competência values, the settings), on the changed month and every later month that still has pending entries not adjusted by hand. That includes months whose pró-labore is confirmed, since on a cash basis a later invoice's dividends depend on the fixed costs carried over from earlier months. `POST /api/company/sync { today }` runs when the area opens and creates the competências from the first one up to today's month or the last invoice's month, whichever is later. It is idempotent, and the client supplies "today", as everywhere else.

**Screens.** _Superseded by US-16, which has the final screens and copy._ The planning notes follow.

- **Visão geral** (`/empresa`), built on US-09:
  - month navigation
  - tiles "Saldo da conta PJ", "A pagar no mês", "Livre para transferir" and "Fator R"
  - "Próximos vencimentos", with the relative labels from US-09 ("Atrasado", "Hoje", "Em N dias") and "Confirmar"
  - the month's cash timeline: date, entry, amount, projected balance
  - a 12-month chart: revenue, against taxes and costs, against what went to the personal account
- **Lançamentos** (`/empresa/lancamentos`), built on US-03/US-04:
  - month list and "Todos"
  - filters by kind and by previsto / confirmado, search, sort, pagination
  - add a faturamento, despesa or aporte
  - edit, confirm and delete under the sync rules above
- **Competência** (`/empresa/competencia`):
  - the month's invoices
  - the pró-labore with its suggestion and "Confirmar pró-labore"
  - DAS rate, honorários and IRRF
  - the result (the US-15 result card)
  - the Fator R of the month and its projection for the next month
  - the derived entries with their status and "Recalcular"
- **Configurações › Empresa**:
  - the current fields, plus the opening balance and its date, the pró-labore payment day, the honorários due day and the days to dividends (default 2)
  - the company expense categories (seeded with "Tarifas bancárias", "Software", "Certificado digital" and "Outros")

**Removed.** `POST /api/company/months/:month/generate`, `generated_at`, the per-month confirmed flags (the entries carry them now), the receipt date of the competência, and the keys of the copy they used.

**Data (migration `008_company_ledger`).**

- `company_settings` gains `opening_balance_cents`, `opening_balance_date`, `pro_labore_day`, `accounting_day` and `dividends_delay_days`.
- `company_months` is recreated as `(month PK, das_rate_bps, accounting_cents, pro_labore_cents, pro_labore_confirmed, irrf_cents)`.
- `company_revenues` is dropped.
- `company_legacy_generated(month PK)` is created from the `company_months` rows with `generated_at` not null before they are dropped.
- `company_entries(id TEXT, kind, month, date, issue_date NULL, value_cents > 0, description, category_id NULL, confirmed, derived, revenue_id NULL, adjusted, dismissed, complement, personal_transaction_id NULL REFERENCES transactions ON DELETE SET NULL, personal_synced_cents NULL, personal_synced_date NULL, personal_confirmed_by_sync DEFAULT 0, created_at)`, with two partial unique indexes: `(month, kind, complement) WHERE derived = 1 AND kind <> 'dividendos'` and `(revenue_id) WHERE derived = 1 AND kind = 'dividendos'` (a dividend follows its invoice's competência; `complement` flags a complementary DAS; SQLite treats NULLs in a plain `UNIQUE` as distinct). Ids are TEXT UUIDs. An orphaned confirmed dividend keeps its `revenue_id`, with no FK to the invoice, so its key stays unique. Plain indexes on `month`, `date` and `kind`.
- `company_categories(id, name, color)`.

**API (sketch).** _Superseded by US-16, which has the final contract._

- `GET/PUT /api/company/settings` (extended)
- `POST /api/company/sync`
- `GET /api/company/overview?month=&today=`
- `GET /api/company/entries` (month or all, filters, sort, page), `POST`, `PUT`, `DELETE /api/company/entries/:id`, `PATCH /api/company/entries/:id/confirmed`
- `GET/PUT /api/company/months/:month`, `POST /api/company/months/:month/confirm-pro-labore`, `POST /api/company/months/:month/recalculate`
- `GET/POST/PATCH/DELETE /api/company/categories`, plus `POST /api/company/entries/:id/personal` ("Recriar na PF")

**Execution plan.** The waves are as in Phase 10, each wave is its own PR, and the owner approves before the next wave.

| ID | Task | Area | Depends on | Wave |
|---|---|---|---|---|
| S1 ✅ | US-16 spec with the exact pt-BR and en copy, API contract and schema; US-15 marked superseded | `docs/` | — | 1 |
| D1 ✅ | (done) Domain, test first: due dates (business-day rules), planner with per-invoice dividends and DAS allocation, legal Fator R with the start-of-activity rule, reconciliation, balance projection and free to transfer | `packages/domain/src/company/` | S1 | 2 |
| D2 ✅ | (done) i18n keys for US-16 (pt-BR and en); old US-15 keys removed | `packages/domain/src/i18n/` | S1 | 2 |
| A1 ✅ | (done) Migration `008_company_ledger`, repositories, the sync use case (one transaction per write), entry/month/category use cases, routes, integration tests | `apps/api/` | D1, D2 | 3 |
| W1 ✅ | (done) Tabs and routes, Competência tab, Configurações › Empresa | `apps/web/src/features/company/` | D1, D2 | 3 |
| W2 ✅ | (done) Lançamentos tab (reusing the list, filter and pagination pieces) | `apps/web/src/features/company/entries/` | D1, D2 | 3 |
| W3 ✅ | (done) Visão geral tab: tiles, upcoming dues, cash timeline, 12-month chart | `apps/web/src/features/company/overview/` | A1, W1 | 4 |
| E1 ✅ | (done) E2E: enable → invoice → derived entries with due dates → confirm the pró-labore → receitas in Lançamentos → delete the invoice → the pending ones go away | `e2e/` | A1, W1–W3 | 5 |
| V1 ✅ | (done) `test`, `lint`, `typecheck`, `build`; `code-review` at medium; UI at 1440px and 375px, light and dark; demo seed for the company; site screenshots if a captured screen changed | — | all | 5 |
| T1 ✅ | (done) Update this file and the user stories | `docs/` | V1 | 5 |

**After the deploy (owner).** The migration drops the November and December company data, but the receitas US-15 already generated stay in the personal ledger, and their months are not sent to it again: the new pró-labore and dividend entries of those months start without a link, with "Recriar na PF" available. Re-enter the invoices, then confirm what was already paid: the November pró-labore and its INSS, and the December dividends.

**Open points for S1.** _Superseded by US-16's "Open points"; the DAS weekend rule stays open._

- Check the DAS weekend rule (previous or next business day).
- Dividends are free of IR in the Simples only up to the presumed profit, unless the accountant keeps full bookkeeping. The app does not check this, and its copy must not say that dividends are tax-free.
- Holidays stay ignored, as in US-15. The INSS ceiling stays ignored. The Fator R target stays a constant. Turning the company off keeps the data and stops the sync.

### Phase 10 — Empresa (US-15) (done, PRs #59, #61, #62, #64, #65)

- [x] Domain (`packages/domain/src/company/`): revenue, DAS, INSS (11%), net pró-labore, dividends and shortfall (half-up cents); first business day; suggested pró-labore; Fator R (M−11..M, target 28%).
- [x] Migration `007_company`: `company_settings(id = 1, enabled, first_month, minimum_wage_cents, initial_months, das_rate_bps, accounting_cents, pro_labore_category_id, dividends_category_id)`, `company_months(month PK, das_rate_bps, accounting_cents, pro_labore_cents, irrf_cents, receipt_date, das_confirmed, inss_confirmed, irrf_confirmed, accounting_confirmed, generated_at)`, `company_revenues(id, month, value_cents > 0, description, created_at)`.
- [x] API: `GET/PUT /api/company/settings`; `GET/PUT/PATCH /api/company/months/:month`; `POST /api/company/months/:month/revenues`; `PUT/DELETE /api/company/revenues/:id`; `POST /api/company/months/:month/generate` (201, 409 when generated, 400 before the first competência; every company endpoint except settings is 404 while disabled).
- [x] Configurações: the "Empresa" section (switch, first competência, salário mínimo, initial months, DAS rate, accounting fee, two categories), creating the default categories on first enable.
- [x] `/empresa` page: competência selector, revenue entries, month values, results, Fator R, costs with "confirmado" toggles, "Gerar lançamentos"; nav item hidden while disabled.
- [x] i18n keys in pt-BR and en.
- [x] Unit, integration, component and e2e tests (enable → record a competência → generate → entries in Lançamentos). (unit, integration and component done in waves 2–3; e2e done in wave 4)
- [x] Update this file: schema, endpoints, routes, domain modules, test counts and the decisions taken.

**Execution plan (orchestrated).** The main session only plans, routes and verifies; subagents do the work, Haiku for mechanical tasks and Sonnet for anything that needs judgment (Opus only if a Sonnet task gets stuck). Parallel writers each get their own git worktree, reset to the integration branch's current commit, and each wave is merged before the next starts. Each wave ends in its own PR, reviewed and merged as in the Git workflow of `CLAUDE.md`, and the owner approves before the next wave starts.

| ID | Task | Area | Depends on | Model | Wave |
|---|---|---|---|---|---|
| T2 | Domain, test first: computations, suggested pró-labore, Fator R, first business day, validation | `packages/domain/src/company/` | — | sonnet | 2 |
| T3 | i18n keys for US-15 in pt-BR and en | `packages/domain/src/i18n/` | — | haiku | 2 |
| T4 | Migration `007_company`, repositories, use cases, zod routes, integration tests | `apps/api/` | T2, T3 | sonnet | 3 |
| T5 | Configurações "Empresa" section, `/empresa` page, nav item, component tests | `apps/web/` | T2, T3 (API contract from US-15) | sonnet | 3 |
| T6 | E2E: enable → add revenue → generate → the two receitas in Lançamentos | `e2e/` | T4, T5 | sonnet | 4 |
| V1 | `test`, `lint`, `typecheck`, `build` | — | all | haiku | 5 |
| V2 | `code-review` at medium against US-15; UI at 1440px and 375px | — | V1 | sonnet | 5 |
| T7 | Update this file: endpoints, schema, routes, test counts, story status | `docs/` | V2 | haiku | 5 |

Waves 1 (the spec, PR #59), 2 (domain and i18n, PR #61), 3 (API and web, PR #62), 4 (the e2e, PR #64) and 5 (final validation and the status pass, PR #65) are done, so Phase 10 is complete. Each wave's PR also updates this file, as the Definition of done requires: it ticks its own checklist items above and records its decisions. T7 is the final pass for endpoints, schema, routes, test counts and the story status.

**Wave 2 decisions.**

- Domain module in `packages/domain/src/company/`: `company.ts` (types, limits), `month-computation.ts`, `month-dates.ts`, `fator-r.ts`, `company-input.ts`, `company-defaults.ts`. `monthIndex` is now exported from `dates.ts`.
- Rounding is half-up in integer math: DAS = round(revenue × bps / 10 000), INSS = round(gross × 11 / 100). Net pró-labore is not clamped; the IRRF validation keeps it ≥ 0.
- Fator R sums only the months passed in, over M−11..M; missing months count as 0; exactly 28% counts as met; zero revenue gives no ratio and is not met.
- Suggested pró-labore: the minimum wage during the initial months (0 ≤ months since the first competência < N), else max(minimum wage, ceil((28 × revenue(M−11..M) − 100 × pró-labore(M−11..M−1)) / 100)). It returns a reason (`initialMonths`, `fatorR`, `minimumWage`) for the UI hint.
- First business day ignores holidays; the default receipt date is the first business day of the month after the competência.
- A zero-revenue month (the owner's 2026-11) has no DAS, a shortfall of fee + gross pró-labore, and sends the net pró-labore to the personal account.
- `generatedAt` is epoch ms or null; a revenue carries no `createdAt` in the domain type.
- Amounts are bounded by `MAX_ENTRY_CENTS`; the API must bound a month's revenue total (wave 3) to keep revenue × bps a safe integer.
- Validation order: generate checks disabled → first month unset → before the first → already generated → categories → nothing to generate (net pró-labore ≤ 0 and dividends ≤ 0); the API maps each to 404/400/409. A bad receipt date reuses `form.date`; bad amounts and initial months use `company.invalidValue`.
- `unsavedMonthDefaults` and `monthTotalsOf` give wave 3 the GET defaults and the Fator R history.
- i18n: 59 `company.*` keys in `packages/domain/src/i18n/messages/{pt-BR,en}/company.ts`; `form.value` and `category.inUse` are reused. Not keyed, because US-15 quotes no copy: the revenue edit and delete control labels, the revenue value field label and the save button for month values (T5 decides, adding keys in both languages); the competência arrows reuse the Lançamentos labels.

**Wave 3 decisions.**

- The contract lives in `packages/domain/src/company/company-request.ts`: structural zod schemas, with no messages. The range rules and their messages stay in `company-input.ts`, which the API calls after parsing. The response types are there too; `CompanyMonthResponse` is `{ saved, values, revenues, result, suggestion, fatorR, initialPeriod }`, with `generatedAt` and the confirmed flags inside `values`.
- One `CompanyRepository` port with a SQLite adapter. The month record and its first revenue are written in one transaction, and so are the generated entries with `generated_at`.
- The first write to a competência (saving values, the first revenue, or generating) freezes its record from the settings and the suggestion at that moment, as US-15 says. The hint under the field keeps showing the live suggestion.
- Every write before the first competência is 400 "A competência é anterior à primeira competência."; `GET` before it returns the defaults. An unknown revenue id is the generic 404.
- A month's revenue total is capped at `floor(MAX_SAFE_INTEGER / MAX_DAS_RATE_BPS)` cents (400 "Informe um valor válido."), so revenue × rate stays a safe integer.
- `validateGenerate` returns a message key (`GenerateProblem`), not text; the API maps `company.disabled` to 404, `company.alreadyGenerated` to 409, the rest to 400.
- On the first enable a null category is filled with the receita named "Pró-labore" or "Dividendos" (case-insensitive), created if missing; a later disable/enable does not recreate them. Deleting a category the company selected is 409 with the in-use message. A selected category that is missing or not a receita is 400 even while disabled.
- Generated receitas: unconfirmed, not split, not recurring, dated on the receipt date, a zero net pró-labore or zero dividends skipped, descriptions in the instance language.
- A generated competência stays editable: values, flags and revenues can still change, but the generated receitas are not touched and generating again is 409. US-15 has no copy for a lock and leaves reopening or regenerating out of scope.
- Web: Configurações autosaves the Empresa section (500 ms debounce, like Divisão de contas); `/empresa` opens on the current month and redirects to Visão geral while the company is off; the nav item (top and phone bar) is hidden while off; results change after "Salvar", since they come from stored values; cost toggles reuse the Lançamentos previsto / confirmado chip; the DAS rate is typed as a percentage in the currency's decimal format; revenue delete has no confirmation; the "Salário mínimo" label is the hint when the floor wins over the Fator R; no new i18n keys were needed (existing edit, delete, save, value and month-navigation keys are reused; the unused `company.confirmed` key was removed).

**Wave 4 decisions.**

- `e2e/empresa.spec.ts` is the one new spec. It uses the first competência 2028-02, far from the months other specs use, so no fixed clock is needed: the page opens on the first competência while today is before it, and the receitas are read in Lançamentos at `?mes=2028-03`.
- Values: salário mínimo 1.500,00, DAS 6,00%, honorários 300,00, one revenue of 10.000,00. DAS is 600,00, INSS 165,00, so the net pró-labore is R$ 1.335,00 and the dividends are R$ 7.600,00.
- The settings autosave is awaited through its `PUT /api/company/settings` response, not a fixed sleep; the switch is clicked, not checked.
- The e2e instance is shared by every spec, and the suite runs alphabetically. The company enabled (nav item "Empresa") and the two receitas broke the idioma-moeda, lançamentos and resumo specs, so an `afterEach` deletes the receitas (found by description in `GET /api/transactions?month=2028-03`) and switches the company off (`PUT /api/company/settings`) through the page's request context, so it runs even when the test fails and is a no-op when nothing was created. The "Pró-labore" and "Dividendos" categories it created stay.

**Wave 5 decisions.**

- V1 is all green: domain 576 tests, API 391, web 521, site 28, e2e 22; `typecheck`, `build` and `build:site` pass.
- V2 (`code-review` at medium, and the UI at 1440px and 375px in light and dark, with no horizontal scroll) found no bugs or spec mismatches. Two fixes came out of it: the revenue value error clears when the value changes, and the suggested pró-labore amount in the hint no longer wraps.
- Kept as is, on purpose: the "Ativar área da empresa" control stays a native checkbox with `role="switch"`, because the design system has no switch component and it is the app's only on/off control. Money inputs prefill without a thousands separator, like every other money field.
- Web tests need Node 24 or lower locally: under Node 26, happy-dom has no `localStorage`. CI is unaffected.

**How the waves ran.**

- Wave 2 ran T3 before T2, because the domain's messages need T3's keys. Wave 3 first added the shared contract (`company-request.ts`) on the integration branch, then ran T4 and T5 in worktrees reset to it, so their branches merged cleanly. Waves 4 and 5 each had a single writer.

### Phase 9 — Weekly recurring entries (US-14) (done, PR #55)

- [x] Domain: a `Recurrence` type (`monthly`, or `weekly` with weekdays `0`–`6`); the source is the series' latest occurrence on or before the month's last day, and its frequency picks the rule; weekly candidates are the weekday dates of the month after the source; monthly candidates unchanged; form validation "Escolha ao menos um dia da semana."
- [x] Migration: `recurrence_frequency` (default `'monthly'`) and `recurrence_weekdays` (null unless weekly) on `transactions`.
- [x] API: `recurrence` on create, replace and read; candidates per date; `POST /api/recurring/generate` matches weekly items per `(seriesId, date)` and monthly items per series, with the 409 for both; zod rules for `recurrence`.
- [x] Form: the "Frequência" segment and weekday chips; the weekly description.
- [x] Gerar recorrentes: one row per weekly series with "{n} ocorrências" and "Ver datas"; counts and totals by occurrence; the weekly banner sub-line; stacked at 375px.
- [x] i18n keys in pt-BR and en.
- [x] Unit, integration, component and e2e tests (create a weekly entry → next month's banner → review the dates → generate).
- [x] Update this file: schema, endpoints, domain modules, test counts and the decisions taken.

### Phase 8 — Dark mode (US-13) (done, PRs #50, #51)

- [x] Ink split into text, strong surface and primary tokens; raw colors replaced by tokens, with a test that keeps them out.
- [x] Dark token values, with a contrast test over both themes.
- [x] Per-device theme: `theme-init.js`, `ThemeProvider`, the "Aparência" section, copy in both languages.
- [x] Component and e2e tests.
- [x] Project site follows the system (PR #50).
- [x] The site's dark screenshots (PR #52).

Every item below gets its own branch and PR, following the Git workflow in `CLAUDE.md`.

### Phase 1.5 — Hardening (done)

- [x] **CI** (PR #6): `.github/workflows/ci.yml` runs on every PR and on pushes to `main`, pinned to Bun 1.3.4. Job "Lint, typecheck, test, build" runs `bun install --frozen-lockfile`, `lint`, `typecheck`, `test` and `build`; job "E2E (Playwright, Chromium)" runs `test:e2e` with cached browsers and uploads `test-results/` on failure.
  - [x] Both jobs are required status checks on `main`, for admins too (2026-11-03). GitHub only offers this on a private repository with a paid plan, so the repository was made public.
- [x] **Verify the Docker image** (2026-10-29, Docker 28.4, image 283 MB): `docker compose up --build` with `ADMIN_PASSWORD` set creates the admin on first boot only; the healthcheck reports healthy; the SPA and `/api` are served from one port; login works and sets the session cookie; an entry and its session survive both `restart` and `down`/`up` (`/data` volume); `cli reset-password` (with `NEW_PASSWORD`) changes the password and signs out existing sessions; `cli create-user` works.
- [x] **Clean up expired sessions** (PR #7): `PurgeExpiredSessions` deletes rows past `expires_at` on boot and every hour.
- [x] **Rate limit by IP** (PR #9): `POST /api/auth/login` also locks a client IP for 15 min after 20 failures within 15 min, across any e-mails (`IP_THROTTLE_POLICY` in `LoginThrottle.ts`).
- [x] **Session expiry in the UI** (PR #8): `createQueryClient` (`shared/api/query-client.ts`) clears the user query on any 401 from a query or mutation (except login and logout), so `RequireAuth` redirects to `/entrar` and back after sign-in; 401s are not retried and show no error toast.
- [x] **Bundle size** (PR #10): routes load lazily (React Router `lazy`), and react, react-dom and the router share one long-cached `framework` chunk. Initial JS on `/entrar` went from 670 kB minified / 210 kB gzip to 508 kB / 158 kB. `/lancamentos` stays at 662 kB / 211 kB, now in route chunks that new screens will not grow. lucide-react was already tree-shaken (~8.5 kB), so per-file icon imports would not help. Follow-ups: the domain barrel puts zod (~53 kB) on `/entrar`, and react-router only ships its `development` build through its exports map.

Follow-ups found during Phase 1.5:

- [x] **`TRUST_PROXY` setting**: Express `trust proxy` comes from the `TRUST_PROXY` env var (default `loopback`), parsed and validated in `config.ts` and passed to `createApp`. Behind a reverse proxy in another container (the usual HTTPS setup), set it to `1` or `uniquelocal` so the per-IP login limit sees real client IPs instead of locking everyone out together.
- [x] **Smaller login bundle**: initial JS on `/entrar` went from 508 kB / 158 kB gzip to 450 kB / 144 kB. `packages/domain` is `"sideEffects": false` and `loginRequestSchema` lives in `auth/login-request.ts`, so the login page no longer pulls zod in; keep module-level zod schemas out of modules the login page imports. Production builds alias `react-router` to its `dist/production` entry (`vite.config.ts`), since its exports map only offers the development build.

### Phase 2 — Configurações (US-11) (done, PR #13)

- [x] API:
  - `POST/PATCH/DELETE /api/categories`; a category in use cannot be deleted; names must be unique per type, case-insensitive
  - `PUT /api/settings` with `partnerName` and `partnerShare` (0–100, step 5)
- [x] Domain: category validation messages ("Dê um nome para a categoria.", "Já existe uma categoria com esse nome nesse tipo."), usage counts, the swatch palette.
- [x] Web `/configuracoes`:
  - categories card with create, inline edit and delete
  - Divisão de contas with the live preview text
- [x] Restore the nav item, the user-menu item and "Gerenciar categorias".
- [x] Invalidate the `categories` and `settings` queries after edits; the Lançamentos tiles and form must reflect the new share.

### Phase 3 — Acerto and recorrentes (US-06, US-07) (done, PRs #14, #15)

- [x] **US-06 Gerar acerto** (PR #14):
  - dialog with the print summary, "Incluir contas previstas", share text, "Copiar texto", "Enviar no WhatsApp" and "Registrar acerto"
  - `buildShareText` and `settlementEntry` in the domain, on top of `computeSettlement`
  - the acerto is registered through `POST /api/transactions`
- [x] **US-07 Gerar recorrentes** (PR #15):
  - domain `recurringCandidates(transactions, month)`
  - `GET /api/recurring/candidates?month=` and `POST /api/recurring/generate` (validated, transactional, keeps `seriesId`)
  - review dialog
  - the banner with a per-month "Agora não", stored in `localStorage`
- [x] Restore the "Gerar acerto" (PR #14) and "Gerar recorrentes" (PR #15) buttons and the banner on Lançamentos.

### Phase 4 — Resumo mensal (US-08) (done, PR #17)

- [x] Domain: `monthSummary(month, mode)` and `summaryStatus`, plus the year aggregates.
- [x] API `GET /api/summary?year=&mode=real|proj`.
- [x] Web `/resumo`:
  - year navigation and mode toggle
  - KPI tiles
  - diverging "Balanço por mês" chart
  - table with Acumulado bars, Situação and links to each month

### Phase 5 — Visão geral (US-09) (done, PRs #19, #44)

- [x] Domain: KPIs and deltas against the 12-month average, the 12-month series, the category donut with the "Outras" bucket, open items with relative due labels.
- [x] API `GET /api/dashboard?month=&mode=`.
- [x] Web `/visao-geral`:
  - KPI tiles
  - bars chart with tooltip
  - donut and legend
  - "Em aberto no mês" with "Confirmar"
  - acerto card
- [x] Make Visão geral the landing page after login and the `/` redirect.
- [x] Chart balance strip, the acerto stacked on the income bar and the viewed month tinted (PR #44), a departure from the prototype by approval.

### Phase 6 — Patrimônio and Fechamento (US-10) (done, PRs #20, #21, #22)

- [x] Migration `003_wealth`: `assets` and `snapshots` tables.
- [x] Domain: asset value and cost, KPIs, allocation by class and institution.
- [x] Domain: closing availability (from the 25th), closing math.
- [x] API: asset CRUD, `GET /api/wealth`.
- [x] API: `POST /api/wealth/closings`.
- [x] Web `/patrimonio`: header with "Modo tranquilo", KPI tiles, evolution chart, allocation bar, assets table, asset sheet.
- [x] Web `/patrimonio`: banners, closing dialog.
- [x] Automatic quotes for `pricing: 'auto'` assets through brapi, with an optional `BRAPI_TOKEN` (decided 2026-11-03). A free token covers the `etf` and `fii` classes; crypto and currency need a paid plan, so those keep a typed price.

Follow-ups found during Phase 6:

- [x] Verify the Docker image with a real `BRAPI_TOKEN` (2026-11-03, Docker 28.4): an ETF is quoted from `oven/bun:1.3-slim` with the token, and keeps its typed price without it.
- [x] Crypto and currency quotes: decided against (2026-11-03). They stay manual, and quotes come only from brapi's free plan.
- [x] The closing's copy said automatic quotes were current even when they were not. It now follows each quote's status (PR #26).
- [x] `parseMoney` read `1.234` (a dot with no comma) as R$ 3,34 instead of R$ 1.234,00. This predated Phase 6 and affected every money field (PR #23).

### Phase 7 — Language and currency (US-12) (done, PRs #38, #39, #40, #41)

- [x] Migration `005_language_and_currency`, `PUT /api/settings` with optional fields, public `GET /api/preferences`.
- [x] Domain: message catalogs, translator, `moneyFormat`, localized dates and domain copy.
- [x] API: errors and the dashboard in the instance language.
- [x] Web: preferences provider, "Idioma e moeda" section, every screen translated and formatted by the currency.
- [x] E2E and the project site (screenshots retaken in English with dollars).
