#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';

const APP_JSON_PATH = 'app.json';

function fail(message) {
  console.error(`bump-version: ${message}`);
  process.exit(1);
}

const step = process.argv[2] ?? 'patch';
const buildOnly = process.argv.includes('--build-only');

const appJson = JSON.parse(readFileSync(APP_JSON_PATH, 'utf8'));
const current = appJson.expo.version ?? '0.0.0';
const parts = String(current)
  .split('.')
  .map((p) => parseInt(p, 10) || 0);

if (parts.length !== 3) fail(`unexpected version format "${current}"`);

let nextVersion = current;
if (!buildOnly) {
  if (step === 'patch') parts[2] += 1;
  else if (step === 'minor') {
    parts[1] += 1;
    parts[2] = 0;
  } else if (step === 'major') {
    parts[0] += 1;
    parts[1] = 0;
    parts[2] = 0;
  } else if (/^\d+\.\d+\.\d+$/.test(step)) {
    parts[0] = parseInt(step.split('.')[0], 10);
    parts[1] = parseInt(step.split('.')[1], 10);
    parts[2] = parseInt(step.split('.')[2], 10);
  } else {
    fail(`unknown step "${step}" (expected patch, minor, major, or a.b.c)`);
  }
  nextVersion = parts.join('.');
}

const nextBuild = (appJson.expo.android?.versionCode ?? 0) + 1;

appJson.expo.version = nextVersion;
appJson.expo.android = { ...(appJson.expo.android ?? {}), versionCode: nextBuild };
writeFileSync(APP_JSON_PATH, `${JSON.stringify(appJson, null, 2)}\n`);

console.log(
  `bump-version: OK -> version=${nextVersion} versionCode=${nextBuild}${buildOnly ? ' (build-only)' : ''}`,
);
