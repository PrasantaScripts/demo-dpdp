// Searches the built dist/index.html for anything that could reach a server
// or leak a secret, and prints every distinct match with some context.
// Usage: node smoke/scan-build.mjs [extra words to search for …]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const built = readFileSync(path.resolve(here, '../dist/index.html'), 'utf8');

function scan(label, pattern) {
  const distinct = new Map();
  for (const match of built.matchAll(pattern)) {
    const key = match[0];
    if (!distinct.has(key)) {
      const context = built.slice(Math.max(0, match.index - 70), match.index + key.length + 70).replace(/\s+/g, ' ');
      distinct.set(key, { count: 0, context });
    }
    distinct.get(key).count += 1;
  }
  let total = 0;
  for (const entry of distinct.values()) total += entry.count;
  console.log(`\n== ${label}: ${total} matches, ${distinct.size} distinct`);
  for (const [key, entry] of distinct) {
    console.log(`  [${entry.count}x] ${key.slice(0, 80)}\n        …${entry.context.slice(0, 200)}…`);
  }
}

const word = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');

scan('http:// and https://', /https?:\/\/[^\s"'`)<>\\]*/g);
scan('fetch(', /fetch\(/g);
scan('WebSocket', /WebSocket/g);
scan('XMLHttpRequest', /XMLHttpRequest/g);
scan('sendBeacon', /sendBeacon/g);
scan('localhost', /localhost/gi);
scan('VITE_', /VITE_/g);
scan('api_key', /api_key/gi);
scan('AKIA (AWS key id)', /AKIA[0-9A-Z]{4,}/g);
scan('private IP addresses', /\b(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|127\.0\.0\.1)\b/g);
scan('secret (word)', /secret/gi);
scan('token (word)', /token/gi);
scan('password (word)', /password/gi);

for (const extra of process.argv.slice(2)) scan(`"${extra}"`, word(extra));
