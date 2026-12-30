# FileSure — Indian Company Search

A clean, fast, client-side company registry search interface built for FileSure. Designed for CAs, lawyers, and business owners to search **600 Indian company records**, handle typos and former names gracefully, and quickly tell similarly named entities apart.

---

## Features

- **Unified search:** Search by registered company name, previous company name (`old_name`), or 21-character CIN (`company_number`).
- **Typo-tolerant fuzzy search:** Handles spelling mistakes, swapped adjacent letters (e.g. `Zeprhyus`, `Kaveirya`), missing/extra spaces (`blue peak`, `kaveriyatrading`), legal suffix abbreviations/typos (`Pvt Ltd`, `limted`), and joined+typo queries (`everlinefods`).
- **Homonym disambiguation:** Over half of the dataset shares duplicate names. Results display CIN (with one-click copy), legal entity type, state, status badge, incorporation date + age, paid-up capital (Indian `₹ Cr` / `₹ L` and exact `₹`), former names, and `Shared name · N records` indicators.
- **Match highlighting & badges:** Safely highlights matched tokens in `name`, `old_name`, and `CIN` with subtle `<mark>` styling and contextual labels (`Matched former name`, `Matched CIN`, `Close CIN match`, `Similar spelling`).
- **Combined faceted filters:** State and Company Status dropdowns work as a strict **AND** with the search query and display **live faceted counts**, active filter chips, and a one-click clear action.
- **Scenario-aware empty states:** Handles empty/whitespace input, filter conflicts (showing how many matches exist in other states/statuses), non-existent CINs (with expected CIN format help), symbol-only queries, long queries (capped at 120 chars), and close misses (`Did you mean …?`).
- **Responsive layout:** Works cleanly on both mobile (`390px`) and desktop (`1280px+`) with keyboard shortcut support (`/` to focus search).
- **Automated tests:** 29 unit and regression tests using Node's built-in test runner (`node:test`) with zero extra test dependencies.

---

## Tech Stack

- **React 19** — UI components & concurrent `useDeferredValue` responsiveness
- **Vite 6** — Dev server, static `?raw` CSV bundling, and production build
- **Tailwind CSS v4** — CSS-first styling and design tokens (`@theme`)
- **Lucide React** — Minimal UI icons
- **Node.js (`node:test`)** — Built-in automated test runner

---

## Getting Started

### Prerequisites

- **Node.js** v18+ (tested on Node v24.4.0)
- **npm** v9+

### Installation

```bash
git clone <your-repo-url>
cd FileSure
npm install
```

### Run Locally

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### Run Automated Tests

```bash
npm test
```

### Production Build & Preview

```bash
npm run build
npm run preview
```

The production-ready static output is generated in `dist/` and can be deployed directly to Vercel, Netlify, or GitHub Pages.

---

## Project Structure

```text
FileSure/
├── index.html
├── package.json
├── vite.config.js
├── tests/
│   └── search.test.js              # 29 automated tests against the 600-row CSV
└── src/
    ├── main.jsx                    # React entry point
    ├── index.css                   # Tailwind v4 theme tokens & select styling
    ├── App.jsx                     # Thin page composition
    ├── constants/
    │   └── company.js              # Status badge styles, sort options, page size
    ├── data/
    │   ├── companies.csv           # 600 fictional Indian company records (unchanged)
    │   └── companyRepository.js    # RFC-4180 CSV parser & pre-indexed singleton cache
    ├── hooks/
    │   └── useCompanySearch.js     # State, deferred query, filters, pagination
    ├── lib/
    │   ├── normalize.js            # Case folding, punctuation, Pvt/Ltd aliases, compact text
    │   ├── fuzzy.js                # Damerau-Levenshtein distance & typo thresholds
    │   ├── search.js               # Tiered scoring, facets, empty reasons, suggestions
    │   └── format.js               # INR (L/Cr), dates, age, truncation, safe highlights
    └── components/
        ├── layout/
        │   ├── Container.jsx
        │   ├── Header.jsx
        │   └── Footer.jsx
        ├── search/
        │   ├── SearchBar.jsx
        │   ├── QuickExamples.jsx
        │   ├── FilterBar.jsx
        │   └── ActiveFilters.jsx
        ├── companies/
        │   ├── CompanyList.jsx
        │   ├── CompanyCard.jsx
        │   ├── MatchBadge.jsx
        │   └── StatusBadge.jsx
        └── common/
            ├── EmptyState.jsx
            └── HighlightText.jsx
```

---

## Search Implementation

Because the dataset contains 600 rows (~55 KB), search runs **entirely client-side** with zero backend latency and zero external search library. All records are parsed and pre-indexed once on load.

### 1. Normalization (`src/lib/normalize.js`)
- Lowercases text, strips punctuation (e.g. `(India)` → `india`), collapses whitespace.
- Canonicalizes abbreviations and common suffix typos (`pvt` → `private`, `ltd` / `limted` → `limited`, `inda` → `india`) so `Everline Foods Pvt Ltd` matches `Everline Foods Private Limited`.
- Creates a compact no-space form so `"blue peak"` matches `Bluepeak` and `"kaveriyatrading"` matches `Kaveriya Trading`.

### 2. Fuzzy Matching (`src/lib/fuzzy.js`)
- Uses **Damerau-Levenshtein** (Optimal String Alignment) distance with early-exit pruning to handle insertions, deletions, substitutions, and adjacent transpositions.
- Thresholds are calibrated to the dataset (closest distinct brands are 3 edits apart): `0` edits for 1–2 chars, `1` edit for 3–5 chars, `2` edits for 6+ chars.

### 3. Tiered Ranking (`src/lib/search.js`)
Queries are scored across all records **before** applying filters so dropdown counts and filter-conflict empty states stay accurate:

1. Exact CIN (`1000`)
2. Exact normalized `name` (`980`)
3. Prefix CIN (`930`)
4. Exact core `name` ignoring `India`/suffix, with entity-type tie-breaker (`905–931`)
5. Compact space-insensitive exact match (`885`)
6. Substring CIN / prefix `name` (`855–870`)
7. Substring / compact `name` (`800–810`)
8. Multi-token exact / partial match (`750–882`)
9. Fuzzy name / joined-token typo match (`580–650`)
10. Fuzzy CIN fallback on long CIN-like queries only (`560–620`)

- **Former name offset:** `old_name` uses the same pipeline with a **`−35`** offset so exact current-name matches always outrank identical previous-name collisions.
- **Deterministic tie-breaker:** Status (`Active` → `Amalgamated` → `Under Liquidation` → `Strike Off`) → newest incorporation date → name (A–Z) → CIN (A–Z).
- **Input safety:** Queries are capped at `120` characters and `12` unique tokens to keep search sub-5ms even on very long pastes.

### Known Limitations & Scaling Path
- **No phonetic or semantic matching:** Sounds-like spellings 3+ edits away (e.g. `Caweriya`) or synonyms (`tech` → `Software`) are not matched.
- **State names inside the search box:** Not indexed as filters — use the State dropdown for jurisdiction filtering.
- **Scaling beyond this dataset:** A client-side linear scan is instant for 600 records (~1–3 ms). For 100k+ real MCA records, this would move behind a server-side search engine (e.g. PostgreSQL `pg_trgm`, Typesense, or Meilisearch).
