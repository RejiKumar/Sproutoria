#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const EXPECTED_PACKAGE = 'com.wondersprout.app';
const TARGET = 'android/app/google-services.json';

function fail(message) {
  console.error(`sync-google-services: ${message}`);
  process.exit(1);
}

const fromBase64 = process.env.GOOGLE_SERVICES_JSON_BASE64 ?? '';
const rootCopy = 'google-services.json';

let jsonText = '';
if (fromBase64) {
  const decoded = Buffer.from(fromBase64, 'base64').toString('utf8');
  if (!fromBase64.trim()) fail('GOOGLE_SERVICES_JSON_BASE64 decoded to nothing');
  jsonText = decoded;
} else if (existsSync(rootCopy)) {
  jsonText = readFileSync(rootCopy, 'utf8');
} else if (existsSync(TARGET)) {
  jsonText = readFileSync(TARGET, 'utf8');
} else {
  fail(
    `no source google-services.json (set GOOGLE_SERVICES_JSON_BASE64 or place a root google-services.json copy; looked for ${TARGET})`,
  );
}

let config;
try {
  config = JSON.parse(jsonText);
} catch {
  fail('google-services.json is not valid JSON');
}

const projectId = config.project_info?.project_id ?? '';
const client = Array.isArray(config.client) ? config.client[0] : undefined;
const packageName = client?.client_info?.android_client_info?.package_name ?? '';

if (!projectId) fail('google-services.json has no project_info.project_id');
if (packageName !== EXPECTED_PACKAGE) {
  fail(`package mismatch: expected "${EXPECTED_PACKAGE}" but found "${packageName}"`);
}

mkdirSync('android/app', { recursive: true });
writeFileSync(TARGET, `${jsonText.replace(/\s*$/, '')}\n`);

console.log(`sync-google-services: OK -> ${TARGET} (package=${packageName}, project=${projectId})`);
