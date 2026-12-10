# Development log

## 2026-12-10 — Phase 1

Started from main tracking origin/main with only a README heading. Installed separate local npm dependencies. Used Node's built-in environment file support and watch mode, plus browser fetch. No application credentials were needed.

Compose validation and startup exited 0. patchlog-mongo-1 became healthy and mongosh returned { ok: 1 }. Express connected on port 5000. GET /api/health returned 200 with connected status. GET /api/missing returned JSON 404. Vite started on port 5173 and the browser displayed “API and database connected”. Lint and production build exited 0.

The sandbox denied Docker socket and loopback access. Host checks succeeded. A separate disconnected app returned 503. An intentionally invalid MongoDB URI produced MongoParseError and exit 1 before listening. No live database interruption was attempted. Git ignore checks matched local environment files, dependencies, build files, logs and coverage.
