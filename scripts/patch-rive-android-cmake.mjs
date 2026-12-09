#!/usr/bin/env node
// Fixes an Android native build failure on Windows/Linux CI with @rive-app/react-native:
// the rive CMake module links with `-Wl,--no-undefined` but never adds libc++ to the link
// line, so `librive.so` fails to resolve __cxa_* / operator new / std::__ndk1 symbols.
// This injects the Android shared STL into CMAKE_CXX_STANDARD_LIBRARIES. Idempotent.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const RIVE_CMAKE = 'node_modules/@rive-app/react-native/android/CMakeLists.txt';
const MARKER = 'set(CMAKE_CXX_STANDARD_LIBRARIES "-lc++_shared ${CMAKE_CXX_STANDARD_LIBRARIES}")';

if (!existsSync(RIVE_CMAKE)) {
  console.error(
    `patch-rive-android-cmake: ${RIVE_CMAKE} not found — is @rive-app/react-native installed?`,
  );
  process.exit(1);
}

let cmake = readFileSync(RIVE_CMAKE, 'utf8');
if (cmake.includes(MARKER)) {
  console.log('patch-rive-android-cmake: already applied, no changes');
  process.exit(0);
}

if (!cmake.includes('set(CMAKE_CXX_STANDARD 20)')) {
  console.error(
    'patch-rive-android-cmake: unexpected CMakeLists.txt layout (no CMAKE_CXX_STANDARD anchor)',
  );
  process.exit(1);
}

cmake = cmake.replace('set(CMAKE_CXX_STANDARD 20)', `set(CMAKE_CXX_STANDARD 20)\n${MARKER}`);
writeFileSync(RIVE_CMAKE, cmake);
console.log('patch-rive-android-cmake: OK -> libc++_shared added to rive link line');
