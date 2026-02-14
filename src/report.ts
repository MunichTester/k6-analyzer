/**
 * HTML Report Generator
 */

import { AnalysisResults, EndpointStats } from './types';

export function generateHTMLReport(
  results: AnalysisResults,
  csvFilename: string
): string {
  const endpoints = Object.keys(results);
  const stats = endpoints.map(e => results[e]);
  
  const meanLatencies = stats.map(s => s.meanMs);
  const p95Latencies = stats.map(s => s.p95Ms);
  const failRates = stats.map(s => s.failRatePercent);
  const counts = stats.map(s => s.count);
  
  const totalRequests = counts.reduce((a, b) => a + b, 0);
  const avgFailRate = failRates.length > 0 
    ? failRates.reduce((a, b) => a + b, 0) / failRates.length 
    : 0;
  const avgLatency = meanLatencies.length > 0
    ? meanLatencies.reduce((a, b) => a + b, 0) / meanLatencies.length
    : 0;
  
  // Sort by fail rate for table
  const sortedEndpoints = [...endpoints].sort(
    (a, b) => results[b].failRatePercent - results[a].failRatePercent
  );
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>k6 Report - ${escapeHtml(csvFilename)}</title>
    <script src="https://cdn.plot.ly/plotly-2.27.0.min.js"></script>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 1400px;
            margin: 0 auto;
            padding: 20px;
            background: #f5f5f5;
        }
        h1 {
            color: #333;
            border-bottom: 3px solid #7b68ee;
            padding-bottom: 10px;
        }
        .summary {
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin-top: 15px;
        }
        .stat-card {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 15px;
            border-radius: 8px;
            text-align: center;
        }
        .stat-card.error {
            background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
        }
        .stat-card.success {
            background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
        }
        .stat-value {
            font-size: 2em;
            font-weight: bold;
        }
        .stat-label {
            font-size: 0.9em;
            opacity: 0.9;
        }
        .chart-container {
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
            font-size: 0.9em;
        }
        th, td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #ddd;
        }
        th {
            background: #667eea;
            color: white;
            font-weight: 600;
            position: sticky;
            top: 0;
        }
        tr:hover {
            background: #f5f5f5;
        }
        .fail-rate-high {
            color: #e74c3c;
            font-weight: bold;
        }
        .fail-rate-medium {
            color: #f39c12;
            font-weight: bold;
        }
        .fail-rate-low {
            color: #27ae60;
        }
        .latency-high {
            background: #ffebee;
        }
        .latency-medium {
            background: #fff3e0;
        }
        .latency-low {
            background: #e8f5e9;
        }
        code {
            background: #f4f4f4;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 0.9em;
        }
        .timestamp {
            color: #666;
            font-size: 0.9em;
        }
    </style>
</head>
<body>
    <h1>🔥 k6 Performance Report</h1>
    <p class="timestamp">Generated: ${new Date().toISOString().slice(0, 19).replace('T', ' ')} | Source: ${escapeHtml(csvFilename)}</p>
    
    <div class="summary">
        <h2>📊 Summary</h2>
        <div class="summary-grid">
            <div class="stat-card">
                <div class="stat-value">${endpoints.length}</div>
                <div class="stat-label">Endpoints</div>
            </div>
            <div class="stat-card success">
                <div class="stat-value">${totalRequests}</div>
                <div class="stat-label">Total Requests</div>
            </div>
            <div class="stat-card ${avgFailRate > 5 ? 'error' : avgFailRate > 1 ? '' : 'success'}">
                <div class="stat-value">${avgFailRate.toFixed(1)}%</div>
                <div class="stat-label">Avg Fail Rate</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${Math.round(avgLatency)}ms</div>
                <div class="stat-label">Avg Latency</div>
            </div>
        </div>
    </div>

    <div class="chart-container">
        <h2>📈 Latency by Endpoint (Mean vs P95)</h2>
        <div id="latency-chart"></div>
    </div>

    <div class="chart-container">
        <h2>⚠️ Error Rate by Endpoint</h2>
        <div id="error-chart"></div>
    </div>

    <div class="chart-container">
        <h2>📋 Detailed Results</h2>
        <table>
            <thead>
                <tr>
                    <th>Endpoint</th>
                    <th>Requests</th>
                    <th>Mean (ms)</th>
                    <th>Median (ms)</th>
                    <th>P95 (ms)</th>
                    <th>P99 (ms)</th>
                    <th>Min (ms)</th>
                    <th>Max (ms)</th>
                    <th>Failed</th>
                    <th>Fail Rate</th>
                </tr>
            </thead>
            <tbody>
                ${generateTableRows(results, sortedEndpoints)}
            </tbody>
        </table>
    </div>

    <script>
        const endpoints = ${JSON.stringify(endpoints)};
        const meanLatencies = ${JSON.stringify(meanLatencies)};
        const p95Latencies = ${JSON.stringify(p95Latencies)};
        const failRates = ${JSON.stringify(failRates)};

        // Latency Chart
        Plotly.newPlot('latency-chart', [
            {
                x: endpoints,
                y: meanLatencies,
                name: 'Mean Latency',
                type: 'bar',
                marker: { color: '#667eea' }
            },
            {
                x: endpoints,
                y: p95Latencies,
                name: 'P95 Latency',
                type: 'bar',
                marker: { color: '#f093fb' }
            }
        ], {
            barmode: 'group',
            xaxis: { title: 'Endpoint', tickangle: -45 },
            yaxis: { title: 'Latency (ms)' },
            height: 400,
            margin: { b: 150 }
        });

        // Error Rate Chart
        Plotly.newPlot('error-chart', [
            {
                x: endpoints,
                y: failRates,
                type: 'bar',
                marker: {
                    color: failRates,
                    colorscale: [[0, '#27ae60'], [0.5, '#f39c12'], [1, '#e74c3c']],
                    showscale: true
                }
            }
        ], {
            xaxis: { title: 'Endpoint', tickangle: -45 },
            yaxis: { title: 'Fail Rate (%)', range: [0, Math.max(...failRates, 5) + 5] },
            height: 350,
            margin: { b: 150 }
        });
    </script>
</body>
</html>`;
}

function generateTableRows(results: AnalysisResults, sortedEndpoints: string[]): string {
  return sortedEndpoints.map(endpoint => {
    const stats = results[endpoint];
    
    const failClass = stats.failRatePercent < 1 ? 'fail-rate-low' 
      : stats.failRatePercent < 5 ? 'fail-rate-medium' 
      : 'fail-rate-high';
    
    const latencyClass = stats.meanMs < 200 ? 'latency-low' 
      : stats.meanMs < 500 ? 'latency-medium' 
      : 'latency-high';
    
    return `
                <tr class="${latencyClass}">
                    <td><code>${escapeHtml(endpoint)}</code></td>
                    <td>${stats.count}</td>
                    <td>${stats.meanMs}</td>
                    <td>${stats.medianMs}</td>
                    <td>${stats.p95Ms}</td>
                    <td>${stats.p99Ms}</td>
                    <td>${stats.minMs}</td>
                    <td>${stats.maxMs}</td>
                    <td>${stats.failed}</td>
                    <td class="${failClass}">${stats.failRatePercent}%</td>
                </tr>`;
  }).join('\n');
}

function escapeHtml(text: string): string {
  const div = { toString: () => text };
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
