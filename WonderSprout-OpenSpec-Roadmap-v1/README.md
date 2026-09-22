# WonderSprout OpenSpec Roadmap

This is the source-of-truth roadmap for WonderSprout implementation with OpenCode Big Pickle.

## Execution order
Implement in numeric order. A stage starts only after its dependencies are accepted and the repository is passing.

- 00-foundation-v1
- 01-project-bootstrap-v1
- 02-auth-parent-child-v1
- 03-app-shell-navigation-v1
- 04-design-system-v1
- 05-content-model-v1
- 06-game-engine-v1
- 07-first-games-v1
- 08-world-building-v1
- 09-progression-rewards-v1
- 10-child-profile-v1
- 11-parent-dashboard-v1
- 12-offline-sync-v1
- 13-animation-character-v1
- 14-content-management-v1
- 15-adaptive-learning-v1
- 16-monetization-v1
- 17-notifications-v1
- 18-analytics-safety-v1
- 19-performance-security-v1
- 20-polish-accessibility-v1
- 21-release-production-v1

## Global rules
- OpenSpec is the source of truth.
- OpenCode Big Pickle is the implementation/orchestration agent.
- Do not implement future-stage scope early unless required as a dependency.
- Do not add infrastructure providers without an architecture-change spec.
- Keep gameplay data-driven.
- Keep ordinary gameplay primarily on-device.
- Keep AI optional and bounded.
- Keep child data minimal and parent-controlled.
- Every stage must provide tests and acceptance evidence.
