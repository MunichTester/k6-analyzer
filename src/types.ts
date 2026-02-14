/**
 * Types for k6 CSV analysis
 */

export interface K6Record {
  metric_name: string;
  timestamp: string;
  metric_value: string;
  extra_tags: string;
  tags?: string;
  name?: string;
  method?: string;
  url?: string;
  status?: string;
  [key: string]: string | undefined;
}

export interface EndpointStats {
  count: number;
  meanMs: number;
  medianMs: number;
  minMs: number;
  maxMs: number;
  p95Ms: number;
  p99Ms: number;
  stdDev: number;
  failed: number;
  total: number;
  failRatePercent: number;
}

export interface AnalysisResults {
  [endpoint: string]: EndpointStats;
}

export interface ParseOptions {
  consoleOnly?: boolean;
  outputPath?: string;
  autoOpen?: boolean;
}
