# palette-lab

[![CI](https://github.com/vovaddk/palette-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/vovaddk/palette-lab/actions/workflows/ci.yml)

Turn one or more brand colors into a full, accessible color system: perceptually even OKLCH scales, a tinted neutral
ramp, harmonized semantic colors, generated light and dark themes, a WCAG 2 + APCA contrast matrix, and design tokens
you can paste straight into CSS, Tailwind v4, SCSS or a W3C design-tokens pipeline.

**Live demo:** https://vovaddk.github.io/palette-lab/

![palette-lab: the focused scale as a strip of 11 steps with its lightness curve drawn across them](docs/screenshot.png)

## Features

- **Seeds in any format.** Hex, `rgb()`, `hsl()` or `oklch()`, or the color picker. Up to six seeds, each with a
  token name you choose.
- **11-step tonal scales (50–950)** generated in OKLCH. The seed lands exactly on its nearest step; three controls
  shape the rest: lightness curve, chroma taper and hue shift.
- **Honest gamut handling.** Every step is mapped into sRGB with the CSS Color 4 algorithm. Steps the mapping visibly
  changed are flagged, and steps whose requested color fits Display P3 are marked `P3`.
- **Generated neutrals and semantics.** A gray ramp faintly tinted by the primary hue, plus success / warning / danger /
  info scales that follow the primary's chroma and lean (at most 8°) toward its hue.
- **Light and dark themes, both generated.** Roles such as `canvas`, `surface`, `fg`, `fg-muted`, `border-strong`,
  `<seed>`, `on-<seed>`, `<seed>-subtle` and `<seed>-fg` are resolved from the scales with contrast minimums enforced.
  Dark mode is derived from light mode, not hand-picked (see below).
- **Contrast matrix.** Every text step on every background step, as a WCAG 2 ratio or APCA Lc, with AA / AAA / large
  text grades. Selecting a cell shows the pair rendered, both metrics, and the nearest step that would pass.
- **Live preview.** A small invoicing UI (nav, alerts, card, buttons, form, table) built only from the generated roles,
  with a light/dark toggle and an audit of every role pairing it renders.
- **Color-vision simulation** of the preview: protanopia, deuteranopia, tritanopia (Machado et al. 2009) and
  achromatopsia.
- **Export** as CSS custom properties, a Tailwind v4 `@theme` block, W3C design tokens JSON (DTCG 2025.10 color
  objects with alias references) or SCSS, in OKLCH or hex. Copy or download.
- **Shareable state.** The whole palette lives in the URL; recent palettes are kept in `localStorage`.
- **Accessible tool.** Keyboard-operable throughout (arrow keys in the matrix and export tabs), visible focus,
  screen-reader labels and announcements, responsive down to phones, and `prefers-reduced-motion` respected.

![Dark preview with the role audit](docs/preview-dark.png)

![Contrast matrix: every text step on every background step with its WCAG 2 ratio and pass level, and the selected pair scored in WCAG 2 and APCA](docs/contrast.png)

## How the scale is generated

1. **Base curve.** Lightness runs from `L 0.985` (step 50) to `L 0.20` (step 950). Step names are treated as
   positions on a 0–1000 axis, eased with an exponent of `2^ease` (the *Lightness curve* slider).
2. **Anchor the seed.** The seed claims the step whose base lightness is closest to its own. The curve on each side is
   rescaled linearly so that step equals the seed exactly. Rescaling keeps the eased shape and strict monotonicity.
3. **Chroma.** Each step gets the seed's chroma, reduced by `taper × distance²`, where distance is how far the step is
   from the seed step (normalized to 0–1). Light and dark ends get calmer, as real tints and shades do.
4. **Hue.** The hue rotates linearly by the *Hue shift* amount between steps 50 and 950, pivoting on the seed, so the
   seed keeps its hue.
5. **Gamut mapping.** Each target is mapped into sRGB by the CSS Color 4 method: binary-search chroma at fixed
   lightness and hue until the clipped color is within ΔEOK 0.02 (one just-noticeable difference) of the target.

Because OKLCH is perceptually uniform, equal steps in `L` look like equal steps, unlike HSL, where a yellow and a blue
at "50% lightness" look nothing alike.

### How dark mode is derived

Light mode uses fixed step conventions (for example `canvas` = neutral-100, `fg` = neutral-900, solid fills = 600).
Dark mode is computed from it:

- `canvas` mirrors to the other end of the neutral scale.
- Every other role keeps its OKLCH lightness distance from its base role (the canvas, or the surface for borders), with
  the direction flipped, so dark text becomes light text. Surfaces stay lighter than the canvas in both modes because
  elevation reads as "closer to the light".
- Contrast minimums are then re-enforced in the new mode: `fg` 7:1, `fg-muted` and `<seed>-fg` 4.5:1, borders and
  solid fills 3:1 against their background. A solid fill also moves to the nearest step where its `on-` text reaches
  4.5:1.

## Stack, and why

| Choice | Why |
| --- | --- |
| **React 19 + Vite 8** | Fast dev loop, a static build that deploys to GitHub Pages as-is. |
| **TypeScript 6 (strict)** | The latest line that `typescript-eslint` supports for type-aware linting (TypeScript 7 is not supported yet). |
| **Own color math, no culori** | The math needed (sRGB ⇄ OKLab ⇄ OKLCH, P3 gamut test, CSS gamut mapping, WCAG, APCA, CVD) is under 500 lines. Writing it keeps the bundle small, keeps every formula visible and tested, and makes the gamut and contrast behavior explicit rather than a library default. |
| **Vitest 5** | Shares Vite's config and transforms; the engine tests run in Node in well under a second. |
| **ESLint 10 flat config** | `typescript-eslint` strict type-checked rules plus React Hooks and React Refresh. |
| **Plain CSS** | One stylesheet with custom properties. The preview is themed by injecting the generated roles as variables. |
| **Bricolage Grotesque + Instrument Sans** | Self-hosted through Fontsource: a condensed display face for step numerals, a neutral UI face with tabular figures. |

The tool's own chrome is deliberately achromatic. Colored UI around a palette biases how its colors are judged
(simultaneous contrast), so the only accent is your generated primary role.

## Architecture

```
src/
  color/      pure color engine, no React
    convert.ts    sRGB ⇄ linear ⇄ OKLab ⇄ OKLCH, Display P3, HSL, hex
    parse.ts      hex / rgb() / hsl() / oklch() input parsing
    gamut.ts      sRGB and P3 gamut tests, ΔEOK, CSS Color 4 gamut mapping
    contrast.ts   WCAG 2 ratio and grades, APCA 0.0.98G-4g, nearest passing step
    cvd.ts        color-vision deficiency matrices and simulation
    scale.ts      11-step scale generation
    format.ts     oklch() formatting and rounding
  tokens/     design-token layer, no React
    palette.ts    seeds → brand, neutral and semantic scales
    theme.ts      light/dark role resolution and audit
    export.ts     CSS, Tailwind v4, DTCG JSON and SCSS exporters
  state/      persistence, no React
    url.ts        state ⇄ query string
    recent.ts     recent palettes in localStorage
  ui/         React components and hooks
  App.tsx     layout
```

Data flows one way: URL or recent entry → `AppState` (seeds + options) → `buildPalette` → `resolveTheme` (light,
dark) → views and exporters. Everything outside `ui/` and `App.tsx` is plain TypeScript and unit-tested.

## Getting started

Requires Node 24.

```bash
npm install
npm run dev
```

Then open http://localhost:5173/palette-lab/.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server. |
| `npm run build` | Type-check and build to `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run lint` | ESLint (flat config, type-aware). |
| `npm run typecheck` | `tsc -b` across app and config projects. |
| `npm test` | Run the Vitest suite once. |
| `npm run test:watch` | Vitest in watch mode. |

## Testing

The engine is covered by unit tests in `src/**/*.test.ts`:

- **Conversions:** sRGB primaries, white, black and mid-gray against published OKLCH reference values; hex → OKLCH →
  hex round trips are lossless.
- **Parsing:** every supported input syntax, and rejection of malformed or out-of-range input.
- **Gamut:** in-gamut colors untouched; out-of-gamut colors land inside sRGB with lightness and hue held and chroma as
  high as sRGB allows; a P3-only green is classified correctly.
- **WCAG:** known pairs (`#000`/`#fff` = 21:1, `#767676` on white = 4.54:1, `#777` = 4.48:1) and no rounding up at
  thresholds.
- **APCA:** reference values from the apca-w3 suite (`#000` on `#fff` = Lc 106.04, `#fff` on `#000` = −107.88,
  `#888`/`#fff`, `#aaa`/`#000`).
- **Scales:** strictly decreasing lightness for many seeds under extreme option sets, exact seed placement, chroma
  taper and hue shift behavior.
- **Themes:** contrast minimums hold in both modes; dark mode inverts lightness around the canvas.
- **Exporters:** snapshot tests for all four formats; DTCG aliases all resolve.
- **State:** URL encode/decode round trip, validation, clamping, and renaming of duplicate or reserved seed names;
  recent-list dedupe, cap, corrupt-data handling and blocked-storage fallback.

## Roadmap

- Export wide-gamut values: emit the requested OKLCH for P3 screens with the sRGB-mapped value as a fallback.
- Let APCA drive role resolution as an option (today dark mode is enforced with WCAG 2 and APCA is reported).
- Browser-level tests (Playwright) for keyboard flows in the matrix and the export tabs.
- Import an existing scale (for example a Tailwind palette) to audit it rather than generate a new one.

## License

[MIT](LICENSE) © 2026 Vova Dudnyk
