#!/usr/bin/env node
import { appendFileSync } from 'node:fs';

let input = '';
for await (const chunk of process.stdin) {
  input += chunk;
}

function fail(message) {
  console.error(`report-eas-build: ${message}`);
  process.exit(1);
}

let parsed;
try {
  parsed = JSON.parse(input);
} catch {
  fail('no valid EAS build JSON on stdin');
}

const entry = Array.isArray(parsed) ? parsed[0] : parsed;
if (!entry || !entry.id) {
  fail('EAS build response did not include a build id');
}

const id = entry.id;
const status = entry.status ?? 'unknown';
const buildUrl =
  entry.buildsUrl ??
  entry.url ??
  `https://expo.dev/accounts/${entry.accountName ?? ''}/builds/${id}`;

const summary = `PROD EAS build started -> id: \`${id}\`, status: \`${status}\`, URL: ${buildUrl}`;
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
}
