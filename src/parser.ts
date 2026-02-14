/**
 * CSV Parser for k6 output files
 */

import { createReadStream } from 'fs';
import csv from 'csv-parser';
import { K6Record } from './types';

export function parseK6CSV(filepath: string): Promise<K6Record[]> {
  return new Promise((resolve, reject) => {
    const records: K6Record[] = [];
    
    createReadStream(filepath)
      .pipe(csv())
      .on('data', (data: K6Record) => {
        records.push(data);
      })
      .on('end', () => {
        resolve(records);
      })
      .on('error', (err) => {
        reject(err);
      });
  });
}

export function parseTags(tagString: string): Record<string, string> {
  const tags: Record<string, string> = {};
  
  if (!tagString) return tags;
  
  // Handle k6 format: "url:https://api.example.com/users,method:GET,status:200"
  // Need to be careful with URLs containing colons
  const parts = tagString.split(',');
  
  for (const part of parts) {
    const colonIndex = part.indexOf(':');
    if (colonIndex > 0) {
      const key = part.substring(0, colonIndex).trim();
      const value = part.substring(colonIndex + 1).trim();
      tags[key] = value;
    } else {
      tags['raw'] = part.trim();
    }
  }
  
  return tags;
}
