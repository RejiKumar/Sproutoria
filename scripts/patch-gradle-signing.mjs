#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const ANDROID_APP_DIR = 'android/app';

function fail(message) {
  console.error(`patch-gradle-signing: ${message}`);
  process.exit(1);
}

const keystoreBase64 = process.env.QA_KEYSTORE_BASE64 ?? '';
if (!keystoreBase64) {
  fail(
    'QA_KEYSTORE_BASE64 not set — release signing cannot proceed (set QA signing secrets before dispatching release-qa-apk)',
  );
}

const password = process.env.QA_KEYSTORE_PASSWORD ?? '';
const alias = process.env.QA_KEY_ALIAS ?? '';
const keyPassword = process.env.QA_KEY_PASSWORD ?? '';
if (!password || !alias || !keyPassword) {
  fail('missing QA_KEYSTORE_PASSWORD / QA_KEY_ALIAS / QA_KEY_PASSWORD');
}

const ktsPath = `${ANDROID_APP_DIR}/build.gradle.kts`;
const groovyPath = `${ANDROID_APP_DIR}/build.gradle`;
if (!existsSync(ktsPath) && !existsSync(groovyPath)) {
  fail(`no gradle build file found (looked for ${ktsPath} / ${groovyPath})`);
}
const isKts = existsSync(ktsPath);
const gradlePath = isKts ? ktsPath : groovyPath;

const keystorePath = `${ANDROID_APP_DIR}/release-keystore.jks`;
let keystore = Buffer.from(keystoreBase64, 'base64');
if (keystore.length === 0) fail('QA_KEYSTORE_BASE64 decoded to an empty file');
mkdirSync(ANDROID_APP_DIR, { recursive: true });
writeFileSync(keystorePath, keystore);

const gradle = readFileSync(gradlePath, 'utf8');
if (gradle.includes('release-keystore.jks')) {
  console.log('patch-gradle-signing: already applied, no changes');
} else {
  const block = isKts
    ? `
android {
    signingConfigs {
        create("release") {
            storeFile = file("release-keystore.jks")
            storePassword = System.getenv("QA_KEYSTORE_PASSWORD") ?: ""
            keyAlias = System.getenv("QA_KEY_ALIAS") ?: ""
            keyPassword = System.getenv("QA_KEY_PASSWORD") ?: ""
        }
    }
    buildTypes {
        getByName("release") {
            signingConfig = signingConfigs.getByName("release")
        }
    }
}
`
    : `
android {
    signingConfigs {
        release {
            storeFile file('release-keystore.jks')
            storePassword System.getenv('QA_KEYSTORE_PASSWORD') ?: ''
            keyAlias System.getenv('QA_KEY_ALIAS') ?: ''
            keyPassword System.getenv('QA_KEY_PASSWORD') ?: ''
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
`;
  writeFileSync(gradlePath, `${gradle.replace(/\s*$/, '')}\n${block}`);
}

console.log(
  `patch-gradle-signing: OK -> keystore decoded and release signing config applied (${isKts ? 'kts' : 'groovy'})`,
);
