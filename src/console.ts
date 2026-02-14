/**
 * Console output formatter
 */

import { AnalysisResults } from './types';

export function printConsoleReport(results: AnalysisResults): void {
  console.log('\n' + '='.repeat(100));
  console.log('k6 CSV Report Analysis');
  console.log('='.repeat(100));
  
  // Sort by fail rate (descending)
  const sortedEndpoints = Object.keys(results).sort(
    (a, b) => results[b].failRatePercent - results[a].failRatePercent
  );
  
  for (const endpoint of sortedEndpoints) {
    const stats = results[endpoint];
    console.log(`\n📍 ${endpoint}`);
    console.log(`   Requests: ${stats.count} | Failed: ${stats.failed} (${stats.failRatePercent}%)`);
    console.log(`   Latency: Mean=${stats.meanMs}ms | Median=${stats.medianMs}ms | P95=${stats.p95Ms}ms | P99=${stats.p99Ms}ms`);
    console.log(`   Range: ${stats.minMs}ms - ${stats.maxMs}ms | StdDev: ${stats.stdDev}ms`);
  }
  
  console.log('\n' + '='.repeat(100));
}
