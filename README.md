# Service usage dashboard

A React dashboard for the supplied 30-day service usage data. It includes a small Node API, service and date filters, search by service or region, request and spend summaries, a usage trend, service health comparisons, and data quality notes.

## Run it

Requires Node.js 20.19+ or 22.12+. Install the pinned React and Vite dependencies once, then run the app:

```sh
npm install
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Vite serves the React page and proxies `/api` requests to the Node API on port 4174.

## Data and API

The supplied `service-usage.json` is stored in `data/` and served through `GET /api/usage`. The API accepts `from`, `to`, `service`, and `q` query parameters. `GET /api/services` returns the service list and available date range.

The dashboard is written in React and computes request totals, error rates, costs, and request weighted p95 averages from the source rows. The direction indicator compares the most recent seven calendar days in the selected range with the preceding seven days. A service is flagged when its error rate rises by at least 0.25 percentage points and reaches 0.75%, or when weighted p95 latency rises by at least 35% and reaches 500 ms. These are simple triage thresholds for this demo, not an SLO.

## Data cleanup

- Normalized service names to lowercase so `Payments-API` and `payments-api` share one filter and summary.
- Removed one exact repeated row to avoid counting it twice.
- Kept distinct rows that share a normalized service/date, including the two Payments API rows on October 19; their requests and errors are included in totals. The dashboard calls out this collision so it is visible.
- Kept rows with missing latency, but left them out of weighted p95 calculations.
- Excluded the negative cost from spend totals rather than presenting it as valid spend.
- Preserved the missing Web Gateway day as a gap when that service is selected.

The supplied records and metric values are retained in the project copy. The JSON is compacted, and the API normalizes it when the server starts.

## Project layout

```text
client/                 React app and its static assets
  App.jsx               Dashboard state and page layout
  main.jsx              React mount point
  index.html            Vite page shell
  public/styles.css     Dashboard styles
  components/           Trend chart, alerts, data notes, and tables
  lib/usage.js           Formatting and service health calculations
server/                 Node API and local dev launcher
  index.js              Usage API and data normalization
  start.js              Starts the API and Vite together
data/service-usage.json Supplied usage dataset
vite.config.js          Client root and API proxy
package.json            Scripts and dependencies
```

## Build notes

The core is the API and one page, with four decision metrics, a service filter, and a daily request trend. Date filtering, search, a worsening-service signal, and the data quality notes are included as useful extensions. I used Codex to inspect the supplied data, shape the API and dashboard, and document the cleanup decisions. Before submitting, review the code and make sure you can explain the choices in this README.

With more time, I would add focused tests for the data normalizer and the seven-day comparison thresholds, plus a downloadable filtered CSV for the operations lead.
