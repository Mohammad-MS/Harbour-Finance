# Harbour

![Tests](https://github.com/Mohammad-MS/harbour-finance/actions/workflows/ci.yml/badge.svg)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-3c873a)
![License](https://img.shields.io/badge/license-MIT-24364b)

Harbour is a privacy-first personal finance dashboard that brings monthly budgeting and asset tracking into one calm workspace. It tracks **any cryptocurrency or digital token**, USD-listed ETFs, and 24k physical gold; compares planned spending with reviewed bank transactions; and estimates how much room remains to invest after bills and reserves.

![Harbour overview in the Stone look, showing total portfolio, monthly spending, room to invest, market chart, and asset allocation](./docs/screenshots/overview-stone.png)

### Make it look like you

Pick one of eight ready-made looks from the palette button or **Settings**, or change the colours, backdrop, glass, corners and animations and save the result as your own style.

![Harbour settings with eight ready-made looks, saved styles, controls for colours, backdrop, glass, and corners, and the sync setup card](./docs/screenshots/looks.png)

| Midnight | Paper |
| --- | --- |
| ![Harbour overview in the Midnight look](./docs/screenshots/overview-midnight.png) | ![Harbour overview in the light Paper look](./docs/screenshots/overview-paper.png) |

<details>
<summary>Monthly budget, with planned investments tracked separately from spending</summary>

![Harbour monthly budget comparing planned and actual spending by category with an Investments row](./docs/screenshots/budget-stone.png)

</details>

## Why I built it

Personal finance often gets split across budgeting apps, exchange dashboards, brokerage accounts, and spreadsheets. Harbour explores a simpler workflow: make a monthly plan, reconcile it against real transactions, then view the remaining investment capacity beside the assets it may fund.

The app is deliberately local-first. Holdings, budgets, and approved transactions live in browser storage, with optional encrypted sync between your own devices. Bank statements are parsed in the browser and require a review step before any transaction changes the budget.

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
- Optional sync across phone and computers, encrypted on the device and unlocked with a 4-digit PIN
- Installable as an app on phone and desktop, and opens without a connection
- Local JSON backup and restore, CSV export, responsive layouts, and keyboard-accessible forms
- WebMCP tools for reading a financial summary and opening the statement-review workflow

## Technical decisions

Harbour uses vanilla JavaScript and CSS with Vite rather than a UI framework. That keeps the state model and calculations visible, makes the app easy to inspect, and keeps the production runtime small apart from the optional local OCR assets.

The server side is deliberately small: a local Node server, or a Cloudflare Worker for the online copy. Both act as a narrow market-data proxy that validates symbols, rejects other callers, normalizes provider responses, and never receives balances, quantities, budgets, or statement data in readable form. With sync on, the Worker also stores one encrypted copy of the records in a Durable Object.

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
├── import review and validation
└── sync: compress, encrypt, merge (online copy only)
        │ public asset identifiers, and encrypted records if sync is on
        ▼
Local Node server (127.0.0.1)  or  Cloudflare Worker
├── CoinGecko crypto quotes
├── Gold API spot price
├── Yahoo Finance ETF quotes and chart history
└── Durable Object: encrypted sync copy and PIN lockout (Worker only)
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

## Use it on your phone and other devices

`npm run deploy` builds Harbour and publishes it to your own Cloudflare account (the tool needs Node.js 22.19 or newer). On iPhone, open the link in Safari and choose **Share → Add to Home Screen**. On a computer, use **Install** in Chrome or Edge. It also opens without a connection, using the last saved prices. Sync is only available in this published version, not on the local server.

Every device keeps its own records in its own browser storage. To keep devices in step, turn on **Settings → Sync your devices** with a 4-digit PIN on the device with the newest records, then enter the PIN on the others (their records are replaced). Records are compressed and encrypted on the device before upload, and merged record by record; if two devices edit the same record before syncing, the one that syncs last wins.

Five wrong PINs lock new connections for 15 minutes, doubling each time up to a day. A 4-digit PIN stops strangers, not someone who can read your Cloudflare storage. One deployment holds one synced workspace.

Without sync, use **Export full backup** and **Restore backup** to move records between devices.

## Appearance and Windows startup

Choose or create a look in Settings, or through the palette button in the header. Looks and saved styles are kept in the current browser, included in backups, and synced when sync is on. The bundled fonts are covered by `src/fonts/OFL.txt`. The starter cryptocurrencies use locally bundled logos, and gold uses a gold-bar pictogram. Other assets keep letter placeholders.

On Windows, `scripts/start-at-login.ps1` runs the production server quietly and reuses an existing Harbour instance. It requires Node on PATH and a completed production build. Assign it to a Task Scheduler logon task to start Harbour automatically; cloning the repository does not register a task. The helper keeps running with the server so Task Scheduler can restart it after an unexpected exit.

Code updates preserve records when the same browser profile and local address are used. Financial records are never part of the repository.

## Test

```bash
npm test
```

The test suite covers portfolio valuation, gold conversion, category forecasting, refunds and transfers, CSV parsing, date ambiguity, duplicate detection, backup validation, currency-rounding behavior, planned investments, saved styles, text contrast in every look, online request checks, and sync merging, encryption, and PIN lockout. Synthetic PDF and screenshot fixtures contain no real account data.

## Privacy and data handling

- Plans, holdings, and approved transactions are stored in the browser's local storage.
- Sync is off until you turn it on. Records are then encrypted on the device, and your Cloudflare deployment stores only that encrypted copy. A 4-digit PIN is short, so anyone with access to that storage could crack it; protect your Cloudflare account.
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

- Sync is for one person: one workspace per deployment, no accounts, and the latest sync wins if two devices edit the same record.
- Sync runs only while Harbour is open.
- OCR is English-only and statement layouts still require human review.
- ETF feed support is limited to USD listings unless the user enters a manual converted price.
- Holdings represent current positions rather than a full trading or tax-lot ledger.

## License

MIT © 2026 Mohammad Saleh
