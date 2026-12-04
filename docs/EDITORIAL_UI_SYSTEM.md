# Editorial UI System
### The CEITBA web design system: ITBA blue, bento tiles, content first

This document describes every UI decision in `apps/web` and the *why* behind
each one. It is binding (`AGENTS.md`): read it before UI work, build from the
shared kit in `src/components/ui`, and update it in the same PR when the system
changes.

The look comes from the "V4 Bento" redesign: one ITBA-blue palette, a modern
sans for everything, a monospace voice for labels, and the home page as a
grid of tiles of different sizes.

---

## 1. Aesthetic philosophy

### The target feeling

> "The student union's own tool belt: clear, quick, unmistakably ITBA."

Content and tools are the hero. A student opens the site to do something
(plan a schedule, find apuntes, read the news), so every page leads with that
and the brand stays in the frame: the blue, the wordmark, the mono labels.

### Three rules to keep on the wall

1. **One color, used with intent.** The site is monochrome ITBA blue
   (`#00558A`). Other hues appear only where they carry meaning: a news
   category, a subject in the calendar, a department, a status badge.

2. **Type does the hierarchy.** Big, tight, heavy DM Sans titles; calm body
   text; small mono uppercase labels for context. Solve with type before
   reaching for boxes, icons or color.

3. **No empty space for its own sake.** A tile or card fills its height with
   real content (subjects with their ITBA codes, events, notes), not with
   generic decoration or blank bands. Breathing room is padding and gaps, not
   holes.

---

## 2. Color system

### Palette

| Token | Hex | Usage |
|---|---|---|
| `primary` | `#00558A` | ITBA blue. Primary buttons, links on hover, eyebrows, block titles, focus ring, selected states |
| `primary-50` | `#E8F1F8` | Hover backgrounds, soft tags, selected chips |
| `primary-300` | `#7DB8E3` | The readable blue **on dark** (eyebrows, links and titles in dark mode) |
| `primary-800` | `#0E2A44` | Deep navy: the navbar, the footer, dark tiles, the profile identity card |
| `accent` | `#3E97D1` | A lighter sky blue for soft calls to action (`Button variant="accent"`), never a second hue |
| `surface` | `#F3F5F8` | Page background, a cool off-white tinted toward the blue |
| `ink-primary` | `#14202E` | Body text and headlines |
| `ink-secondary` | `#4A5868` | Metadata, captions, form labels, secondary text |
| `border` | `#D3DCE6` | Dividers, card borders, input borders |

Dark mode uses the `night-*` palette through `dark:` variants (`darkMode:
'class'`): `night-bg #0A1522` page, `night-raised #0E1B2A` alternate
background, `night-surface #12202F` cards/inputs/menus, `night-border
#24364A`, `night-muted #9DAEC0` secondary text, `night-text #E8EEF5`,
`night-navy #0E2A44`. In dark mode, blue text switches to `primary-300`.

### Color usage rules

```
Primary uses:
  - Primary button (one per view): bg-primary text-white
  - Eyebrows and block titles: text-primary dark:text-primary-300
  - Links: ink by default, text-primary on hover
  - Selected chip / toggle: primary border + primary-50 tint (not a filled primary)
  - Focus rings: outline #00558A (global *:focus-visible)

Navy (primary-800) uses:
  - Navbar and footer background, white text
  - Dark tiles (the home's Join tile) and the profile identity card

Ink uses:
  - Readable text: text-ink-primary / dark:text-night-text
  - Dates, authors, meta, form labels: text-ink-secondary / dark:text-night-muted
  - DO NOT use gray-500 or gray-600 directly; always ink or night tokens

Never:
  - A second brand hue (amber, purple) in chrome: buttons, nav, headings
  - Pastel fills with dark text inside data blocks (they turn unreadable in dark
    mode); colored blocks are solid with white text
  - Gradients as backgrounds (the only exception is the soft blue glow behind
    the home hero, home-v4.css)
```

### Category colors (newsletter)

Every newsletter category has one solid color, defined once in
`src/newsletter/utils/categoryColor.ts` (`categoryColor(category)`). The
category badge, the cover placeholder of a card without an image and the
article hero all use it, so a category reads the same everywhere:

```ts
Académico #00558A · Campus #B45309 · Cultura #047857 · Tecnología #6D28D9
Deportes #C2410C · Organizaciones #0369A1 · General #475569 (fallback)
```

The badge is `Badge tone={null}` with the color pair in `className`
(`self-start`, so it never stretches in a flex column). An article's
`colorScheme` no longer drives the placeholder; the category does.

### Subject and department colors

- **Scheduler subjects**: `subject_color_1..10` (Tailwind) and
  `--subject-color-N` (CSS) are ten solid, distinct colors with white text,
  readable in both themes: `#00558A #6D28D9 #047857 #A16207 #BE185D #0E7490
  #4338CA #4D7C0F #A21CAF #C2410C`. Calendar blocks use `text-white` /
  `text-white/85`.
- **Departments** (home directory tile): one solid color per department,
  scoped to `.home-v4` in `home-v4.css`.

### Shadows

Shadows are tinted with the ITBA blue, never Tailwind's gray defaults:

```js
card:       '0 1px 3px rgba(0,85,138,0.06), 0 4px 16px rgba(0,85,138,0.06)'
card-hover: '0 4px 12px rgba(0,85,138,0.10), 0 12px 32px rgba(0,85,138,0.12)'
```

---

## 3. Typography

### Font stack

| Role | Font | When to use |
|---|---|---|
| `font-display` | DM Sans (700–800) | Headlines, page titles, card headings |
| `font-body` | DM Sans (400–600) | Body text, buttons, tabs, toggles, links, form inputs |
| `font-mono` | IBM Plex Mono | Eyebrows, badges, dates, metadata, block titles (uppercase) |
| `font-logo` | Archivo Black | The `CEITBA` wordmark and the fallback avatar initials only |

### Google Fonts import

```html
<link
  href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700;9..40,800&family=IBM+Plex+Mono:wght@400;500;600&family=Archivo+Black&display=swap"
  rel="stylesheet"
/>
```

With `rel="preconnect"` on `fonts.googleapis.com` and `fonts.gstatic.com`
(`crossorigin`).

### Type scale

```
text-label:   12px / lh 1.4  / ls +0.06em  → mono labels, dates, badges
text-body-sm: 14px / lh 1.7                → buttons, links, captions, table cells
text-body:    16px / lh 1.7                → body copy
text-body-lg: 18px / lh 1.7                → page subtitles, lead paragraphs
text-h5:      20px / lh 1.3  / fw 700      → card headlines
text-h4:      24px / lh 1.25 / fw 700 / ls -0.015em
text-h3:      30px / lh 1.2  / fw 700 / ls -0.02em
text-h2:      40px / lh 1.15 / fw 800 / ls -0.03em
text-h1:      48px / lh 1.12 / fw 800 / ls -0.035em → page titles
text-display: 56px / lh 1.1  / fw 800 / ls -0.04em  → the largest titles (lg only)
```

Headlines carry negative letter-spacing: a geometric sans needs it to look
set rather than typed. Don't go below line-height 1.08 on titles: descenders
and the hero's brand tag need the room.

### When text is mono, and when it isn't

The mono voice is for **context**, never for things you click or read at
length:

| Mono uppercase (`font-mono text-label uppercase tracking-widest`) | Normal text (`font-body`) |
|---|---|
| Eyebrows above a page title (blue) | Buttons (sentence case, semibold) |
| Block titles inside a page: "Pasos", "Ejemplos", a semester group (blue, `text-primary dark:text-primary-300`) | Tabs and toggles |
| Form labels and data labels (grey, `text-ink-secondary`) | Links, back links ("← Volver a artículos"), breadcrumbs: `font-body text-body-sm font-medium` |
| Badges and category tags | Navbar items and the sign-in button |
| Dates and metadata (mono, not uppercase) | Body copy, card excerpts |

### Practical patterns

```jsx
// Page header: use the kit, don't hand-roll it
<PageHeader eyebrow={t('…eyebrow')} title={t('…title')} subtitle={t('…subtitle')} action={…} />

// Block title inside a page
<h2 className="font-mono text-label uppercase tracking-widest text-primary dark:text-primary-300">Pasos</h2>

// Card headline
<h3 className="font-display text-h5 font-bold text-ink-primary dark:text-night-text line-clamp-2">…</h3>

// Date / meta
<time className="font-mono text-label text-ink-secondary dark:text-night-muted">28 jul. 2026</time>

// Back link
<Link className="inline-flex items-center min-h-[44px] font-body text-body-sm font-medium text-ink-secondary hover:text-primary">← Volver</Link>

// Wordmark (Navbar, Footer)
<span className="font-logo">CE<span>ITBA</span></span>   // "ITBA" sits in a blue tag
```

---

## 4. Spacing and layout

### Content container

`.container-content` (`max-w-content` = 1120px, `px-4 sm:px-6 lg:px-8`) for
pages; the home bento uses its own wider `.hv-wrap` (1240px). Never run
reading text wider than ~75 characters.

### Section rhythm

```
Section vertical padding: py-section-mobile (48px) on mobile, py-section (80px) on desktop
Card gap: gap-6 (24px) · bento gap: 16px
Card padding: p-5 to p-6
Form field gap: gap-5 (20px)
Inline meta items: gap-3 or gap-4
```

### Breakpoints

```
sm:  640px   — two-column grids
     900px   — the navbar's section links move inline (below that: a second row)
lg:  1024px  — three/four-column grids, sidebar layouts
xl:  1280px
```

### Sticky and overflow

`html`, `body` and `main` use `overflow-x: clip`, **never** `hidden`.
`overflow-x: hidden` on both `html` and `body` turns `body` into a scroll
container and silently breaks every `position: sticky` (the navbar). Use
`clip` for any new horizontal-overflow guard.

### Page header

Every top-level page opens with `PageHeader` (`src/components/ui`): an
optional blue mono eyebrow, the h1 (`font-display font-bold text-h2
sm:text-h1`), an optional subtitle and an optional action on the right. The
newsletter has its own `NewsletterPageHeader` with the same eyebrow and title
plus its sibling links (§6).

### Home bento grid

The home page (`pages/HomePage.tsx`) is one grid of tiles instead of stacked
sections, styled by `pages/sections/home-v4.css` (scoped to `.home-v4`, CSS
variables `--hv-*` with a dark set under `html.dark`):

```
lg (4 columns)                         sm (2 cols) · mobile (1 col)
┌───────────┬───────────┐              Hero
│           │ Combinador│              Combinador
│   Hero    ├─────┬─────┤              Agenda
│           │Bene.│Apun.│              Última nota
├───────────┼─────┴─────┤              Beneficios · Apuntes
│  Agenda   │ Últ. nota │              IA · Departamentos
├─────┬─────┼───────────┤              Sumate
│ IA  │Dept.│  Sumate   │
└─────┴─────┴───────────┘
```

- Every tile goes through `HomeTile` (`hv-tile`: 24px corners, white /
  `night-surface`, a `tone` of `surface | accent | soft | dark`). A tile that is
  one destination is one link (`HomeTile to`) with the round ↗ `TileBadge`; a
  tile with its own controls is a `<section>`.
- Below `lg`, CSS `order` moves the tiles students use most to the top: hero,
  combinador, then agenda and the latest note.
- Each tile fills its height with real content: the scheduler's week, subject
  chips with ITBA codes sliding in the Apuntes tile, the AI tile's
  self-playing chat, the departments directory. Animations stop under
  `prefers-reduced-motion`.
- Data tiles keep the three states of §8 inside the tile.
- Gated tiles (Apuntes, AI) may be absent: the neighbour spans the row so the
  grid never shows a hole.
- The closing "¿Querés ser parte?" tile is navy, with its buttons right under
  the copy and the big translucent `CEITBA` mark in the bottom corner.

---

## 5. Card patterns

Cards are the main content unit outside the home.

### Anatomy

```
border border-border dark:border-night-border   ← always
rounded-card (16px)                             ← cards; controls use rounded-xs (8px)
bg-white dark:bg-night-surface                  ← white on the cool surface
shadow-card → hover:shadow-card-hover           ← blue-tinted; optional hover lift (-translate-y-0.5)
overflow-hidden                                 ← for the cover
```

### Article card

```jsx
<article className="rounded-card border border-border bg-white dark:bg-night-surface overflow-hidden shadow-card hover:shadow-card-hover transition-shadow duration-200 flex flex-col">
  <CoverMedia coverImage={…} category={category} className="h-44" />
  <div className="p-5 flex flex-col gap-3 flex-1">
    <CategoryBadge category={category} />
    <h3 className="font-display text-h5 font-bold line-clamp-2">Headline</h3>
    <p className="font-body text-body-sm text-ink-secondary line-clamp-2 flex-1">Excerpt</p>
    <footer className="flex items-center gap-3 pt-2 border-t border-border mt-auto text-ink-secondary">
      <time className="font-mono text-label">Date</time>
      <span>·</span>
      <span className="font-body text-body-sm truncate">Author</span>
    </footer>
  </div>
</article>
```

The featured variant puts the cover on the left half from `lg:` up.

### Cover without an image

A card without a cover image shows a block in the category color
(`categoryColor(category)`, §2) with a few faint white shapes. No stock photos, no Unsplash or Lorem Picsum
placeholders.

### Data cards (benefits, steps, examples)

Benefits: the category as a normal-case pill, the price as a blue tag, the CTA
as normal text. Numbered steps use a blue square with the number; example
prompts are blue chat bubbles.

---

## 6. Navigation patterns

### Navbar (one for every page, sticky)

`components/Navbar.tsx`, styled in `home-v4.css` (`.hv-nav`):

```
Background: navy (#0E2A44) in both themes, white text, 1px bottom line
Position:   sticky top-0 z-40 (works because of overflow-x: clip, §4)
Left:       the CEITBA wordmark (font-logo, "ITBA" in a blue tag) → home
Center:     section links (Beneficios, Horarios, Newsletter, Apuntes…), inline from 900px
Right:      language (shows the other code, ES/EN), theme, AuthMenu
```

- There is **no "Inicio" link**: the wordmark is the way home.
- Under 900px the section links become a second row under the bar
  (`.hv-nav--sub`), scrolling horizontally. That row is not sticky.
- The sign-in button (`hv-btn hv-btn--solid hv-nav__signin`) has a fixed
  156px width with a centered, normal-case label so switching language doesn't
  shift the bar.
- The active section is marked on its link; never a background block.

### Footer

`components/Footer.tsx` (`.hv-footer`): navy, the wordmark, the legal line in
mono, the section links as normal text and the social icons.

### Navigation depth: one bar, then the page

The site has exactly one navigation bar: the Navbar. Nothing stacks under it
on desktop: no section bars, no sticky sub-tab bars. A page carries its own
context in its header:

- **Sibling pages** (newsletter: Artículos · Eventos · Organizaciones) are
  plain links under the page title (`NewsletterPageHeader`), the current one
  in semibold. Never a second bar.
- **Context and switches** (the scheduler's career and plan) live in the page
  title area: "← Elegir otra carrera", the career as h1, the plan as a
  segmented control.
- **Secondary pages** (saved schedules, compare, share, an article) start with
  a back link in normal text ("← Combinador de horarios").
- **Tabs** (`Tabs`, underline) appear at most once per page and only switch
  views of the same thing (Materias / Adicionales / Calendario; the
  `/manage` and newsletter-admin sections, URL-driven).
- **A choice inside a tab** (Tarjetas / Categorías, Wiki IA views, a status
  filter, the upload source) is a `ToggleGroup` (segmented control or chips),
  never a second underline tab strip.
- **The one exception: Administración** (`/manage`, staff only) has a side
  rail of areas grouped by job (Contenido, Comunidad, Académico, Sistema),
  each with its pending count. An admin has too many areas for a tab strip
  and staff jump between them all day. The rail is not sticky; on phones it
  becomes the list of areas under the home queue, and inside an area it
  gives way to a "← Administración" link.

---

## 7. Interactive element patterns

### The shared kit (apps/web)

Every section of the site (home, apuntes, `/manage`, the scheduler, the
newsletter and its admin) builds on `src/components/ui` (`import { … } from
'@/components/ui'`). Don't write button, input, tab, badge, dialog, empty,
error or loading markup by hand. If the kit lacks something, extend the kit
with a backwards-compatible prop; don't fork it locally.

| Need | Use |
|---|---|
| Page title area | `<PageHeader eyebrow title subtitle action>` |
| Button / link that looks like one | `<Button variant size loading pressed textCase>` / `buttonClass()` |
| Icon-only control (×, arrows, zoom) | `<IconButton aria-label>` + `CloseIcon` |
| Form field | `<Field label hint error>` + `inputClass/selectClass/textareaClass` |
| Inline message | `<Alert tone action onDismiss>` |
| Transient feedback | `toast.success/error/info()` (one stack, mounted in Layout) |
| Tabs | `<Tabs>` (WAI-ARIA keyboard tabs, optional counts and a "new" dot) |
| Status pill | `<Badge tone>` |
| Dialog | `Modal` · irreversible confirm: `ConfirmDialog` |
| Loading | `Skeleton*` |
| Nothing to show / failed to load | `EmptyState` / `ErrorState` |
| On/off setting | `<Switch>` |

### Buttons

Sentence-case DM Sans labels (`font-body text-body-sm font-semibold`),
`rounded-xs` (8px), 44px tall. Variants:

| Variant | For |
|---|---|
| `primary` | The one main action of a view (`bg-primary text-white`). Never two in the same view. |
| `outline` | Secondary actions. |
| `ghost` | Cancel and low-emphasis actions. |
| `dangerGhost` | Entry point to a destructive action (opens the confirmation). |
| `danger` | Confirming an irreversible action, inside `ConfirmDialog` only. |
| `accent` | Rare soft call to action (sky-blue tint, e.g. sending the digest). |

Rules:
- **Minimum touch target: 44px** on all interactive elements. `size="sm"` is
  for dense admin tables and toolbars: still 44px on touch, 36px from `sm:` up.
- Every enabled button, `[role=button]`, `summary`, `select` and
  `label[for]` gets `cursor: pointer` from the base layer; don't remove it.
- Busy buttons show "…" (`loading`) and are disabled; that's the only place a
  loading indicator isn't a skeleton.
- A disabled button always has visible text nearby saying why (never only a
  `title` tooltip).
- Icon-only buttons only for universally understood icons; everything else
  carries a text label.
- A multi-select of chips (e.g. the professors of a review) is `outline`
  buttons with `pressed`: the selected ones get a primary border and tint,
  never the filled `primary`, and keep a ✓ so selection isn't colour alone.
  `textCase="text"` sets the label in regular weight when it is content (a
  name) rather than a command; don't override the kit's typography with `!`
  classes.

### Form inputs

`inputClass({ invalid })`: 44px, white / `night-surface` field,
`border-border`, primary border + ring on focus, red border when invalid,
`rounded-xs`. Wrap in `<Field>` so label (grey mono), hint and error are wired
to the control (`aria-describedby`, `aria-invalid`).

Never use `:focus` for rings; always `:focus-visible` (keyboard-only ring).
Exception: inputs, where `:focus` is appropriate since keyboard and mouse
users both need to know which input is active.

### Toggles and tabs

`ToggleGroup`: segmented control or chips, `font-body text-body-sm
font-medium`, white / `night-surface` background, the active option filled
`primary`. `Tabs`: sentence-case labels, the active one `font-semibold` with
a primary underline.

---

## 8. State patterns

Every component that loads data must handle all three states. No exceptions.

### Loading — skeletons, always

Every surface that fetches data shows skeletons shaped like what's coming
(`SkeletonRows` in a table body, `SkeletonTable`, `SkeletonCards`,
`SkeletonForm`, `SkeletonText`, or `Skeleton` for custom shapes). No
"Cargando…" lines, no lone spinners, no blank `Suspense` fallbacks: lazily
loaded pages use `PageFallback`. Skeletons make the wait feel shorter and keep
the layout from jumping when the data lands.

The `.skeleton` shimmer lives in `src/index.css` (with its dark variant).
Shapes approximate the real content's bounding box:
- Headline: `h-6` or `h-10` (depending on scale)
- Body line: `h-4`
- Image area: `h-44` or `h-56`
- Badge: `h-4 w-16`
- Meta: `h-3 w-24`

`LoadingRegion` wraps them with `role="status"` and a screen-reader "Cargando".

### Empty state

`<EmptyState title body action />`: the geometric illustration (layered
shapes echoing the card cover fills, no stock art), what will appear here, and
the first step as `action` whenever there is one. `compact` for table bodies
and side panels.

### Error state

`<ErrorState message onRetry backTo />`. A failed load never looks like an
empty list, and the user is never left without a way forward: always a retry,
a way back, or both. Copy is ours, in plain language — never a raw server
message or `e.message` (log those to the console instead).

- **Action failed** (save, delete, export): keep the user where they were.
  Inside a dialog, show the error in the dialog (`ConfirmDialog error`, an
  `Alert`) and let them retry; elsewhere `toast.error`. A failure that only
  reaches `console.error` is a bug.
- **Disabled because of state**: say why, visibly, next to the control.

---

## 9. Animation and motion

Minimal, purposeful. Every animation serves a function.

### Keyframes to define

```js
keyframes: {
  shimmer: {
    '0%':   { backgroundPosition: '-400px 0' },
    '100%': { backgroundPosition: '400px 0' },
  },
  'fade-in': {
    '0%':   { opacity: '0', transform: 'translateY(8px)' },
    '100%': { opacity: '1', transform: 'translateY(0)' },
  },
  'slide-in': {
    // Right-to-left (mobile drawer from right)
    '0%':   { transform: 'translateX(100%)' },
    '100%': { transform: 'translateX(0)' },
  },
}
```

### When to animate

| Trigger | Animation | Duration |
|---|---|---|
| Content loads (cards, lists) | `animate-fade-in` | 300ms ease-out |
| Drawer/modal opens | `animate-slide-in` | 250ms ease-out |
| Notice that enters from below (scheduler corrections) | `animate-slide-up` | 400ms ease-out |
| Skeleton loader | `animate-shimmer` | 1.4s infinite linear |
| Card hover | `transition-shadow duration-200` | — |
| Button/link hover | `transition-colors duration-150` | — |
| Pulse indicator (live preview) | `animate-pulse` | Tailwind default |

### What NOT to animate

- Page transitions (jarring in SPAs, not worth the complexity)
- Staggered list animations (too playful for editorial)
- Scroll-triggered reveals (adds JS complexity, no benefit)
- Scale transforms on hover (use the shadow, at most a 2px lift)

The home tiles have a few ambient loops (the hero word, the Apuntes marquee,
the AI chat). They are decoration only (`aria-hidden`), slow, and stop under
`prefers-reduced-motion: reduce`.

---

## 10. Accessibility rules

Every interactive element must be keyboard accessible and screen-reader friendly.

### Focus rings

```css
/* Global in @layer base */
*:focus-visible {
  outline: 2px solid #00558A;   /* ITBA blue */
  outline-offset: 2px;
}
```

ITBA-blue focus rings are high contrast on the light surface and brand-consistent (`primary-300` reads on dark backgrounds).

### ARIA patterns

```jsx
// Filter buttons (toggle behavior)
<button aria-pressed={active === cat}>Filtro</button>

// Nav open/close
<button aria-expanded={open} aria-controls="mobile-drawer" aria-label="Abrir menú">

// Content loading
<div aria-busy="true" aria-label="Cargando artículos">

// Error messages
<div role="alert">

// Skip links (add to top of PublicLayout)
<a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-primary focus:text-white focus:px-4 focus:py-2 focus:rounded">
  Ir al contenido
</a>

// Image alt text: decorative images get aria-hidden="true" alt=""
// Meaningful images get descriptive alt text
```

### Touch targets

`min-h-[44px]` on all buttons and links that appear on mobile. This is a hard
minimum — never reduce it.

### Semantic HTML

```
<header>     navbar
<main>       page content (gets id="main-content")
<nav>        navigation groups (with aria-label)
<article>    individual content cards and detail pages
<aside>      sidebar content
<section>    named content regions (add aria-labelledby)
<footer>     page footer
<time>       all date/time values (with dateTime attribute)
```

---

## 11. Admin panel design language

The admin is a different context but stays in the same brand family.

### Layout

One admin language: Administración (`/manage/:area`, staff) and the writers'
area (`/newsletter/mine`, "Mis publicaciones", anyone signed in) render inside
the site's Navbar and Footer with a `PageHeader` title. The URL is the
source of truth (reload and deep links keep the place). No separate sign-in
page or sign-out: the site account menu handles the session, with one
"Administración" entry for staff. Users who can't access an area get an
in-place explanation, never a silent redirect.

- **Home = Para revisar.** One queue of everything waiting on a staff
  decision, gathered from every area (articles sent for review, schedule
  corrections, Drive folders and files, reported files, subject reviews
  hidden by reports, Wiki IA runs that need a look), oldest first, with the decision on the row. Each source
  loads on its own: one that fails shows an error with retry and never
  blanks the rest. A decision the API can take back offers "Deshacer" in
  the toast; one that can't asks first with `ConfirmDialog`.
- **Areas by job** in the rail (§6): Newsletter (Revisión, Resumen semanal,
  Estadísticas) and Beneficios; Personas (everyone, with a Staff filter) and
  Organizaciones; Carreras y planes, Correcciones de horario, Apuntes and
  Wiki IA; Capacidades.

### Admin color shifts

- Background: `bg-page-bg` (same as public — admin isn't a different world)
- Cards/panels: `bg-white dark:bg-night-surface rounded-card border border-border` (same)
- Status badges: `Badge` with one tone per meaning — success (published,
  sent, active), warning (pending review), info (scheduled, changes
  requested, running), danger (failed, rejected, removed), neutral (draft,
  private). Backend enums are always mapped to a translated label.
- Past items: muted text and grouped under a "Pasados" divider — not
  `opacity-50` on the whole row (contrast).

### Tables

```jsx
// Header row
<tr className="border-b border-border bg-surface">
  <th className="px-4 py-3 text-left font-mono text-label uppercase tracking-widest text-ink-secondary">

// Data row
<tr className="border-b border-border last:border-b-0 hover:bg-surface transition-colors duration-100">
  <td className="px-4 py-3 font-body text-body-sm text-ink-primary">
```

### Destructive actions (delete)

Confirm only what can't be undone (delete, send, revoke access), always with
`ConfirmDialog`: the title asks the question ("¿Eliminar el artículo?"), the
confirm button names the consequence ("Sí, eliminar"), Cancel gets initial
focus, and a failure shows inside the dialog with retry. Reversible changes
(role toggles, simulations, filters) don't ask. Never `window.confirm`, never
inline "Confirmar / Cancelar" swaps.

```tsx
<Button variant="dangerGhost" size="sm" onClick={() => setPending(row)}>{t('delete')}</Button>
{pending && (
  <ConfirmDialog
    title={t('confirmDeleteTitle')}
    body={t('confirmDeleteBody', { name: pending.title })}
    confirmLabel={t('confirmDelete')}
    busy={busy}
    error={error}
    onConfirm={remove}
    onCancel={() => setPending(null)}
  />
)}
```

---

## 12. Icon policy

**No icon library.** All icons are inline SVG. This eliminates a dependency,
ensures icons are always brand-consistent, and allows color control via
`stroke="currentColor"`.

Standard icon attributes:
```jsx
<svg
  width="20"
  height="20"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  strokeWidth="2"
  strokeLinecap="round"
  strokeLinejoin="round"
  aria-hidden="true"    // always, if paired with visible label text
>
```

For social icons (Instagram, X, LinkedIn), use the brand's exact path data.
For UI icons, use Lucide-style strokes (consistent weight, clean geometry).

Stroke width scale:
- Large icons (24px+): `strokeWidth="1.75"`
- Medium icons (18–20px): `strokeWidth="2"`
- Small icons (14–16px): `strokeWidth="2.5"`

---

## 13. Internationalization

When the product is multilingual, make these commitments from day one:

1. All UI strings live in `src/locales/{lang}.json`. Never hardcode UI text.
2. Primary language first — define the primary locale's file completely before
   the secondary.
3. Date formatting uses `toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'es-AR', ...)` — never hardcode a locale.
4. Category/tag names that appear in data AND UI get their own translation key
   (`categories.Académico → "Academic"`).
5. The language toggle lives in the navbar, always visible. button showing the *other* language code (ES / EN), fixed width so the bar does not shift.

---

## 14. Anti-rules (what to actively avoid)

| Rule | Reason |
|---|---|
| No second brand hue in chrome | The site is monochrome ITBA blue; other colors only carry meaning (category, subject, department, status). |
| No pastel blocks with dark text | Unreadable in dark mode; colored blocks are solid with white text. |
| No mono uppercase on clickable things | Buttons, tabs, toggles, links and back links are normal text; mono is for context (§3). |
| No fonts outside the stack | DM Sans, IBM Plex Mono, and Archivo Black for the wordmark only. |
| No gradient backgrounds | The hero's soft glow is the only one. |
| No stock-photo placeholders | A card without an image gets its category color (§5). |
| No default gray Tailwind shadows | Shadows are tinted with the ITBA blue. |
| No `overflow-x: hidden` on `html`/`body` | It breaks `position: sticky`; use `clip` (§4). |
| No empty bands in tiles or cards | Fill the height with real content; no generic decoration. |
| No "Inicio" nav item | The wordmark goes home. |
| No icon libraries (Heroicons, Lucide package) | Inline SVG only. |
| No decorative emojis in UI chrome | Emojis are for content, never for navigation or labels. |
| No `hover:scale-105` on cards | Use the shadow transition (and at most a 2px lift). |
| No staggered entrance animations | One clean `fade-in` per page load. Not per-item. |
| No hover-only actions or info | Touch and keyboard users can't hover. Actions are always visible; info isn't hidden in `title`. |
| No raw internal values in the UI | Slugs, enums, ids, `true/false`, CSS variable names, server error text. Show names and translated labels. |
| No `window.confirm` / `alert` | Use `ConfirmDialog`, `Alert` or `toast`. |
| No hand-rolled primitives | Buttons, inputs, dialogs, tabs, badges, page headers, empty/error/loading states come from `src/components/ui`. |
| No parallel theming | Dark mode is `dark:` classes with the `night-*` tokens. The exceptions are the scoped `.home-v4` variables (home, navbar, footer) and `.newsletter-scope`. |
| No mega menus | Navigation is flat: max one level deep. |

---

## 15. tailwind.config.js

The app is on Tailwind CSS v4 and keeps its theme in `apps/web/tailwind.config.js`, which `index.css` loads
with `@config` (§16); that file is the source of truth for every value in §2–§3. v4 detects content paths
itself, so `content` is only kept for reference, and the scheduler's runtime-built `bg-subject_color_N`
classes are listed with `@source inline(...)` in `index.css` rather than a `safelist`. Unlike v3, a plain
`font-*`, `leading-*` or `tracking-*` class beats the weight, line height and spacing bundled into a
breakpoint `sm:text-h1`-style size, so set them per breakpoint when a responsive heading needs the size's
own values (e.g. `text-h2 lg:text-display font-bold lg:font-extrabold`).

The parts that define the look:

```js
darkMode: 'class',
colors: {
  primary: { DEFAULT: '#00558A', 50: '#E8F1F8', 100: '#D6E6F2', 200: '#A9CBE4', 300: '#7DB8E3',
             400: '#2F7FB8', 500: '#00558A', 600: '#004A79', 700: '#003D64', 800: '#0E2A44', 900: '#0A1F33' },
  accent:  { DEFAULT: '#3E97D1', 50: '#EAF4FB', 100: '#D2E8F7', /* … */ 900: '#0A2C43' },
  surface: '#F3F5F8',
  ink: { primary: '#14202E', secondary: '#4A5868' },
  border: '#D3DCE6',
  night: { bg: '#0A1522', raised: '#0E1B2A', surface: '#12202F', border: '#24364A',
           muted: '#9DAEC0', text: '#E8EEF5', navy: '#0E2A44' },
  subject_color_1: '#00558A', /* … */ subject_color_10: '#C2410C',
},
fontFamily: {
  display: ['"DM Sans"', 'system-ui', 'sans-serif'],
  body:    ['"DM Sans"', 'system-ui', 'sans-serif'],
  mono:    ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
  logo:    ['"Archivo Black"', '"DM Sans"', 'system-ui', 'sans-serif'],
},
fontSize: { /* §3 type scale, with negative letter-spacing from h4 up */ },
maxWidth: { content: '1120px' },
spacing:  { section: '5rem', 'section-mobile': '3rem' },
boxShadow: {
  card:         '0 1px 3px rgba(0,85,138,0.06), 0 4px 16px rgba(0,85,138,0.06)',
  'card-hover': '0 4px 12px rgba(0,85,138,0.10), 0 12px 32px rgba(0,85,138,0.12)',
},
borderRadius: { xs: '0.5rem', card: '1rem' },
keyframes / animation: shimmer, fade-in, slide-up, slide-in (§9)
```

---

## 16. index.css baseline

```css
@import 'tailwindcss';
@config '../tailwind.config.js';

/* Scheduler subject colors are built from an index at runtime. */
@source inline("{,hover:,focus:}bg-subject_color_{1,2,3,4,5,6,7,8,9,10}");

@layer base {
  html {
    background-color: #F3F5F8;
    color: #14202E;
    font-family: 'DM Sans', system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  /* clip, not hidden: hidden on both html and body breaks position: sticky. */
  html, body { overflow-x: clip; }

  button:not(:disabled), [role='button'], summary, select, label[for] { cursor: pointer; }

  *:focus-visible { outline: 2px solid #00558A; outline-offset: 2px; }
}

@utility skeleton {
  background: linear-gradient(90deg, #E3E9F0 25%, #EDF1F6 50%, #E3E9F0 75%);
  background-size: 800px 100%;
  animation: shimmer 1.4s infinite linear;
}
```

`html.dark` sets the `night-*` base (background `#0A1522`, text `#E8EEF5`)
and the dark skeleton. Section styles that need their own variables live in
scoped files: `pages/sections/home-v4.css` (`.home-v4`: home bento, navbar,
footer).

---

## 17. Changing the brand

The system is built so a brand change is a token change:

1. Replace the `primary` scale. Keep 300 as the readable tone on dark and 800
   as the deep navy for the navbar, footer and dark tiles.
2. Keep `accent` as a lighter tint of the same hue, not a second color.
3. Keep `surface` a cool off-white tinted toward `primary`, and `ink` neutral.
4. Update the `--hv-*` variables in `home-v4.css` and the hex values in the
   `index.css` base layer to match.
5. Keep the semantic colors (categories, subjects, departments, statuses)
   distinct from the brand hue and solid enough for white text.
