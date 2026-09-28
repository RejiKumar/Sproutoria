#!/usr/bin/env node
/**
 * security-audit.mjs — fail-closed secret scan for the WonderSprout repo.
 *
 * Scans every tracked file (plus untracked-but-not-ignored files) for
 * committed-credential patterns and exits non-zero when anything is found.
 * Deterministic, offline, CI-consumable (`npm run security:check`).
 *
 * Allowlisted paths:
 *   .env.example         (documented placeholder file, never real values)
 *
 * Content patterns cover: private-key blocks, service-account JSON,
 * keystore/keystore-adjacent filenames, EAS/Expo/Apple tokens, GitHub/Slack/
 * AWS tokens, and populated Firebase/Google placeholder fields.
 * Binary and oversized files are skipped by extension/size.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ALLOWLISTED_FILES = new Set(['.env.example', 'scripts/security-audit.mjs']);

const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.riv',
  '.ttf',
  '.otf',
  '.woff',
  '.woff2',
  '.mp3',
  '.m4a',
  '.wav',
]);

const MAX_TEXT_BYTES = 1024 * 1024;

const SECRET_PATTERNS = [
  {
    name: 'private-key-block',
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/,
  },
  { name: 'service-account-json', pattern: /"type"\s*:\s*"service_account"/ },
  { name: 'eas-token', pattern: /(?:EAS_TOKEN|EXPO_TOKEN)\s*=\s*\S/ },
  { name: 'eas-token-yaml', pattern: /(?:expo_token|eas_token)\s*:\s*(?!\${{|\s*$)\S/i },
  {
    name: 'apple-app-password',
    pattern:
      /(?:APPLE_APP_SPECIFIC_PASSWORD|APPLE_ID_PASSWORD|EAS_KEY_PASSWORD)\s*[=:]\s*(?!\${{|<)\S/,
  },
  {
    name: 'expo-credentials',
    pattern: /(?:EXPO_APPLE_PASSWORD|EXPO_APPLE_ID|EAS_APPLE_ID)\s*[=:]\s*(?!\${{|<)\S/,
  },
  { name: 'github-token', pattern: /\bgh[pous]_[A-Za-z0-9_]{20,}\b/ },
  { name: 'slack-token', pattern: /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/ },
  { name: 'aws-access-key', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  {
    name: 'firebase-api-key-populated',
    pattern: /EXPO_PUBLIC_FIREBASE_API_KEY\s*=\s*AIza[A-Za-z0-9_-]{30,}/,
  },
  {
    name: 'google-client-id-real',
    pattern:
      /EXPO_PUBLIC_GOOGLE_CLIENT_ID\s*=\s*[0-9]+-[a-zA-Z0-9_]+\.apps\.googleusercontent\.com/,
  },
  {
    // The Gemini key is build-time tooling only: it must never be committed outside the
    // allowlisted `.env.example` placeholder. It carries no EXPO_PUBLIC_ prefix, so a
    // populated value here means a real key leaked into the repo.
    name: 'gemini-api-key-populated',
    pattern: /GEMINI_API_KEY\s*[=:]\s*["']?(?!["']?\s*$|["']?#|["']?\$|<)[A-Za-z0-9_-]{20,}/,
  },
];

const SECRET_FILENAMES = [
  { name: 'keystore-file', pattern: /\.(jks|keystore|p12|pfx|bks)$/i },
  { name: 'service-account-file', pattern: /service-account[^/\\]*\.json/i },
  { name: 'private-key-file', pattern: /\.(pem|key|p8|ppk)$/i },
  { name: 'id-rsa', pattern: /\bid_(?:rsa|ed25519|ecdsa)$/ },
];

function isBinaryOrOversized(file) {
  const lower = file.toLowerCase();
  const extension = lower.slice(lower.lastIndexOf('.'));
  if (BINARY_EXTENSIONS.has(extension)) {
    return true;
  }
  try {
    return statSync(file).size > MAX_TEXT_BYTES;
  } catch {
    return true;
  }
}

function filesToScan() {
  const tracked = execFileSync('git', ['ls-files', '-z'], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard', '-z'], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  return [...tracked.split('\0').filter(Boolean), ...untracked.split('\0').filter(Boolean)];
}

function patternsFor(file) {
  const lower = file.toLowerCase();
  return [
    ...SECRET_FILENAMES.filter((entry) => entry.pattern.test(lower)).map((entry) => entry.name),
  ];
}

const findings = [];
for (const file of filesToScan()) {
  if (ALLOWLISTED_FILES.has(file)) {
    continue;
  }
  const filenamePatterns = patternsFor(file);
  for (const name of filenamePatterns) {
    findings.push({ file, line: 1, match: name, context: '(filename)' });
  }
  if (isBinaryOrOversized(file) || filenamePatterns.length > 0) {
    continue;
  }
  let lines;
  try {
    lines = readFileSync(file, 'utf8').split(/\r?\n/);
  } catch {
    continue;
  }
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const { name, pattern } of SECRET_PATTERNS) {
      if (pattern.test(line)) {
        findings.push({ file, line: i + 1, match: name, context: line.trim().slice(0, 120) });
      }
    }
  }
}

if (findings.length > 0) {
  console.error(
    `security:check FAILED — ${findings.length} potential secret(s) in the working tree:\n`,
  );
  for (const finding of findings) {
    const label = finding.line === 1 ? '' : `:${finding.line}`;
    console.error(`  ${join(finding.file)}${label} [${finding.match}] ${finding.context}`);
  }
  console.error(
    '\nRemove the value / key / file (or move it to a protected secret store) before committing.',
  );
  process.exit(1);
}

console.log('security:check OK - no secrets in the tracked working tree');
