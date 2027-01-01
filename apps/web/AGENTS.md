# apps/web: agent rules

The whole frontend, one SPA: the main site + `/manage` staff admin + Apuntes at `/`, the "Combinador de Horarios"
at `/scheduler`, Carrera at `/carrera`, the student newsletter at `/newsletter`. React 18 + Vite + TypeScript. UI follows
`docs/EDITORIAL_UI_SYSTEM.md` (binding; read it before UI work). Build UI from the shared kit in
`src/components/ui` (buttons, fields, tabs, toggles, badges, alerts, toasts, skeletons, empty/error states;
`Modal`/`ConfirmDialog`) instead of hand-rolling markup, and keep one navigation bar per page (§6 "Navigation
depth").

## Commands (repo root)

```
bun install
bun run dev                                  # Vite dev server, :5173
bun run build | lint                         # build = tsc (app + workers) + vite build; lint --max-warnings 0
```

ESLint and tsc keep their caches in `apps/web/node_modules/.cache` and `.tmp`, so a rerun only checks what changed; delete
them to force a full run. CI always starts cold. There is no JS test runner: lint + build is the whole CI gate. Copy `apps/web/.env.example` → `.env.local` and point
it at a local API. `VITE_API_URL` **includes** `/api/v1`. Production build env is in `.github/spa-apps.json`.

## Layout

One router (a data router, so pages can use `useBlocker`), one shell (`Navbar`, `Footer`, `AuthMenu`).

- `src/` root: the shared core and the main site. `api/client.ts` (`apiRequest`/`apiGet`/`apiSend`,
  `ApiError(message, status, code, data)` from the API's `{error, message}` body, the code is in `error`; network
  failures throw `NETWORK_ERROR`), `store/authStore.ts` + `prefsStore.ts` (hand-rolled module-level stores),
  `context/ThemeContext`, `components/`, `pages/sections/` (public home tabs), `pages/manage/` (STAFF-only admin),
  `pages/apuntes/`. Guards: `AuthGuard`, `StaffGuard`, `CapabilityGuard` (`apps/api/docs/CAPABILITIES.md`).
- `src/scheduler/`: the scheduler section, lazily mounted at `/scheduler/*` (`SchedulerApp.tsx`).
- `src/career/`: Carrera, lazily mounted at `/carrera/*` (`CareerApp.tsx`); `/apuntes/correlativas` redirects there.
- `src/newsletter/`: the newsletter section, lazily mounted at `/newsletter/*` (`NewsletterApp.tsx`); its admin
  dashboard (`/newsletter/admin/*`) keeps its own full-screen chrome instead of the app shell.

## Section rules

- Route paths inside a section are relative to its mount point, but `Link`/`navigate()` take absolute paths: build
  them with `schedulerPath('/saved')` / `newsletterPath('/events')` (`<section>/paths.ts`).
- Shared modules come from `@/` (= `src/`). Don't add a per-section API client, auth store or theme handling;
  feature API modules sit next to their section (`src/scheduler/api/*.ts`) on top of `@/api/client`.
- The newsletter's dark-mode remaps of plain `bg-white`/`border-border` are scoped to `.newsletter-scope`; elsewhere
  use `dark:` variants with the `night-*` tokens.
- Lint: the React Compiler rules of `eslint-plugin-react-hooks` 7 are enforced in `src/scheduler/` and `src/career/`
  only so far (`eslint.config.js`). New sections should opt in.

## Before you finish a UI change

Lint and build don't see these, and they are what reviews keep finding. Go through every button you added or changed:

1. **Focus**: after the click, is that button still on the page and enabled? If its row or card goes away, or it is
   `disabled`/`loading` during a request, focus falls to `<body>`. Move it: same control of the next item, else the
   previous, else the heading or `#main-content`. This includes removing the last item, and the failure path
   (`docs/EDITORIAL_UI_SYSTEM.md` §10 "Focus after an action").
2. **Undo**: do the action twice, then press the *first* toast's "Deshacer". It must not overwrite the second change:
   dismiss the older toast and check that the current value still matches the one the action left (§10 "Undo").
3. **Failure**: every block that fetches, secondary ones too, shows `ErrorState` with `onRetry`; `console.error` alone
   hides it (§8).

## i18n

`i18next`/`react-i18next`. Every user-facing string goes through `t()`; Spanish is the primary locale and every
`es`/`en` pair keeps the same keys (the `i18n-key` skill; `scripts/checks/locales.mjs` checks it).

| Namespace | Files |
|---|---|
| `translation` (default; shared components) | `src/locales/{es,en}.json` |
| Apuntes | `src/locales/apuntes.{es,en}.json` (loaded by `src/i18nApuntes.ts`) |
| `scheduler` | `src/scheduler/locales/{es,en}.json` |
| `career` | `src/career/locales/{es,en}.json` |
| `newsletter` | `src/newsletter/locales/{es,en}.json` |

Section namespaces are added lazily and made the default for the subtree with `I18nextProvider defaultNS`; shared
components render outside that provider and use `translation`. Dates format with `es-AR` / `en-US`.

## Auth and prefs

HttpOnly session cookie (the API-issued JWT). Login = redirect to
`${API}/auth/google?redirect_uri=<VITE_GOOGLE_REDIRECT_URI>` (`/auth/callback`; the old callbacks
`/scheduler/auth/callback` and `/newsletter/admin/callback` are still routed); the page to come back to travels in
sessionStorage (`startGoogleSignIn(returnTo)`). Session = `GET /auth/me`; logout = `POST /auth/logout`. Never
read/write tokens in JS; every fetch uses `credentials: 'include'`. Theme/language sync to the user profile and are
cached in `localStorage` (`prefs.theme`, `prefs.lang`).

## Section notes

- **scheduler**: generation is the pure `generateSchedules(subjects, options, blockedTimes)` in
  `packages/scheduler-core`, re-exported by `services/scheduler.ts` and also run by `apps/mcp` (capped at
  `MAX_GENERATED_SCHEDULES`, run in a Web Worker, `workers/` + `tsconfig.worker.json`): keep it free of fetches,
  stores and DOM, and change it in the package, never in a copy. `utils/ics.ts` builds calendar exports in `America/Argentina/Buenos_Aires`;
  `api/schedules.ts`/`share.ts` back saved schedules and share sessions, `api/corrections.ts` schedule corrections.
  English has ordinal plural keys (`_ordinal_one`, ...) that Spanish does not need.
- **career** (Carrera, `apps/api/docs/SUBJECT-PROGRESS.md`): the rules (available/blocked, credits, elective groups,
  end of term) are the pure `computeCareerView` in `packages/career-core`; change them there, never in a copy. The
  section only adds the pixel layout of the map (`utils/layout.ts`), the API calls and the UI. Progress saves go one
  after the other (`hooks/useProgress.ts`), building each payload against the latest confirmed list right before
  sending; a failed save is dropped so the page returns to what the API holds.
- **newsletter**: API shapes are in `newsletter/types.ts`. The contributor/suggestion flow is a `localStorage` mock
  hidden behind `CONTRIBUTIONS_ENABLED = false` (`config/features.ts`; `apps/api/docs/SPA-MIGRATION.md` is the plan to
  move it onto the API). Dates are `YYYY-MM-DD` strings: parse them with `utils/dates.ts`, never `new Date(str)`
  (UTC → off by one day in Argentina).
