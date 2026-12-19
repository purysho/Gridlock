# Shipping Playbook (Gridlock baseline)

<!--
VERBATIM BASELINE: The authoritative complete Shipping Playbook was supplied
verbatim in the Appendix of Gridlock_One_Shot_Development_Prompt_v2.md
(§1–§14, mistake catalogue 1-25, Orbit O1-O10 log, Uncover U1 log).
That text is incorporated by reference as the baseline for this project;
the Gridlock-specific log below is appended without altering historical rows.
Core principle: release first, buttons second. Manual workflow_dispatch =
candidate artifacts only; only a matching v* tag publishes.
Standing gates from the baseline: tsconfig.json + typescript iff a tsc script
exists; e2e suite committed in-folder serving production dist/ (never dev
server); exact:true locators; artifact names identical in builder config,
workflow, app panel, README and tests; ZIP built by allowlist and asserted
inside the archive; sandbox limits reported honestly, CI authoritative.
-->

## 13. Project log — Gridlock additions (appended; historical rows unchanged above)

| ID | Symptom | Cause | Fix | State |
|---|---|---|---|---|
| G1 | Family demo must match the three classroom screenshots exactly, row-major | A shuffled generation would reorder the teacher's boards | `DEMO_BOARDS` fixtures + `fixedOrder` board build; unit tests assert all three boards verbatim before play | Fixed — unit-tested |
| G2 | Projector view must never leak teacher answers | Teacher marking panel shares the page | Projector mode renders no reference-answer/hint nodes at all; reveal requires explicit confirm in teacher view; e2e asserts absence | Fixed |
| G3 | Download buttons 404 before first release | No `v1.0.0` tag pushed yet | Links labelled pending/pre-release; tag-only publish job refuses overwrite | Open — by design (mistake #1) |
| G4 | Native install/signing unproven | Unsigned installers; no real-machine test | CI `--smoke` evidence only; README SmartScreen/Gatekeeper/AppImage notes | Open (mistakes #8/#16) |
| G5 | All workflow runs failed instantly; Pages site 404 despite Pages enabled: “Invalid workflow file (Line: 2, Col: 32): Unexpected value 'pull_request:'” | Inline flow map `on: {push: {branches: [main]}, pull_request:}` — a key with no value is illegal in flow style; GitHub rejected both ci.yml AND pages.yml at parse time, so nothing ever deployed | Rewrote all three workflows in plain block YAML (no flow maps); verified no tabs and correct `on:` structure before rebuilding ZIP | Fixed — owner to re-push; Pages should deploy on green run. Lesson promoted to §12 #28 |

## 12. Mistake catalogue — Gridlock promotion

26. **Shuffled demo breaking a teacher's fixed board.** When a demo reproduces
    supplied classroom material, generation must support an exact fixed order
    asserted by test — never assume shuffle output equals the source layout.
27. **Answer leakage via conditional rendering.** Hiding answers with CSS still
    leaves them in the DOM. Projector modes must not render teacher-only nodes.
28. **Invalid inline YAML in workflows kills every run (and Pages).** Flow maps
    like `on: {push: {...}, pull_request:}` are illegal (valueless key), so
    GitHub rejects the file before any job exists — CI *and* Pages both fail
    with zero logs to debug from, and a correctly-configured Pages setting
    still 404s because nothing ever deployed. Write workflows in plain block
    style; check the Actions error line before suspecting repo settings.
