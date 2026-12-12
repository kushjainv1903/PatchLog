# Testing PatchLog

## Phase 2B API tests

Run these commands in PowerShell from the repository root. If the PatchLog MongoDB service is stopped, start it with `docker compose up -d --wait mongo` first.

```powershell
docker compose config -q
docker compose ps mongo
npm test --prefix server
npm run test:api --prefix server
npm run lint --prefix client
npm run build --prefix client
git diff --check
git status --short --branch --untracked-files=all
```

The first npm test command runs the two offline suites. The API suite sends HTTP requests to an ephemeral loopback listener and uses real MongoDB on 127.0.0.1 port 27017. It generates a test database name, disables automatic collection and index creation, checks that the database is absent, then creates the issues collection explicitly. Cleanup runs after tests, including failures. It drops only the database owned by this suite, verifies removal and closes the connection. The HTTP listener is also closed.

Concurrency tests pause one request after validation and before the MongoDB write. They complete a competing request over HTTP, then release the first write and check both the response and persisted state.

## Phase 1 smoke checks

Use PowerShell 7 from the repository root. Follow the README to start the services.

```powershell
docker compose config -q
docker compose ps mongo
docker compose exec -T mongo mongosh --quiet patchlog --eval 'db.runCommand({ping:1})'
Invoke-RestMethod http://127.0.0.1:5000/api/health
Invoke-WebRequest http://127.0.0.1:5000/api/missing -SkipHttpErrorCheck | Select-Object StatusCode,Content
npm run lint --prefix client
npm run build --prefix client
git status --short --untracked-files=all
git check-ignore server/.env client/.env.local server/node_modules/ client/dist/ coverage/ logs/test.log
```

Expect healthy MongoDB, ping ok 1, health ok and connected, and HTTP 404 for the missing route. Open http://127.0.0.1:5173 and confirm the connected message. Check that the examples appear in Git and private files stay ignored.

For a disconnected check without stopping MongoDB, start the app module alone in a separate terminal on an unused loopback port.

```powershell
node --input-type=module -e "import app from './server/src/app.js'; app.listen(5050, '127.0.0.1')"
```

Request http://127.0.0.1:5050/api/health and expect HTTP 503 with degraded status. Stop this temporary process with Ctrl+C. This exercises the disconnected branch without simulating a network outage.

## Phase 2A checks

From the repository root with Node.js 24, run the offline unit tests first. The integration check needs the existing PatchLog MongoDB service listening on 127.0.0.1 port 27017.

```powershell
npm test --prefix server
docker compose ps mongo
node server/scripts/smokeIssue.js
```

The smoke script generates a unique patchlog_test_phase2a_ database, verifies defaults and timestamps on readback, and reloads after each transition. It checks that a repeated resolution preserves the date, reopening clears it, and the temporary database disappears after cleanup.

To reproduce the invalid-port check in a child process with its own environment, run the following from the repository root. Expect exit 1 and the port-range message. To verify a healthy startup separately, use the README startup commands and request /api/health.

```powershell
node --input-type=module -e "import {spawnSync} from 'node:child_process'; const run=spawnSync(process.execPath,['server/src/server.js'],{env:{...process.env,PORT:'0'},stdio:'inherit'});process.exit(run.status)"
```

On December 12, 2026 all 28 unit tests passed (11 lifecycle and 17 schema). The separate smoke script exited 0. See the development log for the HTTP regression and database isolation results.
