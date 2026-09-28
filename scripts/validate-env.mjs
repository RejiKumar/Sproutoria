#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { existsSync } from 'node:fs';

/**
 * Accepts either `qa`/`prod` positionally or the explicit `--env qa` form:
 *   npm run validate:env -- qa
 *   npm run validate:env -- --env qa
 */
function parseExpectedLabel(argv) {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--env' || arg === '-e') {
      return argv[i + 1] ?? null;
    }
    if (arg.startsWith('--env=')) {
      return arg.slice('--env='.length);
    }
    if (!arg.startsWith('-')) {
      return arg;
    }
  }
  return 'qa';
}

const EXPECTED_LABEL = parseExpectedLabel(process.argv.slice(2));

// There is exactly ONE Firebase backend for WonderSprout (the production project).
// Both qa and prod builds resolve to this same project id.
const FIREBASE_PROJECT_ID = 'wondersprout-759a5';

const REQUIREMENTS = [
  'apiKey',
  'authDomain',
  'projectId',
  'storageBucket',
  'messagingSenderId',
  'appId',
];

function parseEnvFiles() {
  let merged = {};
  for (const file of ['.env.example', '.env.local', '.env']) {
    if (!existsSync(file)) continue;
    const text = readFileSync(file, 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
      merged[key] = value;
    }
  }
  return merged;
}

function fail(message) {
  console.error(`validate-env: FAILED -> ${message}`);
  process.exitCode = 1;
}

const fromFiles = parseEnvFiles();
const values = { ...fromFiles, ...process.env };

if (EXPECTED_LABEL !== 'qa' && EXPECTED_LABEL !== 'prod') {
  fail(`invalid expected label "${EXPECTED_LABEL}" (must be qa or prod)`);
  process.exit(1);
}

const resolvedLabel = values.EXPO_PUBLIC_APP_ENV === 'prod' ? 'prod' : 'qa';

if (resolvedLabel !== EXPECTED_LABEL) {
  fail(
    `label mismatch: expected "${EXPECTED_LABEL}" but resolved EXPO_PUBLIC_APP_ENV "${values.EXPO_PUBLIC_APP_ENV ?? ''}" => "${resolvedLabel}"`,
  );
}

function envVar(field) {
  const snake = field.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase();
  return `EXPO_PUBLIC_FIREBASE_${snake}`;
}

for (const field of REQUIREMENTS) {
  const raw = values[envVar(field)];
  if (!raw || raw.startsWith('<')) {
    fail(`missing ${envVar(field)} for ${EXPECTED_LABEL}`);
  }
}

const resolvedProject = values.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '';
if (resolvedProject !== FIREBASE_PROJECT_ID) {
  fail(
    `project mismatch: expected "${FIREBASE_PROJECT_ID}" but found "${resolvedProject}" — WonderSprout has ONE Firebase backend (the production project) used by both qa and prod builds`,
  );
}

if (!process.exitCode) {
  console.log(
    `validate-env: OK -> label=${resolvedLabel} project=${resolvedProject} required fields present`,
  );
}
