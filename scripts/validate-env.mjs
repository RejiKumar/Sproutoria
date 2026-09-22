#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { existsSync } from 'node:fs';

const EXPECTED_LABEL = process.argv[2] ?? 'qa';

const FIREBASE_PROJECTS = {
  qa: 'wondersprout-qa',
  prod: 'wondersprout-prod',
};

const REQUIREMENTS = {
  qa: ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'],
  prod: ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'],
};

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

for (const field of REQUIREMENTS[EXPECTED_LABEL]) {
  const raw = values[envVar(field)];
  if (!raw || raw.startsWith('<')) {
    fail(`missing ${envVar(field)} for ${EXPECTED_LABEL}`);
  }
}

const project = FIREBASE_PROJECTS[EXPECTED_LABEL];
const resolvedProject = values.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '';
if (resolvedLabel === EXPECTED_LABEL && resolvedProject !== project) {
  fail(
    `project mismatch: expected "${project}" but found "${resolvedProject}" — a ${EXPECTED_LABEL} build cannot carry other-environment values`,
  );
}

if (!process.exitCode) {
  console.log(
    `validate-env: OK -> label=${resolvedLabel} project=${resolvedProject || '(unset)'} required fields present`,
  );
}
