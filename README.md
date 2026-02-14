# k6 Analyzer

Analyze k6 CSV performance reports with TypeScript. Generates beautiful HTML reports with interactive charts.

## Features

- 📊 Parse k6 CSV output files
- 📈 Generate interactive HTML reports (Plotly.js charts)
- 📋 Console output for quick analysis
- 🎨 Color-coded results (red/yellow/green for latency/error rates)
- 🔍 Per-endpoint metrics: Mean, Median, P95, P99, Min, Max, StdDev
- ❌ Fail rate tracking per endpoint

## Installation

```bash
npm install
npm run build
```

## Usage

```bash
# Analyze and generate HTML report
npm start -- results.csv

# Or use the binary directly
./dist/index.js results.csv

# Console only (no HTML)
npm start -- results.csv --console

# Custom output path
npm start -- results.csv -o my_report.html

# Auto-open in browser
npm start -- results.csv --open
```

## Example Output

### Console
```
📍 POST https://api.example.com/orders
   Requests: 3 | Failed: 3 (100.0%)
   Latency: Mean=2300.43ms | Median=2300.5ms | P95=2450.8ms | P99=2450.8ms
   Range: 2150.0ms - 2450.8ms | StdDev: 150.4ms
```

### HTML Report
- Summary cards (endpoints, requests, fail rate, avg latency)
- Interactive latency charts (Mean vs P95)
- Error rate heatmap
- Sortable details table

## Development

```bash
npm run dev -- example.csv    # Run with ts-node
npm run build                  # Compile to dist/
npm run test                   # Run tests (when added)
```

## CSV Format

Compatible with k6 CSV output (via `--out csv=results.csv`). Expected columns:
- `metric_name` (e.g., `http_req_duration`, `http_req_failed`)
- `metric_value` (latency in ms or 0/1 for failed)
- `extra_tags` (contains url, method, status)

## License

MIT
