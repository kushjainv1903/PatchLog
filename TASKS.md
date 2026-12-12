# PatchLog milestones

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
- [ ] Perform CZ-03, CZ-04 and CZ-05 in CodeZero and record actual evidence.
- [ ] Developer to independently verify the final checkout and complete the browser checklist.
- [ ] Record and review the demonstration video.
- [ ] Verify the published Phase 7 revision after an approved commit and push. Final assessment compliance remains unverified.

## Phase 8 — Final audit and interview preparation
- [ ] Reproduce setup and tests and practice explaining tradeoffs.
