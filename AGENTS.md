# WonderSprout — agent guidance

Stage 01 (project-bootstrap) implementation in progress. See:

- `openspec/changes/project-bootstrap/` — proposal, design (decisions 1–17), specs, and the
  70-task checklist (`tasks.md`). Task order and checkbox states are the source of truth.
- `WonderSprout-OpenSpec-Roadmap-v1/00-foundation-v1.md` — the locked architecture.

## Commands

| Run                                | Meaning                                                         |
| ---------------------------------- | --------------------------------------------------------------- |
| `npm run typecheck`                | TypeScript strict check                                         |
| `npm run lint`                     | ESLint (eslint-config-expo)                                     |
| `npm run format:check`             | Prettier check                                                  |
| `npm test`                         | Jest (jest-expo + @testing-library/react-native)                |
| `npm run validate:env -- qa\|prod` | Fail-safe environment validation                                |
| `npx expo run:android`             | Build + launch the custom dev client (requires device/emulator) |

## Conventions

- Never run `npm audit fix --force` or bump majors without reason; SDK versions must stay aligned
  via `npx expo install`.
- Never commit `.env*` (except `.env.example`), keystores, service-account JSON, or EAS tokens.
- Local development always uses the **QA** environment. PROD values only enter at release time
  from secrets (GitHub Actions secrets for validation, EAS secrets for the AAB build).
- No network/Firebase calls during ordinary startup; Firebase stays inert until its owning stage.
- Content reads go through `src/data` (provider facade); UI code never touches Firestore.
- Do not build future-stage features (game engine, real content, auth flows, monetization) during
  Stage 01 — other changes own them.
- Keep cost guardrails: Firebase Spark free tier, no paid services, QA on GitHub runners, PROD EAS
  only on manual approval-gated releases.

## Git

- Permanent branches: `qa` (default) and `prod` (protected). Flow is always manual and approved;
  there is no automatic merge or publish.
