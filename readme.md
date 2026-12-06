# Dansk Tilbudsjæger

[![Fetch store data](https://github.com/ANicon111/dansk-tilbudsjaeger/actions/workflows/fetch-data.yml/badge.svg)](https://github.com/ANicon111/dansk-tilbudsjaeger/actions/workflows/fetch-data.yml)
[![Deploy to GitHub Pages](https://github.com/ANicon111/dansk-tilbudsjaeger/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ANicon111/dansk-tilbudsjaeger/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A zero-dependency static web app and offline-capable PWA that aggregates, categorizes, and ranks weekly leaflet offers and local clearance deals from Danish grocery stores.

**Live site:** [anicon111.github.io/dansk-tilbudsjaeger](https://anicon111.github.io/dansk-tilbudsjaeger/)

## Supported Stores

| Chain | Leaflets | Local Clearance | Loyalty Card | Source |
| :--- | :---: | :---: | :--- | :--- |
| Netto, Bilka, Føtex | Yes | Yes | EAN-13 barcode | Direct API (Salling / Tjek) |
| Brugsen, SuperBrugsen & Kvickly, 365 discount | Yes | No | EAN-13 barcode (shared) | `data` branch + Tjek |
| Lidl | Yes | No | QR code (receipt toggle) | `data` branch |
| Rema 1000 | Yes | No | None | `data` branch |

Interface languages: `da`, `en`, `de`, `fr`, `nb`, `pl`, `ro`, `sv` (auto-detected from browser locale; product titles remain in Danish).

## Highlights

- **Value-based sorting**: Normalizes prices to SI units (`DKK / kg`, `DKK / l`, `DKK / piece`) and ranks offers by unit price, discount ratio, stock, availability, and whether the size is estimated (`~`).
- **Categorization and custom keywords**: Combines store categories with Danish keyword rules, plus quick-add custom overrides (`+` on any card) saved in `localStorage`.
- **Optional grouping**: Per-store category grouping (`groupProducts`, off by default) with single-row collapsed previews, lazy expansion, and independent state per brand.
- **Offline PWA and standalone mode**: Caches the app shell and product images via `sw.js` over `http`/`https`, while skipping PWA hooks so opening `index.html` over `file://` works cleanly.
- **Controls**: Search across all stores with comma-separated Danish keywords, switch stores with `ArrowLeft`/`ArrowRight` or horizontal swipes, and close overlays with `Escape`.
- **No tracking**: All settings, keywords, and cached offers stay in your browser's `localStorage`.

## Running Locally

- **Standalone**: Open `index.html` directly in your browser.
- **With PWA / service worker**: Serve the root folder over HTTP (for example `python3 -m http.server 8000`) and open `http://localhost:8000`.

## Self-Hosting (GitHub Pages)

1. Point the `raw.githubusercontent.com` URLs in `js/coop.js`, `js/lidl.js`, and `js/rema.js` to your repository (if forking).
2. Enable Actions under **Settings > Actions > General**.
3. Set **Settings > Pages > Source** to **GitHub Actions**.
4. Run **Fetch store data** once manually from the **Actions** tab to initialize the `data` branch (scheduled 3x daily to avoid browser CORS limits), then push to `main` or trigger **Deploy to GitHub Pages**.

## Disclaimer

Unofficial project, not affiliated with Salling Group, Coop, Lidl, Rema 1000, or Tjek. All product data and trademarks belong to their respective owners; prices and availability may differ in-store.

## License

[MIT](LICENSE) - Copyright (c) 2026 Nicon-Georgian Albu.