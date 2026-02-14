/**
 * Analyzer for k6 metrics
 */

import { K6Record, AnalysisResults, EndpointStats } from './types';
import { parseTags } from './parser';

interface DurationAccumulator {
  durations: number[];
  failed: number;
  total: number;
}

export function analyzeMetrics(records: K6Record[]): AnalysisResults {
  const durationMap = new Map<string, DurationAccumulator>();
  
  // Collect durations and failures per endpoint
  for (const record of records) {
    const metricName = record.metric_name;
    
    // Extract endpoint info
    const { method, url } = extractEndpointInfo(record);
    const key = `${method} ${url}`;
    
    if (!durationMap.has(key)) {
      durationMap.set(key, { durations: [], failed: 0, total: 0 });
    }
    
    const acc = durationMap.get(key)!;
    
    if (metricName === 'http_req_duration') {
      const value = parseFloat(record.metric_value || '0');
      if (!isNaN(value)) {
        acc.durations.push(value);
      }
    } else if (metricName === 'http_req_failed') {
      const value = parseFloat(record.metric_value || '0');
      if (!isNaN(value)) {
        acc.failed += value;
        acc.total += 1;
      }
    }
  }
  
  // Calculate statistics
  const results: AnalysisResults = {};
  
  for (const [key, acc] of durationMap) {
    const stats = calculateStats(acc);
    results[key] = stats;
  }
  
  return results;
}

function extractEndpointInfo(record: K6Record): { method: string; url: string } {
  let url: string | undefined;
  let method = 'GET';
  
  // Try extra_tags first (most common in k6 CSV)
  const extraTags = parseTags(record.extra_tags || '');
  
  // Debug: log what we found
  if (extraTags.url) {
    url = extraTags.url;
  }
  if (extraTags.method) {
    method = extraTags.method;
  }
  
  // Fallback to tags column
  if (!url) {
    const tags = parseTags(record.tags || '');
    if (tags.url) url = tags.url;
    if (tags.method) method = tags.method;
  }
  
  // Fallback to name column (often contains full URL)
  if (!url && record.name) {
    if (record.name.startsWith('http')) {
      url = record.name;
    } else if (record.name.startsWith('/')) {
      url = record.name;
    }
  }
  
  // Fallback: check the 'url' column directly
  if (!url && record.url) {
    url = record.url;
  }
  
  // Final fallback
  if (!url) url = 'unknown';
  
  return { method, url };
}

function calculateStats(acc: DurationAccumulator): EndpointStats {
  const { durations, failed, total } = acc;
  const count = durations.length;
  
  // Calculate percentiles
  const sorted = [...durations].sort((a, b) => a - b);
  const p95Index = Math.floor(sorted.length * 0.95);
  const p99Index = Math.floor(sorted.length * 0.99);
  
  // Total requests (use duration count if no explicit failures tracked)
  const actualTotal = total > 0 ? total : count;
  const failRate = actualTotal > 0 ? (failed / actualTotal) * 100 : 0;
  
  if (count === 0) {
    return {
      count: 0,
      meanMs: 0,
      medianMs: 0,
      minMs: 0,
      maxMs: 0,
      p95Ms: 0,
      p99Ms: 0,
      stdDev: 0,
      failed: failed,
      total: actualTotal,
      failRatePercent: Math.round(failRate * 100) / 100
    };
  }
  
  const mean = durations.reduce((a, b) => a + b, 0) / count;
  const median = sorted[Math.floor(count / 2)];
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const p95 = sorted[p95Index] || sorted[sorted.length - 1];
  const p99 = sorted[p99Index] || sorted[sorted.length - 1];
  
  // Standard deviation
  const variance = durations.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / count;
  const stdDev = Math.sqrt(variance);
  
  return {
    count,
    meanMs: Math.round(mean * 100) / 100,
    medianMs: Math.round(median * 100) / 100,
    minMs: Math.round(min * 100) / 100,
    maxMs: Math.round(max * 100) / 100,
    p95Ms: Math.round(p95 * 100) / 100,
    p99Ms: Math.round(p99 * 100) / 100,
    stdDev: Math.round(stdDev * 100) / 100,
    failed: Math.floor(failed),
    total: Math.floor(actualTotal),
    failRatePercent: Math.round(failRate * 100) / 100
  };
}
