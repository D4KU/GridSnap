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

- **7 crop layouts** — 1×1, 3×3, 2×2, 2×3, 1×2, 1×3, 1×4
- **4 aspect ratios** — 1:1, 3:4, 4:5, 9:16
- **Rotate** — 90° CW / CCW before cropping
- **Pinch-to-zoom & drag** to reposition the crop
- **1080px tiles** — matches Instagram's recommended resolution
- **Offline-ready PWA** — install to home screen, works without internet
- **Privacy-first** — everything runs in the browser; photos are never uploaded
- **Share** — save a branded QR card, copy the app link, or share it to X, WhatsApp, Telegram, or WeChat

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

**Aspect ratios per cell:** 1:1 · 3:4 · 4:5 · 9:16

---

## Tips

- Set your aspect ratio before adjusting the crop — changing it resets the composition
- On Instagram, upload tiles in order; viewers swipe left to see the full image
- Use the rotate buttons (below the crop preview) to fix orientation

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

Sample photo by [Luca Bravo](https://unsplash.com/photos/brown-house-near-body-of-water-zAjdgNXsMeg) on Unsplash.
