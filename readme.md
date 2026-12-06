# Dansk Tilbudsjæger

A zero-dependency static web application and offline-capable PWA that aggregates, categorizes, and sorts weekly offers and local clearance deals from Danish grocery stores.

## Features
- **Stores**: Netto, Bilka, Føtex (leaflets + local clearance), Brugsen, SuperBrugsen & Kvickly, 365 discount, Lidl, and Rema 1000.
- **Languages**: Danish (`da`), English (`en`), German (`de`), French (`fr`), Romanian (`ro`), Swedish (`sv`), Norwegian Bokmål (`nb`), and Polish (`pl`) with automatic locale prefix detection.
- **Categorization & Custom Keywords**: Normalized cross-store category matching, specificity-sorted built-in keywords, and quick-add custom keyword overrides saved in `localStorage`.
- **Offline PWA & Standalone Support**: Works offline over `http`/`https` via `sw.js` while keeping all paths relative so opening `index.html` directly over `file://` works without errors.
- **Scheduled Data Fetching**: Consolidated GitHub Actions workflow (`.github/workflows/fetch-data.yml`) fetches Coop, Lidl, and Rema 1000 data 3 times daily with 3 retries, per-store isolation, and delete-on-failure semantics so failed feeds propagate cleanly to the frontend.

## Remaining Ideas
- Add additional Danish store integrations once target chains and endpoints are chosen.
- Enable `groupProducts` by default after verifying live categorization accuracy across weekly leaflets.