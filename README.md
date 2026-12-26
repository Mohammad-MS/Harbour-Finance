# Harbour

![Tests](https://github.com/Mohammad-MS/harbour-finance/actions/workflows/ci.yml/badge.svg)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-3c873a)
![License](https://img.shields.io/badge/license-MIT-24364b)

Harbour is a privacy-first personal finance dashboard that brings monthly budgeting and asset tracking into one calm workspace. It tracks **any cryptocurrency or digital token**, USD-listed ETFs, and 24k physical gold; compares planned spending with reviewed bank transactions; and estimates how much room remains to invest after bills and reserves.

![Harbour overview in the Stone look, showing total portfolio, monthly spending, room to invest, market chart, and asset allocation](./docs/screenshots/overview-stone.png)

### Make it look like you

Pick one of eight ready-made looks from the palette button or **Settings**, or change the colours, backdrop, glass, corners and animations and save the result as your own style.

![Harbour settings with eight ready-made looks, saved styles, and controls for colours, backdrop, glass, and corners](./docs/screenshots/looks.png)

| Midnight | Paper |
| --- | --- |
| ![Harbour overview in the Midnight look](./docs/screenshots/overview-midnight.png) | ![Harbour overview in the light Paper look](./docs/screenshots/overview-paper.png) |

<details>
<summary>Monthly budget, with planned investments tracked separately from spending</summary>

![Harbour monthly budget comparing planned and actual spending by category with an Investments row](./docs/screenshots/budget-stone.png)

</details>

## Why I built it

Personal finance often gets split across budgeting apps, exchange dashboards, brokerage accounts, and spreadsheets. Harbour explores a simpler workflow: make a monthly plan, reconcile it against real transactions, then view the remaining investment capacity beside the assets it may fund.

The app is deliberately local-first. Holdings, budgets, and approved transactions remain in browser storage. Bank statements are parsed in the browser and require a review step before any transaction changes the budget.

## Highlights

- **Every kind of digital asset:** Bitcoin, Ethereum, stablecoins, altcoins, and other tokens are priced live from any CoinGecko listing. Anything without a public feed, such as private tokens, presale allocations, or NFTs, can be tracked with a manual price. The four starter coins in a new workspace are examples, not a limit.
- One portfolio for digital assets, USD-listed ETFs, and 24k physical gold by the gram
- Eight ready-made looks plus custom saved styles, with text colours that adjust to stay readable, and asset logos
- AED and USD display modes with an editable AED/USD planning rate
- Live quote timestamps, stale-data labels, manual quote overrides, and partial-total handling when a feed fails
- Monthly take-home income, category budgets, reserves, actual spending, and an investment-runway forecast
- Planned monthly investing, tracked against recorded investment contributions and kept separate from spending
- CSV column mapping plus local PDF and screenshot extraction with PDF.js and Tesseract.js
- Import review, transaction correction, debit/credit classification, and duplicate detection
- Local JSON backup and restore, CSV export, responsive layouts, and keyboard-accessible forms
- WebMCP tools for reading a financial summary and opening the statement-review workflow

## Technical decisions

Harbour uses vanilla JavaScript and CSS with Vite rather than a UI framework. That keeps the state model and calculations visible, makes the app easy to inspect, and keeps the production runtime small apart from the optional local OCR assets.

The local Node server acts as a narrow market-data proxy. It validates symbols, rejects non-local callers, normalizes provider responses, caches public quotes briefly, and never receives balances, quantities, budgets, or statement data.

The finance model distinguishes spending from income, refunds, transfers, and investment contributions:

```text
room to invest = planned income
               - actual net spending
               - unspent category budgets
               - cash and irregular-bill reserve
               - recorded investment contributions
```

This is a planning forecast rather than a bank-balance check or investment recommendation. Overspending reduces the result, while unused category budgets remain reserved until the plan is revised.

## Architecture

```text
Browser
├── portfolio and budget UI
├── localStorage persistence
├── PDF.js text extraction
├── Tesseract.js screenshot OCR
└── import review and validation
        │ public asset identifiers only
        ▼
Local Node server (127.0.0.1)
├── CoinGecko crypto quotes
├── Gold API spot price
└── Yahoo Finance ETF quotes and chart history
```

## Run locally

Requirements: Node.js 22.13 or newer.

```bash
npm install
node scripts/prepare-ocr.mjs
npm run dev
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). On Windows, `Start Harbour.cmd` launches the built version after the initial setup and build.

For a production build:

```bash
npm run build
npm start
```

## Use it on a phone

`npm run deploy` builds Harbour and publishes it to your own Cloudflare account (the tool needs Node.js 22.19 or newer). Open the link in Safari and choose **Share → Add to Home Screen** to install it with its own icon; it also opens without a connection, using the last saved prices.

Every device keeps its own records in its own browser storage. Nothing syncs, and the online copy only serves the app and answers price lookups. Use **Export full backup** and **Restore backup** to move records between devices.

## Appearance and Windows startup

Choose or create a look in Settings, or through the palette button in the header. Looks and saved styles are kept in the current browser and included in backups. The bundled fonts are covered by `src/fonts/OFL.txt`. The starter cryptocurrencies use locally bundled logos, and gold uses a gold-bar pictogram. Other assets keep letter placeholders.

On Windows, `scripts/start-at-login.ps1` runs the production server quietly and reuses an existing Harbour instance. It requires Node on PATH and a completed production build. Assign it to a Task Scheduler logon task to start Harbour automatically; cloning the repository does not register a task. The helper keeps running with the server so Task Scheduler can restart it after an unexpected exit.

Code updates preserve records when the same browser profile and local address are used. Financial records remain in browser storage and are not part of the repository.

## Test

```bash
npm test
```

The test suite covers portfolio valuation, gold conversion, category forecasting, refunds and transfers, CSV parsing, date ambiguity, duplicate detection, backup validation, currency-rounding behavior, planned investments, saved styles, and text contrast in every look. Synthetic PDF and screenshot fixtures contain no real account data.

## Privacy and data handling

- Plans, holdings, and approved transactions are stored in the browser's local storage.
- Statement extraction happens locally; original files are not retained or uploaded.
- Only public asset identifiers are sent to market-data providers, through the local server or your own Cloudflare deployment. If that lookup fails, the device asks the crypto or gold provider directly.
- A pending statement review exists only in memory and disappears on reload.
- Backups are readable, unencrypted JSON and should be stored privately.

The example workspace is isolated from personal records and is clearly labelled throughout the interface.

## Market-data notes

- Crypto quotes use the [CoinGecko simple price API](https://docs.coingecko.com/reference/simple-price).
- Gold uses [Gold API](https://gold-api.com/docs) pure-gold spot per troy ounce, divided by `31.1034768` to obtain a per-gram value. Retail premiums, making charges, and liquidation fees are excluded.
- ETF quotes and charts use Yahoo Finance's public chart endpoint. The feed can be delayed or unavailable; Harbour preserves and labels the last-known timestamp.
- Market charts show asset prices, not a backtest of the user's personal portfolio.

The budgeting workflow was informed by the [CFPB spending and budgeting guidance](https://www.consumerfinance.gov/archive/blog/budgeting-how-to-create-a-budget-and-stick-with-it/).

## Current limitations

- The app is device-local and has no account sync.
- OCR is English-only and statement layouts still require human review.
- ETF feed support is limited to USD listings unless the user enters a manual converted price.
- Holdings represent current positions rather than a full trading or tax-lot ledger.

## License

MIT © 2026 Mohammad Saleh
