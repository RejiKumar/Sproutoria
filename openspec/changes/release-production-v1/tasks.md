## Stage 21: release-production-v1

## 1. Pipeline hardening

- [x] 1.1 Add `npm run security:check` pre-build step to `ci.yml` (every `qa` push/PR)
- [x] 1.2 Add `npm run security:check` pre-build step to `release-qa-apk.yml` (before env validation /
      build)
- [x] 1.3 Add `npm run security:check` + `npm run format:check` steps to `release-prod-aab.yml`
      (parity with QA; before env validation / EAS build)
- [x] 1.4 Verify all three workflow files parse (actionlint clean)

## 2. Release-readiness audit

- [x] 2.1 Verify `release-qa-apk.yml`: workflow_dispatch, `qa` branch gate, gates, fail-closed
      `validate:env -- qa`, signed `assembleRelease`, APK artifact, no Play submission
- [x] 2.2 Verify `release-prod-aab.yml`: workflow_dispatch, `prod` branch gate, gates, fail-closed
      `validate:env -- prod`, `eas build --profile production`, build-id reported
      (`report-eas-build.mjs`), artifact, no auto-merge / auto-publish
- [x] 2.3 Verify supporting scripts (`patch-gradle-signing.mjs`, `patch-rive-android-cmake.mjs`,
      `sync-google-services.mjs`, `report-eas-build.mjs`, `validate-env.mjs`) exist + match workflow
      calls; promotion gate documented manual + PO-approved in README
- [x] 2.4 `acceptance-evidence.md` maps every roadmap requirement ↔ repository proof, and lists
      device/console activities deferred to post-merge

## 3. Docs

- [x] 3.1 README Stage 21 "production release" section: what is automated, what stays manual,
      deferred device/console activities (AAB/APK build verification, EAS monitoring, Play
      submission/rollback)

## 4. Gates + evidence

- [x] 4.1 `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`,
      `npm run validate:env -- qa`, `npm run security:check` — all green
- [x] 4.2 `npx openspec validate release-production-v1 --type change` passes;
      `acceptance-evidence.md` cross-checks every spec scenario
- [x] 4.3 No new deps/services/network; no `prod` branch activity; only Stage 21 files staged

## 5. Acceptance

- [x] 5.1 Confirm by workflow inspection + actionlint: security audit in all pipelines; QA/PROD
      isolation + fail-closed env; PK artifact + EAS AAB with reported build id; no auto-publish
- [x] 5.2 Confirm git status contains only Stage 21 changes on `qa`; `prod` untouched