# Contributing
Run the full gate before opening a PR: `npm ci && npm run typecheck && npm test && npm run verify:contract && npm run build && npx playwright install --with-deps chromium && npm run test:e2e`. Keep game rules in `src/domain.ts` (pure, tested) — no business logic in components. Artifact names live in one contract: `docs/release.md`.
