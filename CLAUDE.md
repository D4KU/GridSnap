# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm run dev          # Dev server at http://localhost:5173/GridSnap/
pnpm test             # Unit tests (Vitest, run once)
pnpm run lint         # ESLint
pnpm run typecheck    # TypeScript checks for app, tooling, and tests
pnpm run build        # tsc + vite build → dist/
pnpm run e2e          # Playwright E2E (starts dev server automatically)

# Run a single unit test file
pnpm exec vitest run src/utils/shareApp.test.ts

# Run a single E2E test
pnpm exec playwright test e2e/grid-overlay.spec.ts
```

E2E tests run against the dev server locally and against `dist/` in CI (`PLAYWRIGHT_BASE_URL=http://localhost:4173/GridSnap/`).

## Architecture

**State ownership:** `App.tsx` owns all top-level state (`imageSrc`, `layout`, `ratio`, `rotation`, `flipX`/`flipY`, `splitMode`, `shareOpen`, `loading`, `error`). Crop state (`crop`, `zoom`, `cropPixels`) lives in `useCropState` and is reset whenever image/layout/ratio/rotation changes.

**Auto 1×n strip** (`src/utils/strip.ts`): the `auto: 'strip'` layout cuts the photo into `ceil(photoAspect / tileAspect)` whole tiles of the selected ratio. The photo is composed onto a black canvas exactly as wide as the whole strip (`renderStripCanvas`), and `splitMode` decides how it fills the strip: `stretch` scales the photo up horizontally into `ceil` tiles, `squeeze` scales it down horizontally into `floor` tiles, `left`/`center`/`right` keep the natural scale and align the photo to that edge (the band sits opposite for left/right), and `trim` (Clip) drops one tile and clips the photo. Stretch/Squeeze only change the width, so nothing is cropped vertically and no band appears. The preview feeds that composed canvas to react-easy-crop with `objectFit="contain"`, so the black band and the fill crop are real pixels the user crops; `CropArea` reports the tile count to `App` for the save label. Export re-composes the same canvas and slices `croppedAreaPixels` into equal columns, so preview and tiles always match. The overlay cells are equal (`repeat(n, 1fr)`); the band is never drawn as a thinner cell. `.crop-stage .reactEasyCrop_Image.reactEasyCrop_Contain` re-enables the max-width/max-height caps that the cover layout removes.

**Mirror** (`flipX`/`flipY`): the preview passes a custom `transform` to react-easy-crop — `translate(crop) scaleX(-1) rotate(rotation) scale(zoom)` — so the pan is applied *outside* the flip (dragging keeps following the pointer and toggling a mirror never shifts the framing). Export mirrors the rotated source canvas and re-maps the crop rect (`x' = width - x - w`), which matches that transform order.

**Grid overlay:** `react-easy-crop` doesn't expose its crop area position, so `CropArea.tsx` uses a `MutationObserver` + `ResizeObserver` + `rAF` loop to read the crop element's bounding rect from the DOM (`querySelector('[class*="CropArea"]')`) and position a CSS grid overlay on top. The overlay carries `data-testid="grid-overlay"` and is what E2E tests measure.

**Export pipeline** (`src/utils/canvasExport.ts`):
1. Load source image
2. If `rotation ≠ 0`, draw onto a rotated intermediate canvas (`rotateImageToCanvas`)
3. `computeCellSourceRegions` slices `cropPixels` into per-cell rects
4. All cells rendered and encoded as JPEG in parallel via `Promise.all`
5. Output is always 1080px wide; height derived from aspect ratio

**Save strategy** (`src/utils/saveToGallery.ts`): `navigator.share({ files })` on iOS Safari; anchor `<a download>` on Android/desktop.

**i18n** (`src/i18n.ts`): `navigator.language.startsWith('zh')` detected once at module load. All strings in the `t` object — no runtime switching.

**Share feature** (`src/utils/shareApp.ts` + `src/components/ShareSheet.tsx`): Shares the *app URL* (not image tiles). Platform URLs built by `buildShareUrl`. Copy uses Clipboard API with `textarea` + `execCommand` fallback.

## Key Conventions

- All utils in `src/utils/` are pure functions with no React dependencies — independently testable without rendering.
- Tailwind CSS only — no CSS files.
- TypeScript strict mode enforced (`noUnusedLocals`, `noUnusedParameters`, exhaustive switch guards with `never`).
- Grid buttons use `aria-label={layout.label}` (e.g. `"3×3"`) — E2E tests select them via `getByRole('button', { name: '3×3' })`.
