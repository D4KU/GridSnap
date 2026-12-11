# GridSnap

[![Deploy](https://github.com/Kingson4Wu/GridSnap/actions/workflows/deploy.yml/badge.svg)](https://github.com/Kingson4Wu/GridSnap/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Split a photo into a grid for posting to Instagram and other social media. Supports 3×3, 2×2, panoramic strips, and more. Works directly in your mobile browser — no app install needed.

**Live demo:** https://kingson4wu.github.io/GridSnap/

<p align="center">
  <img src="docs/screenshots/home.jpg" width="45%" alt="Home screen" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/crop.jpg" width="45%" alt="Crop screen" />
</p>

---

## Features

- **8 crop layouts** — 1×1, 3×3, 2×2, 2×3, 1×2, 1×3, 1×4, plus an automatic 1×n strip
- **4 aspect ratios** — 1:1, 3:4, 4:5, 9:16
- **Rotate & mirror** — 90° CW / CCW, flip horizontally or vertically
- **Pinch-to-zoom & drag** to reposition the crop
- **1080px tiles** — matches Instagram's recommended resolution
- **Offline-ready PWA** — install to home screen, works without internet
- **Privacy-first** — everything runs in the browser; photos are never uploaded
- **Share** — share or save a branded QR card with iPhone, iPad, and Android installation instructions

---

## How to Use

### iOS (iPhone / iPad)

1. Open https://kingson4wu.github.io/GridSnap/ in **Safari**
2. Tap the Share button → **"Add to Home Screen"** to install (works offline)
3. Tap "Choose a photo" → choose a photo from your library
4. Choose a grid layout and aspect ratio
5. Pinch to zoom or drag to reposition; use the rotation buttons if needed
6. Tap the save button — choose "Save to Files" or "Save Image"

> Use Safari. Chrome/Firefox on iOS do not support PWA installation.

### Android

1. Open https://kingson4wu.github.io/GridSnap/ in **Chrome**
2. Tap the menu → **"Install app"** (or accept the banner)
3. Select an image, adjust the crop, then save. If system file sharing is unavailable, GridSnap downloads a JPEG for a single photo or a ZIP for multiple tiles.

### Desktop

Open in any browser. GridSnap downloads multiple tiles as a ZIP with numbered JPEGs in posting order.

---

## Grid Layouts

| Layout | Tiles | Best for |
|--------|-------|----------|
| 1×1    | 1     | Crop and resize a single photo |
| 3×3    | 9     | Classic 9-panel Instagram grid |
| 2×2    | 4     | 4-panel square grid |
| 2×3    | 6     | 6-panel portrait grid |
| 1×2    | 2     | Side-by-side panorama |
| 1×3    | 3     | Horizontal 3-tile strip |
| 1×4    | 4     | Horizontal 4-tile strip |
| 1×n    | auto  | Automatic strip — as many tiles as fit the photo |

**Aspect ratios per cell:** 1:1 · 3:4 · 4:5 · 9:16

### Automatic 1×n strip

The 1×n layout cuts the photo into as many tiles of the selected aspect ratio as
fit. When the photo width isn't a whole number of tiles, the leftover band is
placed across the whole strip by the **Split mode**:

| Mode | Photo placement |
|------|-----------------|
| Stretch | Widened horizontally to fill every whole tile (`ceil`) |
| Squeeze | Narrowed horizontally into one fewer whole tile (`floor`) |
| Left | Aligned left — the black band ends up on the right |
| Center | Centred — half the band at each end |
| Right | Aligned right — the black band ends up on the left |
| Clip | One tile dropped, so the photo is clipped on the right |

The preview shows the real result: the photo is drawn onto a black strip canvas
and placed/scaled according to the mode, so the leftover band is visible as
black pixels at the edge of the preview itself. Every grid cell stays the same
width, and the exported tiles contain exactly what the preview shows. Stretch
and Squeeze scale the photo horizontally only, so the full height is kept and no
band appears.

---

## Tips

- Set your aspect ratio before adjusting the crop — changing it resets the composition
- On Instagram, upload tiles in order; viewers swipe left to see the full image
- Use the rotate buttons (below the crop preview) to fix orientation, and the mirror buttons to flip the photo
- For panoramic photos, pick **1×n** to split the whole width into the maximum number of tiles

---

## Development

Use Node.js 24 and pnpm 10.33.0 (pinned in `package.json`).

```bash
git clone https://github.com/Kingson4Wu/GridSnap.git
cd GridSnap
pnpm install --frozen-lockfile
pnpm run dev
```

Open `http://localhost:5173/GridSnap/`.

Run `pnpm exec playwright install chromium` before running E2E tests or regenerating icons with `pnpm run generate:icons`.

| Command | Description |
|---------|-------------|
| `pnpm run dev` | Start dev server with HMR |
| `pnpm test` | Run unit tests (Vitest) |
| `pnpm run e2e` | Run E2E tests (Playwright) |
| `pnpm run build` | Production build |
| `pnpm run typecheck` | Type-check the app, tooling, and tests |
| `pnpm run lint` | Lint source files |

**Tech stack:** React 19 · TypeScript · Vite · Tailwind CSS · react-easy-crop · vite-plugin-pwa

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports and feature requests are welcome via [GitHub Issues](https://github.com/Kingson4Wu/GridSnap/issues).

---

## License

[MIT](LICENSE) © Kingson Wu
