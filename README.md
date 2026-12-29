# Pulse — service overview

With Node.js 22+ installed, run `node server.js` and open http://127.0.0.1:3000. No install, environment variables or external calls are needed. Run tests with `node --test dashboard.test.js`.

Start with search. Its error rate reached 2.70% on Oct 24–30 versus 0.84% on Oct 17–23. Inspect the service and narrow the dates to see the request volume and number of failures involved. The data alone cannot explain the cause.

## How it works

The Node HTTP server serves the page and GET /api/usage. The browser filters the 239 cleaned records locally. Dates are inclusive. Search narrows only the table. Selecting a service updates everything. Reset restores the full snapshot.

Error rate is total errors divided by total requests. The table ranks increases first. The alert highlights the largest rise of at least 0.25 percentage points, an illustrative threshold. The last seven days are compared with the previous seven. Shorter ranges use two equal windows ending on the selected end date, dropping the oldest day for odd lengths. Incomplete comparisons are suppressed. Each sparkline has its own vertical scale.

## Data decisions

[Original October snapshot](https://hiring.id8devhub.com/datasets/service-usage.json) is included unchanged for reproducibility.

- Count the identical Oct 12 payments-api record once.
- Exclude the Oct 19 Payments-API record because a canonical payments-api row already exists. web-gateway is absent that day. There is insufficient evidence to reassign the row. Totals include observed records only.
- Keep requests and errors when p95_ms is null (Oct 5 and 15) or cost_usd is negative (Oct 9). Neither field contributes to the dashboard.

## What I would change

For recurring imports, replace the snapshot-specific exclusion with an ingestion report that sends conflicting service days to the data owner for review and generates coverage notes from each new file.
