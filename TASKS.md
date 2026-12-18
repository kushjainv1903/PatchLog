# PatchLog milestones

## Phase 9 — Public visitor demo
- [x] Keep the existing UI and isolate hosted issue workspaces without sign-in.
- [x] Add expiry, rate limiting, security headers and cross-visitor regression checks.
- [x] Verify local tests, production artifacts and browser behavior before publication.
- [ ] Verify least-privilege database access and restricted network settings with the hosting account owner.

## Phase 0 — Environment setup
- [x] Check local tools, workspace, main branch, origin, Docker and ports.
- [ ] Independently confirm CodeZero agent detection in the dedicated profile.

## Phase 1 — Application foundation
- [x] Install independent client and server packages with lockfiles.
- [x] Validate Compose, start MongoDB and verify ping.
- [x] Verify API startup, healthy and disconnected responses and JSON 404.
- [x] Confirm connected React page, lint and production build.
- [x] Document setup, architecture and smoke checks. Check Git exclusions.

## Phase 2A — Database model and business logic
- [x] Define and unit-test issue fields, priorities, validation and all lifecycle transitions.
- [x] Verify persistence, reopening, test database cleanup, port validation and API health.

## Phase 2B — REST API implementation
- [x] Implement and verify issue CRUD, literal search, combined filters and consistent errors.
- [x] Verify creation defaults, writable fields, atomic lifecycle writes and concurrent conflicts over HTTP.

## Phase 3 — React frontend
- [x] Build issue views, forms and filters. Derive dashboard statistics in React from the full issue list.
- [x] Apply CZ-01 feedback by deriving connection styling from explicit state.

## Phase 4 — Full-stack integration
- [x] Connect issue workflows and verify loading, empty and error states.

## Phase 5 — Testing and debugging
- [x] Automate business logic and API checks and verify fixes.

## Phase 6 — UI refinement
- [x] Review responsive layouts, accessibility and feedback.

## Phase 7 — Documentation and submission
- [x] Verify the public GitHub repository URL anonymously and confirm local origin.
- [x] Verify local MERN startup, frontend integration and MongoDB persistence.
- [x] Check issue workflows, validation, lifecycle and filtering against the implemented API.
- [x] Reproduce installation from a fresh local clone with Phase 7 demo additions.
- [x] Prepare README, API notes, architecture diagrams, genuine screenshots and limitations.
- [x] Run automated tests, lint, build and dependency audits.
- [x] Prepare the demo dataset, cleanup and walkthrough script.
- [x] Record supplied CZ-01 analysis and CZ-02 planning evidence, including the failed write attempt.
- [x] Consolidate supplied CZ-03, CZ-04 and CZ-05 reviews and distinguish them from implementation.
- [ ] Developer to independently verify the final checkout and complete the browser checklist.
- [ ] Record and review the demonstration video.
- [x] Verify public main at Phase 7 revision 2e0bcc4.

## Phase 8 — Final audit and interview preparation
- [x] Check fresh locked installs, run 61 tests, lint, build, npm audits and isolated browser recovery checks.
- [x] Review findings and document the results in [CodeZero activity](docs/codezero.md) and the [release audit](docs/quality-audit.md).
- [x] Prepare the [interview guide](docs/interview-guide.md) and reconcile API, demo and setup documentation.
- [ ] Developer to rehearse the walkthrough and explain the implementation independently.
- [ ] Confirm the official instructions, including whether four reviews and an incomplete planning attempt satisfy CodeZero requirements. No completed CodeZero implementation is evidenced.
- [ ] Review the local diff, approve the final commit and separately approve publication. Verify the published revision from a fresh checkout.
- [ ] Check video and repository access, include any required evidence and submit through the official channel.
