# Design System: Wanderly

> Status: approved direction, implementation in progress. Supersedes the earlier "Wayfound / Field Journal" draft (name kept as **Wanderly**).
> Skills used: `skills/design-taste-skill-pack` (style: **warm-modern**) and `skills/impeccable` (register: **product**).
> Scope: visual redesign only. No functional changes.

## 1. Concept

**Warm Modern, clean.** Sunlit cream and sand, ink-brown text, one clay accent. Friendly and composed, never cute. The old teal/orange gradient-and-glow look is gone.

Voice words: *sunlit, grounded, specific.*

Color strategy: **Restrained** (tinted neutrals + one clay accent, plus a pine green for success/positive states and region coding).

Dials: DESIGN_VARIANCE 4, MOTION_INTENSITY 3, VISUAL_DENSITY 5 (product register: calm and scannable).

## 2. Logo

**Mark: the Wanderly Waypoint.** A rounded map-pin silhouette in clay with a four-point compass star cut out of its center, and a thin "arrival ring" ellipse under the tip. Single flat color, no gradients, legible at 16px (the favicon drops the ring and sits on a clay rounded square).

| Asset | File | Use |
|---|---|---|
| Mark (clay) | `public/brand/wanderly-mark.svg` | App icon source |
| Favicon | `public/favicon.svg` | Browser tab (replaces the Vite logo) |
| Horizontal lockup | inline in Navbar + `public/brand/wanderly-logo.svg` | Navbar |
| Mark (SVG source) | `public/brand/wanderly-mark.svg` | Reusable mark |
| Apple/PWA icon | not yet | Needs a PNG export (follow-up) |

Wordmark: "Wanderly" in Young Serif, tight tracking. Never rotate, outline, add shadow or gradient. Clear space = the compass star's width.

## 3. Color (OKLCH, all pairs verified AA or better)

Neutrals are tinted toward warm hue ~60-85. No pure black or white anywhere.

| Token | Light | Dark | Notes |
|---|---|---|---|
| `--color-bg` | `oklch(0.962 0.014 82)` | `oklch(0.2 0.012 60)` | Page |
| `--color-surface` | `oklch(0.984 0.009 84)` | `oklch(0.245 0.014 60)` | Cards, panels |
| `--color-surface-sunken` | `oklch(0.935 0.018 80)` | `oklch(0.17 0.012 60)` | Inputs, wells |
| `--color-text-heading` | `oklch(0.2 0.02 55)` | `oklch(0.95 0.01 85)` | 16.3 / 15.6 on bg |
| `--color-text` | `oklch(0.28 0.02 60)` | `oklch(0.88 0.015 80)` | 13.1 / 12.7 on bg |
| `--color-text-muted` | `oklch(0.48 0.025 65)` | `oklch(0.7 0.02 70)` | 5.9 / 6.8 on bg |
| `--color-border` | `oklch(0.88 0.02 78)` | `oklch(0.34 0.015 60)` | Hairlines |
| `--color-primary` (clay) | `oklch(0.52 0.15 40)` | `oklch(0.74 0.13 48)` | Cream text on it: 5.65 / ink on it: 7.58 |
| `--color-primary-hover` | `oklch(0.46 0.14 38)` | `oklch(0.8 0.12 50)` | 7.31 / 9.40 |
| `--color-primary-text` | `oklch(0.48 0.14 38)` | `oklch(0.78 0.12 50)` | Links: 6.65 / 7.84 on surface |
| `--color-positive` (pine) | `oklch(0.45 0.08 150)` | `oklch(0.78 0.1 150)` | 6.39 / 9.43 |
| `--color-danger` | `oklch(0.5 0.16 25)` | `oklch(0.75 0.13 25)` | 6.22 / 6.89 |

Region coding (chips and card accents): Africa ochre, Americas pine, Asia lacquer red, Europe slate blue, Oceania sea green-blue, Antarctic glacier grey-blue. Always paired with a text label.

Weather tones are soft tinted fills (no gradients) with an SVG glyph and text label.

## 4. Typography

| Role | Family | Why |
|---|---|---|
| Display | **Young Serif** (400) | Warm, sturdy old-style serif; not on the skill's reflex-reject list. Headings, hero, big numerals. |
| UI / body | **Figtree** (400-700) | Friendly, highly legible humanist-geometric sans for all functional text. |

Replaces Fraunces + DM Sans (both on the reflex-reject list). Fixed rem scale for UI, fluid only for the page H1.

Scale (ratio ~1.25): 0.75 / 0.875 / 1 / 1.25 / 1.5 / 1.875 / 2.5-3.25 fluid. Body 16px / 1.6. Prose max 68ch. Tabular numerals on weather and population. Light-on-dark text gets +0.05 line-height.

## 5. Shape, space, depth

- 4px base spacing scale; vary rhythm between groups (tight inside, generous between).
- Radius: 8 / 12 / 16 / pill. Controls 10-12; cards 16. No rounded-everything.
- Depth from tonal change + warm-tinted shadows (brown, never black). Cards only where they signal grouping or action; no nested cards.
- No glow blobs, no glass blur, no side-stripe borders, no gradient text, no gradient buttons.

## 6. Motion

150-250 ms, `cubic-bezier(0.22, 1, 0.36, 1)` (ease-out-quint), transform/opacity only. Moments: card lift on hover, button press compression, pin pop, route fade-in. `prefers-reduced-motion` removes all of it except opacity.

## 7. Components (restyle only)

Navbar: solid surface bar, hairline border, logo lockup, clay underline on active link. Search: sunken well, clay focus ring. Filter chips: region dot + label. Country card: flag, serif name, quiet meta, pin button. Buttons: clay solid / outlined / ghost, 44px min. Weather card: tinted panel, large serif temperature, SVG glyph. Detail header: sand wash by region (no gradient), flag image. Facts: ruled definition list, not boxes. Trip planner and news: sunken inputs, hairline-separated results. Skeleton: warm shimmer. Error/empty: icon + plain copy + one action. Icons: inline SVG, 1.75px stroke, rounded caps, `currentColor`.

## 8. Accessibility

AA everywhere; visible 2px focus ring with offset; 44px targets; no color-only meaning; reduced-motion supported; both themes verified.

## 9. Implementation map

- Styles: `src/index.css` imports `src/styles/{tokens,base,shell,cards,detail,states}.css`. Tokens live in `tokens.css`.
- `src/components/Footer.jsx` (new, presentational) added to the app shell.
- `index.html`: fonts, title, theme-color, favicon.
- `src/components/BrandMark.jsx` (new, presentational) used by Navbar.
- `src/components/Icon.jsx` (new, presentational SVG set) replaces emoji in weather UI.
- No changes to API, hooks, routing, props or state.
