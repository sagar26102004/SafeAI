# Service Usage Analytics Dashboard

A small full-stack dashboard for exploring daily usage across eight software services. It reads the supplied JSON file, cleans records in memory, exposes read-only analytics endpoints, and displays usage in a responsive React dashboard. The source dataset is never modified. No database, external API, hosting, or paid service is needed.

## Features

- Total and average daily request usage, most-used service, and first-to-last observed usage change.
- Daily request trend chart with date and service filters.
- Per-service totals, daily averages, usage share, and an observed-record trend indicator.
- Service search and data-based insights for spikes, declines, and concentrated usage.
- Loading, empty, and API error states.
- Express JSON API backed by the original local dataset.

## Tech stack

- React, Vite, and JavaScript
- Tailwind CSS and Recharts
- Lucide React icons
- Node.js and Express
- Node.js built-in test runner (`node:test`)

Use Node.js **20.19+** or **22.12+**. These versions satisfy the installed Vite toolchain.

## Architecture

The Express server reads `service-usage.json` from the repository root. Utility functions validate, normalize, deduplicate, filter, and aggregate records in memory for each request. Controllers return a consistent JSON envelope and routes expose read-only endpoints under `/api`.

The Vite development server serves the React application and proxies `/api` requests to Express at `127.0.0.1:3001`. The single `dev` script starts both processes with `concurrently`. Change `PORT` to select another API port, and update the Vite proxy target to match.

## Folder structure

```text
service-usage-dashboard/
|-- api/
|   |-- _handlers.js
|   |-- health.js
|   |-- services.js
|   |-- usage.js
|   `-- usage/summary.js
|-- backend/
|   |-- src/
|   |   |-- app.js
|   |   |-- server.js
|   |   |-- controllers/usageController.js
|   |   |-- routes/usageRoutes.js
|   |   `-- utils/{data.js,http.js}
|   `-- test/
|       |-- api.test.js
|       |-- data.test.js
|       `-- vercelHandlers.test.js
|-- frontend/
|   |-- src/components/
|   |-- src/App.jsx
|   |-- src/api.mjs
|   |-- src/utils.mjs
|   |-- test/dashboard.test.mjs
|   |-- index.html
|   `-- vite.config.mjs
|-- service-usage.json
|-- package.json
|-- package-lock.json
|-- vercel.json
|-- README.md
`-- .gitignore
```
## Installation and startup

Install the locked dependencies:

```bash
npm ci
```

Start the frontend and backend together:

```bash
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). Stop both processes with `Ctrl+C`. The backend listens on `http://localhost:3001` by default. Port 3001 avoids conflicts with services that commonly occupy port 3000.

## API

All successful responses use `{ "success": true, "data": ... }`. Errors use `{ "success": false, "error": { "code": ..., "message": ... } }`.

| Method and path | Purpose |
| --- | --- |
| `GET /api/health` | Server health status. |
| `GET /api/usage` | Cleaned records and count. |
| `GET /api/usage/summary` | Usage totals, error rate, average daily requests, and daily totals. |
| `GET /api/services` | Per-service usage and latency summary statistics. |

The data endpoints accept optional `service`, `startDate`, and `endDate` query parameters. Dates must be valid `YYYY-MM-DD` values; the date range is inclusive. Service matching ignores case and surrounding whitespace. A reversed date range or malformed filter returns HTTP 400.

Examples:

```text
GET http://localhost:3001/api/health
GET http://localhost:3001/api/usage?service=search&startDate=2026-10-01&endDate=2026-10-07
GET http://localhost:3001/api/usage/summary?startDate=2026-10-01&endDate=2026-10-30
GET http://localhost:3001/api/services?service=payments-api
```

## Dataset quality and cleaning

The original file has **241 rows** spanning **2026-10-01 through 2026-10-30**, with fields `date`, `service`, `region`, `requests`, `errors`, `p95_ms`, and `cost_usd`. It contains eight intended services and four regions.

Observed quality issues:

- One exact duplicate: `payments-api` on 2026-10-12.
- One service-label variant, `Payments-API`, on 2026-10-19. Lowercasing maps it to `payments-api`; its distinct usage values are retained.
- Two unavailable `p95_ms` values: one `media-resize` row and one `auth-api` row.
- One negative `cost_usd` value (`-130.28`) for `search` on 2026-10-09.
- `web-gateway` has no row for 2026-10-25. Other services have a record for every date in the range after duplicate removal.
- No invalid dates or invalid required request/error values were found in the supplied file.

Cleaning is in-memory and does not write to the source JSON:

- A record needs a real ISO date, non-empty service and region, and non-negative safe-integer `requests` and `errors`; otherwise the row is dropped.
- Service names are trimmed and lowercased. Region names are trimmed.
- Only exact duplicate cleaned records are removed. Records with the same date/service but different values are not assumed to be duplicates.
- Missing, negative, or otherwise invalid `p95_ms` and `cost_usd` values become `null`. Rows remain available for request and error calculations; unavailable cost values are omitted from cost sums.
- The supplied file cleans to **240 records** across eight canonical service names.

## Metric methodology

- **Total usage** is the sum of `requests` over the filtered records.
- **Average daily usage** is total requests divided by the distinct observed dataset dates in the selected date window. For a service missing a record on one of those dates, that date remains in the denominator.
- **Error rate** is total `errors` divided by total `requests` (the API returns a fraction).
- **Service usage share** is the service's request total divided by all services' request total in the selected date window.
- **Usage change** compares the first and last dates with recorded usage in the filtered records. The service table trend compares average observed usage in the first and second halves of that service's records.
- Automated insights flag the first day at least 1.8 times the selected period's median, a decline of at least 10% between the first and last quarter windows (for ranges with at least six observed days), or a service share of at least 35%. These are simple descriptive thresholds, not forecasts.
- The API includes `averageP95Ms`, which is the arithmetic mean of available daily p95 measurements. It is not a combined percentile across requests and should not be interpreted as one.

## Vercel deployment

The repository includes Vercel Functions for the same four read-only API routes. `vercel.json` builds the Vite app into `frontend/dist` and includes the root `service-usage.json` in each API function bundle. The frontend uses same-origin `/api` requests in production; the Vite proxy remains for local development.

In Vercel, keep **Root Directory** set to `./` and use the Vite framework preset. The build command and output directory are also declared in `vercel.json` as `npm run build:client` and `frontend/dist`. Use `npm ci` as the install command; no environment variables are required.

After importing the GitHub repository, redeploy and verify `/api/health` and the dashboard URL. The API handlers use the existing controller and cleaning utilities; they do not start a long-running Express listener in the serverless environment.
## Tests and build

Run backend and frontend utility/API tests:

```bash
npm test
```

Create a production frontend build:

```bash
npm run build:client
```

The tests use Node's built-in test runner. They cover validation and cleaning, aggregation, filters, API response/error behavior, frontend API paths, insight thresholds, and trend calculations. There is no automated graphical-browser or end-to-end test suite.

## Security and known limitations

- This is a read-only demonstration API. It has no authentication, write operations, database, or CORS configuration.
- The JSON file is synchronously read and cleaned for each API request. This is appropriate for the small supplied dataset, not a large or frequently updated data source.
- Missing service-day rows are not imputed in the chart; daily averages use the observed date range as described above.
- Trend and insight thresholds are intentionally simple and can be noisy on short ranges.
- Vite may emit a large JavaScript chunk advisory during production builds because Recharts is included in the frontend bundle.
