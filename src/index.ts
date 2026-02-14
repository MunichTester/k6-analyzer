#!/usr/bin/env node

/**
 * k6 CSV Analyzer - CLI Entry Point
 * 
 * Usage: k6-analyzer <csv-file> [options]
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, basename } from 'path';
import { parseK6CSV } from './parser';
import { analyzeMetrics } from './analyzer';
import { printConsoleReport } from './console';
import { generateHTMLReport } from './report';

interface CliOptions {
  output?: string;
  consoleOnly: boolean;
  autoOpen: boolean;
  help: boolean;
}

function parseArgs(args: string[]): { filepath: string | null; options: CliOptions } {
  let filepath: string | null = null;
  const options: CliOptions = {
    consoleOnly: false,
    autoOpen: false,
    help: false
  };
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '-o' || arg === '--output') {
      options.output = args[++i];
    } else if (arg === '--console') {
      options.consoleOnly = true;
    } else if (arg === '--open') {
      options.autoOpen = true;
    } else if (!filepath && !arg.startsWith('-')) {
      filepath = arg;
    }
  }
  
  return { filepath, options };
}

function printHelp(): void {
  console.log(`
k6-analyzer - Analyze k6 CSV performance reports

Usage:
  k6-analyzer <csv-file> [options]

Options:
  -o, --output <path>    Output HTML file path (default: k6_report.html)
  --console              Print console report only (no HTML)
  --open                 Auto-open HTML report in browser
  -h, --help             Show this help

Examples:
  k6-analyzer results.csv
  k6-analyzer results.csv -o my_report.html --open
  k6-analyzer results.csv --console
`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const { filepath, options } = parseArgs(args);
  
  if (options.help || !filepath) {
    printHelp();
    process.exit(filepath ? 0 : 1);
  }
  
  // Check file exists
  const fullPath = resolve(filepath);
  if (!existsSync(fullPath)) {
    console.error(`❌ Error: File not found: ${filepath}`);
    process.exit(1);
  }
  
  console.log(`📁 Reading: ${filepath}`);
  
  try {
    // Parse CSV
    const records = await parseK6CSV(fullPath);
    console.log(`📊 Loaded ${records.length} records`);
    
    // Analyze
    const results = analyzeMetrics(records);
    const endpointCount = Object.keys(results).length;
    console.log(`🔍 Found ${endpointCount} unique endpoints`);
    
    // Print console report
    printConsoleReport(results);
    
    // Generate HTML if requested
    if (!options.consoleOnly) {
      const outputPath = options.output || 'k6_report.html';
      const html = generateHTMLReport(results, basename(filepath));
      writeFileSync(outputPath, html, 'utf-8');
      
      console.log(`\n✅ HTML Report saved: ${outputPath}`);
      console.log(`🌐 Open in browser: file://${resolve(outputPath)}`);
      
      // Auto-open if requested
      if (options.autoOpen) {
        const { exec } = await import('child_process');
        const url = `file://${resolve(outputPath)}`;
        
        // Try different commands based on platform
        const cmd = process.platform === 'darwin' ? 'open' 
          : process.platform === 'win32' ? 'start'
          : 'xdg-open';
        
        exec(`${cmd} "${url}"`, (err) => {
          if (err) {
            console.log(`Could not auto-open. Please open manually: ${url}`);
          } else {
            console.log('🚀 Opening in browser...');
          }
        });
      }
    }
  } catch (error) {
    console.error('❌ Error:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

main();
