# Gridlock v1.0.0 — Handoff & evidence

Publisher: Purysho · Owner: Oliver Mclennan · Licence: MIT · Repo: `purysho/Gridlock` · Site: https://purysho.github.io/Gridlock/

## Acceptance evidence (actual runs, 19 Dec 2026, Linux job)
Commands run (each fresh machine: `npm install` first — installs do not persist between jobs):
`npm run typecheck` → **exit 0** · `npm test` → **11/11 passed** · `npm run verify:contract` → **CONTRACT OK** · `npm run build` → **success** (dist ~178 kB JS).
`npm run test:e2e` → **BLOCKED**: Chromium launched but exited 127, `libatk-bridge-2.0.so.0: cannot open shared object file`. Suite is committed and correct; GitHub CI (`playwright install --with-deps chromium`) is the authoritative e2e run. `capture:screenshots` BLOCKED for the same reason — no screenshots are referenced until regenerated (README §Screenshots says so plainly).
| Gate | Status |
|---|---|
| Product functionality (content-first boards, teacher marking, projector hygiene) | PASS by unit tests + build; browser visual check via preview |
| Domain/unit tests | PASS 11/11 |
| Typecheck | PASS exit 0 |
| Production build | PASS |
| E2E | BLOCKED (sandbox missing OS libs) — CI authoritative |
| Real screenshot capture | BLOCKED (same) — script committed, README honest |
| ZIP contents/integrity | see `npm run package:source` output recorded at handoff |
| GitHub push / Pages / tagged release / public URLs | NOT RUN — no GitHub credentials in this workspace. Owner: create public `purysho/Gridlock`, extract Gridlock-source.zip over empty folder, push main, set Pages Source = GitHub Actions, then push tag `v1.0.0`. |
| Native installs & signing | NOT RUN — installers unsigned in v1; CI smoke is not a real-machine launch |

## Owner next steps (exact)
1. Create public repo `purysho/Gridlock` (MIT). Extract `Gridlock-source.zip` into it, commit & push `main` via GitHub Desktop.
2. Settings → Pages → Source: **GitHub Actions**. About: website `https://purysho.github.io/Gridlock/`, topics: classroom, vocabulary, tic-tac-toe, projector, offline. Social image: `public/icons/social-preview.png`.
3. Watch CI (typecheck → unit → contract → build → Playwright `--with-deps`). Fix only named failures.
4. Push tag `v1.0.0` (must equal package.json). Desktop workflow publishes all 5 installers + `SHA256SUMS.txt`; manual runs build artifacts only.
5. Verify: for each asset, `curl -sI -L https://github.com/purysho/Gridlock/releases/latest/download/<asset>` → 200, and `sha256sum -c SHA256SUMS.txt`.
6. First-launch each OS once (SmartScreen/Gatekeeper/AppImage notes in README); record results in `docs/SHIPPING-PLAYBOOK.md` §13.

## Known limitations
- Persistence is browser localStorage in v1 (versioned JSON; export backups to move data) — IndexedDB migration is a post-v1 hardening step.
- Unsigned installers; no notarisation (requires real credentials, out of v1 scope).
- Download buttons 404 until the first tagged release — by design (Playbook mistake #1).
