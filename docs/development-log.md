# Development log

## Phase 9 — Public demo isolation

Added server-side visitor sessions, scoped queries, 24-hour expiry, shared rate counters and response security headers. The React client is unchanged. All 67 tests, lint, the client and local Vercel builds, the persistence smoke test and both full and runtime dependency audits passed. In a loopback harness serving the built artifacts with simulated HTTPS origin headers, browser checks covered creation, reload, editing, the lifecycle and deletion. A second cookie host had an empty dashboard. Isolated test databases were removed. Hosting permissions and network policy require separate operator checks in [the deployment guide](vercel.md).

## Vercel deployment preparation

Added a root build configuration, a same-origin client API and a Node.js function wrapping Express. A disposable local Vercel build produced the static homepage and function. A local HTTP harness using those artifacts verified the homepage, assets, health, dashboard query, issue creation, retrieval, editing and deletion against isolated MongoDB. The isolated database was removed. All 63 tests passed (29 server, 18 HTTP, 16 client), along with lint and the client build. The [setup guide](vercel.md) covers hosted MongoDB and publication. Live Vercel and Atlas connectivity remain unverified.

## Phase 8 — Final release audit

The review started at `2e0bcc4`. Codex desktop compared the supplied CodeZero evidence with the working tree, corrected retry handling, dashboard consistency, missing-record recovery and response validation, and added nine tests. The [release audit](quality-audit.md) records 61 passing tests and isolated browser exercises. The demo database stayed empty and development retained one issue. The [interview guide](interview-guide.md) and [submission checklist](../TASKS.md) separate preparation from the developer's remaining actions.

### Commit sequence before this audit

| Commit | Work |
|---|---|
| `bafc730` | Repository initialization |
| `9b92999` | MERN foundation |
| `2919530` | Schema and lifecycle |
| `825ab67` | REST API and conditional writes |
| `7ad0fbf` | Responsive React integration |
| `eb758cc` | Reliability, security and UX checks |
| `2e0bcc4` | Documentation, screenshots and demo tooling |

## 2026-12-12 — Phase 2B

Codex desktop started from clean main at 2919530 after the CZ-02 planning handoff. Added issue CRUD, strict request validation, literal search, combined filters and conditional lifecycle updates. Reused the Issue schema and transitionIssue with the existing dependencies.

All 28 offline tests passed before and after implementation. The final API run passed all 11 integration tests, including deterministic interleaving, timestamp preservation, concurrent deletion, malformed JSON, health and unknown routes. Test database patchlog_test_api_63001611253141a5a275e38d2db92e92 was created and verified removed. Development database checksums and empty collection lists matched before and after the run.

Compose configuration passed and the existing MongoDB container was healthy. Frontend lint and production build passed.

## 2026-12-12 — Phase 2A

Started from clean main at 9b92999. Implemented the Issue schema, framework-independent transitions and startup port validation with existing dependencies. CodeZero CZ-01 findings are attributed in codezero.md.

Node's test runner reported 28 passed, 0 failed, 0 skipped. A separate MongoDB smoke run verified creation defaults and generated timestamps, saved and reloaded each lifecycle change, preserved the resolution date on repeat, and cleared it on reopen. It verified removal of its generated test database. Read-only dbHash checks on patchlog returned identical checksums and empty collection lists before and after.

Port values 0, 65536, -1, 1.5, abc and an empty string each produced the range error and exit 1. A fresh server process on loopback port 51482 returned HTTP 200 with ok and connected from /api/health. The test process was closed. Frontend lint and production build exited 0.

## 2026-12-10 — Phase 1

Started from main tracking origin/main with only a README heading. Installed separate local npm dependencies. Used Node's built-in environment file support and watch mode, plus browser fetch. No application credentials were needed.

Compose validation and startup exited 0. patchlog-mongo-1 became healthy and mongosh returned { ok: 1 }. Express connected on port 5000. GET /api/health returned 200 with connected status. GET /api/missing returned JSON 404. Vite started on port 5173 and the browser displayed “API and database connected”. Lint and production build exited 0.

The sandbox denied Docker socket and loopback access. Host checks succeeded. A separate disconnected app returned 503. An intentionally invalid MongoDB URI produced MongoParseError and exit 1 before listening. No live database interruption was attempted. Git ignore checks matched local environment files, dependencies, build files, logs and coverage.

## 2026-12-12 — Phases 3 and 4

Codex desktop implemented the React dashboard and integration on top of 825ab67. The existing API was healthy. Compose validation, 28 offline server tests, 11 isolated API tests, four frontend tests, lint and the production build passed. The API suite verified temporary database removal.

Browser verification started and ended with zero issues. The single QA record was created, edited, reloaded, started, resolved, reopened and deleted after testing cancellation. Checks covered required fields, details, status totals, combined filters, loading, no matches, reset, persisted dark mode, the 390 × 844 layout and keyboard focus after Escape. Two tabs exercised conflict and missing-record recovery. Browser error logs were empty. Live service outage and database degradation were not simulated. Independent developer checks remain in testing.md.

### Row actions and responsive verification

The original issue title opened details with lifecycle and delete controls. The row exposed only the edit pencil alongside the title. The revised Actions column and stacked cards expose the next valid action, Edit and Delete. Both entry points use useIssueMutation for requests, refresh and conflict handling. Delete opens confirmation with Cancel focused.

Browser checks covered 1440 and 1024 pixel grids and 768, 390 and 320 pixel stacked layouts. Page width stayed within the viewport. At 320 × 568 the edit dialog scrolled vertically. Both themes, direct transitions, edits, combined filters, refresh, delete cancellation and confirmation passed. The QA records were removed and the final total was zero. All 43 automated tests, client lint and production build passed.

## Phase 5 and 6

Codex desktop audited the working tree based on 7ad0fbf. Baseline 43 tests passed. The expanded suite passed 52 tests. Completed isolated failure exercises and responsive browser checks. See [quality audit](quality-audit.md) for evidence, fixes and accepted limits.

## Phase 7 — Documentation and demonstration

Codex desktop verified a fresh local clone at eb758cc with the demo additions overlaid, using Node 24.18.0 and npm 12.2.3. Both locked installs, all 52 tests, lint, build, health and dependency checks passed. Captured five views from the running demo. Repeated seed and clean runs each changed 12 then zero records. Closed only the clone processes and removed the verification checkout. The original services continued running. See the [walkthrough](demo-script.md) and [assessment checklist](../TASKS.md).
