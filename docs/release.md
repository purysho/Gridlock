# Release contract — Gridlock v1.0.0

| Target | Exact public asset |
|---|---|
| Windows x64 NSIS | `Gridlock-Windows-x64-Setup.exe` |
| macOS Apple Silicon | `Gridlock-macOS-arm64.dmg` |
| macOS Intel | `Gridlock-macOS-x64.dmg` |
| Linux x64 AppImage | `Gridlock-Linux-x64.AppImage` |
| Debian/Ubuntu Linux x64 | `Gridlock-Linux-x64.deb` |
| Checksums | `SHA256SUMS.txt` |

Identical in `electron-builder.yml`, `.github/workflows/desktop-release.yml`, in-app download panel, README badges, Playwright e2e and the unit contract test (`tests/domain.test.ts`). Asserted by `npm run verify:contract`.

**Release first, buttons second.** Manual `workflow_dispatch` builds candidate artifacts only and never publishes. Only a matching `v*` tag (tag must equal `package.json` version `1.0.0`) with all gates green publishes the Release. Before that, download links are labelled pending and will 404 by design.

Installers are **unsigned** in v1.0.0: Windows SmartScreen → More info → Run anyway; macOS Gatekeeper → right-click Open; AppImage → `chmod +x`. Bump the service-worker cache name in `public/sw.js` on every release.
