# Development log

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
