# Editorial UI System
### A design + implementation guide for warm, content-first SPAs

This document captures every UI decision made in a production student newsletter
SPA and explains the *why* behind each one. It is written as a direct brief for
an AI agent starting a new project that should feel similar: editorial, human,
warm — not a SaaS dashboard.

---

## 1. Aesthetic philosophy

### The target feeling

> "A university bulletin meets a well-designed web magazine."
> Think Substack editorial + printed student paper. Not a startup landing page,
> not a B2B dashboard, not a portfolio site.

This distinction drives every decision below. Content is the hero. Typography
does the heavy lifting. Color is used for meaning, not decoration.

### Three rules to keep on the wall

1. **Density with breathing room.** Pack information, but give it space. Section
   padding is generous. Card gaps are consistent. Never let the page feel empty,
   but never let it feel cluttered.

2. **Type over decoration.** When in doubt, solve with better type. A strong
   Fraunces headline communicates more than any icon or gradient ever could.

3. **Warmth through restraint.** The palette is cool (deep blue) with a single
   warm accent (amber). Using amber sparingly — for highlights, active states,
   dots — makes it feel intentional rather than noisy.

---

## 2. Color system

### Palette

| Token | Hex | Usage |
|---|---|---|
| `primary` | `#1A3C6E` | Brand color. Buttons, active nav, headings on hover, dark backgrounds |
| `primary-900` | `#091633` | Dark footer, deep brand surfaces |
| `primary-50` | `#EEF3FA` | Hover backgrounds, tag backgrounds |
| `accent` | `#F5A623` | Active indicators, highlights, CTAs that need warmth |
| `accent-50` | `#FEF8EC` | Tag backgrounds, light highlights |
| `surface` | `#FAFAF8` | Page background — **not pure white** |
| `ink-primary` | `#1C1C1E` | All body text, headlines |
| `ink-secondary` | `#6B7280` | Metadata, captions, secondary labels |
| `ink-pastel` | `#1C1C1E` | Text on pastel blocks (scheduler subjects); stays dark in dark mode, unlike `ink-primary` |
| `border` | `#E5E7EB` | All dividers, card borders, input borders |

### The off-white rule

`#FAFAF8` instead of `#FFFFFF` as the page background. The slight warmth (a
whisper of yellow) makes the page feel like paper rather than a screen. Pure
white against cards also looks flat — the slight contrast between `surface` and
`bg-white` card gives depth without a heavy shadow.

### Color usage rules

```
Primary uses:
  - Primary buttons: bg-primary text-surface
  - Active nav underline: border-b-2 border-accent
  - Article card hover: text-primary (headline color shift)
  - Focus rings: outline-accent (via *:focus-visible)

Accent uses:
  - Active filter button: bg-primary (not accent — accent is reserved for indicators)
  - Event dot on calendar: bg-accent
  - "Featured" badge secondary indicator
  - Live preview pulse dot: animate-pulse bg-accent
  - Active vote button hover: border-accent

Ink uses:
  - All readable body text: text-ink-primary
  - Dates, authors, meta: text-ink-secondary
  - DO NOT use gray-500 or gray-600 directly — always use ink tokens

Never:
  - Gradients (gradient-to-r, etc.)
  - Purple, neon, or bright secondary colors on backgrounds
  - Text on colored backgrounds (except primary and accent full-opacity buttons)
```

### Category color mapping

When you need per-category color coding (tags, badges), use these Tailwind
pairs. They are deliberately muted — they complement, not compete with, the
primary palette:

```js
const CATEGORY_STYLES = {
  Academic / Académico:  'bg-primary-100 text-primary-700',
  Campus:                'bg-accent-50 text-accent-600',
  Culture / Cultura:     'bg-emerald-50 text-emerald-700',
  Tech / Tecnología:     'bg-violet-50 text-violet-700',
  Sports / Deportes:     'bg-orange-50 text-orange-700',
  General:               'bg-border text-ink-secondary',
}
```

### Shadows

Shadows use the primary color (blue-tinted) rather than gray, tying them to
the brand:

```js
card:       '0 1px 3px rgba(26,60,110,0.08), 0 4px 16px rgba(26,60,110,0.06)'
card-hover: '0 4px 12px rgba(26,60,110,0.12), 0 12px 32px rgba(26,60,110,0.10)'
```

Never use `shadow-md` or Tailwind's default shadows — they are gray and look
generic. Tinted shadows feel intentional.

---

## 3. Typography

### Font stack

| Role | Font | Fallbacks | When to use |
|---|---|---|---|
| `font-display` | Fraunces | Playfair Display, Georgia, serif | All headlines, logotype, page titles, card headings |
| `font-body` | Source Sans 3 | Lato, system-ui, sans-serif | All body text, UI labels, button text |
| `font-mono` | JetBrains Mono | ui-monospace, monospace | Dates, times, category labels, meta info, code |

### Google Fonts import

```html
<link
  href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,600;0,9..144,700;0,9..144,800;1,9..144,300;1,9..144,600&family=Source+Sans+3:wght@300;400;600&family=JetBrains+Mono:wght@400;500&display=swap"
  rel="stylesheet"
/>
```

Load with `rel="preconnect"` on both `fonts.googleapis.com` and
`fonts.gstatic.com` (with `crossorigin`).

### Type scale

```
text-label:   12px / lh 1.4 / ls +0.06em  → dates, tags, mono labels
text-body-sm: 14px / lh 1.7               → captions, secondary text, admin table cells
text-body:    16px / lh 1.7               → all body copy
text-body-lg: 18px / lh 1.7               → page subtitles, lead paragraphs
text-h5:      20px / lh 1.3 / fw 700      → card headlines (secondary)
text-h4:      24px / lh 1.25 / fw 700     → section headings, modal titles
text-h3:      30px / lh 1.2  / fw 700     → page sub-headings
text-h2:      40px / lh 1.15 / fw 800     → featured article titles, section headers
text-h1:      48px / lh 1.1  / fw 800     → page titles on desktop
text-display: 56px / lh 1.05 / fw 800     → hero titles (lg breakpoint only)
```

### Typography rules

**Weight contrast is everything.** Body text at weight 300–400 makes display
text at weight 700–800 feel commanding. Never use 700 for body copy.

**Line height by role:**
- Display/headlines: 1.05–1.3 (tight — they need presence)
- Body text: 1.7 (loose — essential for readability)
- Labels/mono: 1.4 (medium)

**Letter spacing:**
- Mono labels (category tags, uppercase metadata): `tracking-widest` (0.1em) + `uppercase`
- Headlines: default (0)
- Body: default (0)

**Text on zoomable maps** (the wiki graph, the Carrera map): "fit" always shows
the whole map, however small that makes it. Below the zoom where body text would
fall under about 9px on screen, hide that text visually (keep it for screen
readers) and show a short identifier large instead, like the wiki graph's
`.zoom-low` and the Carrera map's `.is-far` (subject code, state label and
column labels grow). Never stop "fit" at a zoom floor that cuts part of the map.

**Never use Inter or Roboto.** They are neutral workhorses — appropriate for
dashboards, wrong for editorial. The moment you set a headline in Fraunces, the
page has character.

### Practical patterns

```jsx
// Page title
<h1 className="font-display text-h1 lg:text-display font-bold text-ink-primary leading-tight">
  Título de página
</h1>

// Section subheading
<h2 className="font-display text-h3 font-bold text-ink-primary">
  Sección
</h2>

// Card headline (primary)
<h2 className="font-display text-h2 font-bold text-ink-primary leading-tight">
  Artículo destacado
</h2>

// Card headline (secondary grid)
<h3 className="font-display text-h5 font-bold text-ink-primary leading-snug line-clamp-2">
  Artículo secundario
</h3>

// Body paragraph
<p className="font-body text-body text-ink-primary leading-[1.75]">
  Texto del cuerpo…
</p>

// Date / meta label
<time className="font-mono text-label text-ink-secondary">
  28 jul. 2025
</time>

// Category tag
<span className="font-mono text-label uppercase tracking-widest px-2 py-0.5 rounded-xs bg-primary-100 text-primary-700">
  Académico
</span>

// Logotype (navbar brand)
<span className="font-display text-h5 font-bold text-primary tracking-tight">
  ITBA News
</span>
<span className="font-mono text-label text-ink-secondary uppercase tracking-widest">
  Boletín Estudiantil
</span>
```

---

## 4. Spacing and layout

### Content container

Max width 1120px, centered, with responsive horizontal padding:

```jsx
// Add to @layer components in index.css:
.container-content {
  @apply max-w-content mx-auto px-4 sm:px-6 lg:px-8;
}
```

Never exceed 1120px for text content. Reading lines longer than ~75 chars
fatigue the eye.

### Section rhythm

```
Section vertical padding: py-section-mobile (48px) on mobile, py-section (80px) on desktop
Sticky bars under the navbar: `top-navbar` (68px, the navbar's height)
Card gap: gap-6 (24px)
Sidebar gap: gap-8 to gap-10 (32–40px)
Form field gap: gap-5 (20px)
Inline meta items: gap-3 or gap-4 (12–16px)
```

### Breakpoints

```
sm:  640px  — single → two column grids, desktop nav appears
lg:  1024px — two column → three column grids, sidebar layouts
xl:  1280px — wider sidebars
```

### Editorial grid pattern

The core layout for article feeds:

```
Desktop:
  ┌─────────────────────────────────────────┐
  │  Featured article (full width)          │
  └─────────────────────────────────────────┘
  ┌───────────┐ ┌───────────┐ ┌───────────┐
  │ Secondary │ │ Secondary │ │ Secondary │
  └───────────┘ └───────────┘ └───────────┘

Mobile:
  Single column, featured first.
```

```jsx
// Featured
<ArticleCard article={featured} featured />

// Secondary grid
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
  {secondary.map(a => <ArticleCard key={a.id} article={a} />)}
</div>
```

---

## 5. Card patterns

Cards are the primary content unit. Every card follows the same construction rules.

### Anatomy

```
border border-border       ← always, never borderless
rounded-card (6px)         ← consistent, never round, never square
bg-white                   ← white on surface (#FAFAF8), creates subtle lift
shadow-card                ← brand-tinted shadow (not generic gray)
hover:shadow-card-hover    ← transition on hover, not on active
overflow-hidden            ← required for rounded corners on image
```

### Featured article card

```jsx
<article className="rounded-card border border-border bg-white overflow-hidden shadow-card hover:shadow-card-hover transition-shadow duration-200 flex flex-col lg:flex-row">
  {/* Left: cover media (image or geo fill) — 50% width on desktop */}
  <div className="h-56 lg:h-auto lg:w-1/2 shrink-0">
    {/* image or geometric fill */}
  </div>

  {/* Right: content */}
  <div className="p-6 lg:p-10 flex flex-col justify-between gap-4">
    <div className="flex flex-col gap-3">
      <CategoryBadge />
      <h2 className="font-display text-h2 font-bold">Headline</h2>
      <p className="font-body text-body text-ink-secondary line-clamp-3">Excerpt</p>
    </div>
    <footer className="flex items-center gap-4 pt-2 border-t border-border text-ink-secondary">
      <time className="font-mono text-label">Date</time>
      <span>·</span>
      <span className="font-body text-body-sm">Author</span>
    </footer>
  </div>
</article>
```

### Standard grid card

```jsx
<article className="rounded-card border border-border bg-white overflow-hidden shadow-card hover:shadow-card-hover transition-shadow duration-200 flex flex-col">
  {/* Cover: fixed height */}
  <div className="h-44">{/* image or geo fill */}</div>

  <div className="p-5 flex flex-col gap-3 flex-1">
    <CategoryBadge />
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

### Geometric cover fill (when no image)

Use CSS shapes instead of placeholder images. This is a firm anti-rule: no
Unsplash, no Lorem Picsum, no generic stock photos as placeholders.

```jsx
// Map content category to a background color
const GEO_BG = {
  blue:   'bg-primary-500',
  amber:  'bg-accent-400',
  green:  'bg-emerald-600',
  violet: 'bg-violet-600',
}

// Render layered abstract shapes
<div className={`relative overflow-hidden ${GEO_BG[scheme]}`}>
  <div className="absolute inset-0 opacity-20">
    <div className="absolute top-[-20%] right-[-10%] w-2/3 h-2/3 rounded-full bg-white/30" />
    <div className="absolute bottom-[-15%] left-[-5%] w-1/2 h-1/2 rotate-45 bg-white/20" />
    <div className="absolute top-1/3 left-1/4 w-1/3 h-1/3 rounded-xs rotate-12 bg-black/10" />
  </div>
  <div className="absolute inset-0 bg-linear-to-br from-black/0 to-black/25" />
</div>
```

The gradient overlay (`from-black/0 to-black/25`) ensures text overlaid on the
fill is always readable.

---

## 6. Navigation patterns

### Public navbar (sticky)

```
Height: h-16 (64px)
Background: bg-surface/95 backdrop-blur-xs (frosted glass effect)
Border: border-b border-border
Position: sticky top-0 z-40
```

**Logotype:** Two-line, `font-display` name above `font-mono text-label` tagline.
Never a single word mark — the tagline grounds the brand.

**Active state:** `border-b-2 border-accent pb-0.5` — an amber underline.
Not background-based, not bold-weight — just a precise accent line.

**Mobile hamburger → slide-in drawer:**
- Drawer slides from the right (`animate-slide-in`)
- `bg-surface/95` not `bg-white` (matches navbar)
- Body scroll locked while open (`overflow: hidden`)
- Closes on Escape, backdrop click, and route change
- Focus-traps to first link on open

```jsx
// Drawer: right-side slide-in
<div className="fixed top-0 right-0 z-50 h-full w-72 bg-surface shadow-xl ...
  transition-transform duration-250
  ${open ? 'translate-x-0 animate-slide-in' : 'translate-x-full'}">
```

### Navigation depth: one bar, then the page

The site has exactly one navigation bar: the Navbar (sections: Beneficios,
Horarios, Carrera, Newsletter, Apuntes; brand → home). Nothing stacks under it — no
section bars, no sticky sub-tab bars. A page carries its own context in its
header:

- **Sibling pages** (newsletter: Artículos · Eventos · Organizaciones) are
  plain links under the page title (`NewsletterPageHeader`), current one in
  bold. Never a second bar.
- **Context and switches** (the scheduler's career and plan) live in the page
  title area: "← Elegir otra carrera", the career as h1, the plan as a
  segmented control.
- **Secondary pages** (saved schedules, compare, share) start with a
  "← Combinador de horarios" back link.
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

Mono uppercase labels (`font-mono text-label uppercase tracking-widest`),
`rounded-xs`, 44px tall. Variants:

| Variant | For |
|---|---|
| `primary` | The one main action of a view. Never two in the same view. |
| `outline` | Secondary actions. |
| `ghost` | Cancel and low-emphasis actions. |
| `dangerGhost` | Entry point to a destructive action (opens the confirmation). |
| `danger` | Confirming an irreversible action, inside `ConfirmDialog` only. |
| `accent` | Rare warm call to action (e.g. sending the digest). |

Rules:
- **Minimum touch target: 44px** on all interactive elements. `size="sm"` is
  for dense admin tables and toolbars: still 44px on touch, 36px from `sm:` up.
- Use `rounded-xs` (2px) not `rounded-sm` (4px) or `rounded-lg`. Subtle rounding is editorial, heavy rounding is SaaS.
- Busy buttons show "…" (`loading`) and are disabled; that's the only place a
  loading indicator isn't a skeleton.
- A disabled button always has visible text nearby saying why (never only a
  `title` tooltip).
- Icon-only buttons only for universally understood icons; everything else
  carries a text label.
- `outline` and `ghost` buttons accept `pressed` (`aria-pressed` plus a
  primary border and tint, never the filled `primary`; unpressed `ghost`
  toggles keep a transparent border so toggling never shifts width). A
  multi-select of chips (e.g. the professors of a review) is `outline` with
  `pressed` and keeps a ✓ so selection isn't colour alone; a toolbar toggle
  (e.g. "Ajustar" on a map) is `ghost` with `pressed`. `textCase="text"` sets
  the label in body type when it is content (a name) rather than a command;
  don't override the kit's typography with `!` classes.

### Form inputs

`inputClass({ invalid })`: 44px, white field, `border-border`, primary border +
ring on focus, red border when invalid. Wrap in `<Field>` so label, hint and
error are wired to the control (`aria-describedby`, `aria-invalid`).

Never use `:focus` — always `:focus-visible` (keyboard-only ring). Exception:
inputs, where `:focus` is appropriate since keyboard and mouse users both need
to know which input is active.

### Filter/tab toggles

```jsx
// Toggle group (e.g. Status: Published | Draft)
<div className="flex rounded-xs border border-border overflow-hidden">
  {options.map(opt => (
    <button className={`flex-1 min-h-[36px] font-mono text-label uppercase tracking-widest transition-colors duration-150 ${active === opt ? 'bg-primary text-white' : 'text-ink-secondary hover:bg-surface'}`}>
      {opt}
    </button>
  ))}
</div>
```

The `overflow-hidden` on the container clips the individual button borders at
the edges, creating a single unified component feel.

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
empty list or a missing section (secondary blocks too: use `compact`), and
the user is never left without a way forward: always a retry, a way back, or
both. Copy is ours, in plain language — never a raw server
message or `e.message` (log those to the console instead).

- **Action failed** (save, delete, export): keep the user where they were.
  Inside a dialog, show the error in the dialog (`ConfirmDialog error`, an
  `Alert`) and let them retry; elsewhere `toast.error`. A failure that only
  reaches `console.error` is a bug.
- **Disabled because of state**: say why, visibly, next to the control.

---

## 9. Animation and motion

Minimal, purposeful. Every animation serves a function — it does not decorate.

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
| Skeleton loader | `animate-shimmer` | 1.4s infinite linear |
| Card hover | `transition-shadow duration-200` | — |
| Button/link hover | `transition-colors duration-150` | — |
| Pulse indicator (live preview) | `animate-pulse` | Tailwind default |

### What NOT to animate

- Page transitions (jarring in SPAs, not worth the complexity)
- Staggered list animations (too playful for editorial)
- Scroll-triggered reveals (adds JS complexity, no editorial benefit)
- Scale transforms on hover (feels SaaS, not editorial)

---

## 10. Accessibility rules

Every interactive element must be keyboard accessible and screen-reader friendly.

### Focus rings

```css
/* Global in @layer base */
*:focus-visible {
  outline: 2px solid #F5A623;   /* accent color */
  outline-offset: 2px;
}
```

Amber focus rings are both accessible (high contrast) and brand-consistent.

### Focus after an action

When the focused control unmounts or becomes `disabled`, the browser drops
focus to `<body>`: a keyboard user is sent back to the top of the page. It
happens whenever an action removes its own button (deleting a row, deciding
an item of a queue) and with every `loading` button, because `loading`
disables it. Mouse testing never shows it.

After the update renders, restore focus to the original control if it is
still present and enabled, whether the request succeeded or failed. Otherwise,
focus the equivalent control on the next item, then the previous item if needed.
If neither is available, focus the list heading or `#main-content` (`tabIndex={-1}`).
Only restore focus if the original control had focus and the browser dropped
it to `<body>`. Never move focus away from something
the user has moved to. `Modal` restores focus only to an element that still
exists: when a dialog deletes the row that opened it, this rule applies too.

### Undo

"Deshacer" runs seconds later, when things may have changed again. It takes
back its own change and nothing else:

- A newer change of the same thing retires the older offer: keep the id that
  `toast.success` returns and `toast.dismiss` it.
- Before writing, compare the current value (a ref, not the closure's copy)
  with the one the action left. If it differs, don't write.
- Send only the field the action changed when the API allows it, not a
  snapshot of the whole item.
- Its failure shows with `toast.error`.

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
the site's Navbar and Footer with a Fraunces page title. The URL is the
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
5. The language toggle lives in the navbar, always visible. `font-mono text-label uppercase` button showing the *other* language code (ES / EN).

---

## 14. Anti-rules (what to actively avoid)

These are failure modes that will make the design feel generic or wrong.

| Rule | Reason |
|---|---|
| No pure white (`#FFFFFF`) page backgrounds | Feels like a screen, not paper. Use `#FAFAF8`. |
| No Inter or Roboto | Neutral fonts erase editorial character. |
| No gradient backgrounds | Gradients signal SaaS, not editorial. |
| No Unsplash/Lorem Picsum placeholders | Use geometric CSS fills (they're part of the design system). |
| No default gray Tailwind shadows | Tint shadows with the primary brand color. |
| No `rounded-lg` or `rounded-full` on cards | Cards are `rounded-card` (6px). Only avatars and toggle handles use full rounding. |
| No icon libraries (Heroicons, Lucide package) | Inline SVG only. |
| No decorative emojis in UI chrome | Emojis are for content, never for navigation or labels. |
| No centered hero-only homepage layout | Content flows editorially — asymmetric grid, not a billboard. |
| No `hover:scale-105` on cards | Scale transforms feel SaaS. Use shadow transitions only. |
| No staggered entrance animations | One clean `fade-in` per page load. Not per-item. |
| No hover-only actions or info | Touch and keyboard users can't hover. Actions are always visible; info isn't hidden in `title`. |
| No raw internal values in the UI | Slugs, enums, ids, `true/false`, CSS variable names, server error text. Show names and translated labels. |
| No `window.confirm` / `alert` | Use `ConfirmDialog`, `Alert` or `toast`. |
| No hand-rolled primitives | Buttons, inputs, dialogs, tabs, badges, empty/error/loading states come from `src/components/ui`. |
| No parallel theming | Dark mode is `dark:` classes with the `night-*` tokens; no global CSS remaps per section. |
| No mega menus | Navigation is flat: max one level deep. |
| No full-width colored section bands | Use the editorial flow — same background, content creates the rhythm. |

---

## 15. Complete tailwind.config.js

The app is on Tailwind CSS v4 and still keeps its theme in this JS config, which `index.css` loads with
`@config` (§16). v4 detects content paths itself, so `content` is only kept for reference, and the
scheduler's runtime-built `bg-subject_color_N` classes are listed with `@source inline(...)` in
`index.css` rather than a `safelist`. Unlike v3, a plain `font-*`, `leading-*` or `tracking-*` class
beats the weight, line height and spacing bundled into a breakpoint `sm:text-h1`-style size, so set
them per breakpoint when a responsive heading needs the size's own values (e.g.
`text-h2 lg:text-display font-bold lg:font-extrabold`).

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1A3C6E',
          50:  '#EEF3FA',
          100: '#D5E2F3',
          200: '#ADC5E7',
          300: '#7FA1D4',
          400: '#4D79BC',
          500: '#1A3C6E',
          600: '#163462',
          700: '#122B52',
          800: '#0E2243',
          900: '#091633',
        },
        accent: {
          DEFAULT: '#F5A623',
          50:  '#FEF8EC',
          100: '#FDEECE',
          200: '#FBD98E',
          300: '#F8C150',
          400: '#F5A623',
          500: '#E08B05',
          600: '#B87005',
          700: '#8C5504',
          800: '#5F3903',
          900: '#341F01',
        },
        surface: '#FAFAF8',
        ink: {
          primary:   '#1C1C1E',
          secondary: '#6B7280',
        },
        border: '#E5E7EB',
      },
      fontFamily: {
        display: ['"Fraunces"', '"Playfair Display"', 'Georgia', 'serif'],
        body:    ['"Source Sans 3"', 'Lato', 'system-ui', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'body-sm': ['0.875rem', { lineHeight: '1.7' }],
        'body':    ['1rem',     { lineHeight: '1.7' }],
        'body-lg': ['1.125rem', { lineHeight: '1.7' }],
        'label':   ['0.75rem',  { lineHeight: '1.4', letterSpacing: '0.06em' }],
        'h5': ['1.25rem',  { lineHeight: '1.3', fontWeight: '700' }],
        'h4': ['1.5rem',   { lineHeight: '1.25', fontWeight: '700' }],
        'h3': ['1.875rem', { lineHeight: '1.2',  fontWeight: '700' }],
        'h2': ['2.5rem',   { lineHeight: '1.15', fontWeight: '800' }],
        'h1': ['3rem',     { lineHeight: '1.1',  fontWeight: '800' }],
        'display': ['3.5rem', { lineHeight: '1.05', fontWeight: '800' }],
      },
      maxWidth: {
        content: '1120px',
      },
      spacing: {
        section:         '5rem',
        'section-mobile': '3rem',
      },
      boxShadow: {
        card:       '0 1px 3px rgba(26,60,110,0.08), 0 4px 16px rgba(26,60,110,0.06)',
        'card-hover': '0 4px 12px rgba(26,60,110,0.12), 0 12px 32px rgba(26,60,110,0.10)',
      },
      borderRadius: {
        card: '0.375rem',
      },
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
          '0%':   { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
      },
      animation: {
        shimmer:    'shimmer 1.4s infinite linear',
        'fade-in':  'fade-in 0.3s ease-out both',
        'slide-in': 'slide-in 0.25s ease-out both',
      },
    },
  },
  plugins: [],
}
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
    background-color: #FAFAF8;
    color: #1C1C1E;
    font-family: 'Source Sans 3', Lato, system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  *:focus-visible {
    outline: 2px solid #F5A623;
    outline-offset: 2px;
  }

  .skeleton {
    background: linear-gradient(90deg, #e9e9e7 25%, #f0f0ee 50%, #e9e9e7 75%);
    background-size: 800px 100%;
    animation: shimmer 1.4s infinite linear;
  }
}

@layer components {
  .container-content {
    @apply max-w-content mx-auto px-4 sm:px-6 lg:px-8;
  }
}
```

- Horizontal-overflow guards on `html`, `body` and `main` use `overflow-x: clip`, never `hidden`: `hidden` on both
  `html` and `body` turns `body` into a scroll container and silently breaks every `position: sticky` (the navbar).
- The base layer gives `cursor: pointer` back to enabled buttons, `[role=button]`, `summary`, `select` and labels
  wrapping an enabled checkbox or radio (Tailwind v4's preflight removes it). Don't remove it.
- Modals lock scroll with `overflow: hidden` on `<html>`, never on `<body>` (same sticky breakage). The lock is
  counted across open modals: the first saves the overflow, the last restores it.
- Everything inside `#main-content` gets `scroll-margin-top: 68px` (the navbar's height) so focus, anchors and
  "skip to content" land below the sticky navbar. Not `scroll-padding-top` on `html`: the navbar's own links sit in
  that band and tabbing through them scrolls the page. The rule has zero specificity, so a `scroll-mt-*` utility
  overrides it (wiki headings use `scroll-mt-24`).
- Sticky sidebars taller than the viewport need `max-h-[calc(100vh-7rem)] overflow-y-auto` (see `WikiArticle`).

---

## 17. Adapting to a different brand

The system works with any brand color pair. To adapt:

1. Replace `primary` (`#1A3C6E`) with the brand's main color. Generate the
   9-stop scale by lightening toward 50 and darkening toward 900.
2. Replace `accent` (`#F5A623`) with a warm complementary color (amber, coral,
   gold). Keep it high-energy — this is the highlight color.
3. Keep `surface` as a slightly off-white tinted toward the primary hue (e.g.
   a warm brand → `#FAFAF8`, a cool brand → `#F8FAFE`).
4. Keep `ink` values unchanged — they are neutral and work with any brand.
5. Keep the fonts. Fraunces + Source Sans 3 is the combination that produces
   the editorial feel. If licensing is a concern, Playfair Display + Lato is
   an acceptable substitute.

The architecture of the system (three-font stack, tinted shadows, off-white
surface, amber accent) is more important than the specific hex values.
