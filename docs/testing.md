# Testing PatchLog

Phase 9 has 67 tests (29 offline server, 22 HTTP and 16 client). Earlier counts below are historical. The HTTP suite exercises both the local app and public demo. It checks two cookie sessions, scoped replay and reads, rejected cross-visitor writes, cookie attributes, forged fields, expiry before TTL cleanup and shared quotas across two Express instances. The tests simulate expired records and minute changes without waiting 24 hours. See the [Vercel guide](vercel.md) for live checks.

## Complete local regression suite

Run these commands in PowerShell from the repository root. If the PatchLog MongoDB service is stopped, start it with `docker compose up -d --wait mongo` first.

```powershell
docker compose config -q
docker compose ps mongo
npm test --prefix server
npm test --prefix client
npm run test:api --prefix server
npm run lint --prefix client
npm run build --prefix client
npm audit --prefix client
npm audit --prefix server
npm audit --omit=dev --prefix client
npm audit --omit=dev --prefix server
git diff --check
git status --short --branch --untracked-files=all
```

The server and client npm test commands run offline. The API suite sends HTTP requests to an ephemeral loopback listener and uses real MongoDB on 127.0.0.1 port 27017. It generates a test database name, disables automatic collection and index creation, checks that the database is absent, then creates the issues collection explicitly. Cleanup runs after tests, including failures. It drops only the database owned by this suite, verifies removal and closes the connection. The HTTP listener is also closed.

Concurrency tests pause one request after validation and before the MongoDB write. They complete a competing request over HTTP, then release the first write and check both the response and persisted state.

## Phase 8 verification

The main workspace and a disposable source copy with fresh `npm ci` installs both passed 61 tests with zero failures or skips. Node 24.18.0, npm 12.2.3, Compose 5.8.1 and MongoDB 8.0.40 were used. The local `mongo:8.0` image reported `mongo@sha256:c64925bc6136f6046740ea268a9d0e6a989121bbc4bb788c944520005c368fb6`. The tag remains mutable.

| Suite | Passed | Additions since Phase 7 |
|---|---:|---|
| Offline server | 29 | Contract comparison with the client's dependency-free issue rules |
| HTTP and MongoDB | 17 | Dashboard consistency, keyed POST replay and failed ping recovery |
| Offline client | 15 | Date and steps checks, dashboard validation, lost response, 404 and 409 recovery |

The smoke script, browser exercises, lint, build and advisory checks are separate from this count. The intentional 500 test logs `Unexpected request error Error`. The [quality audit](quality-audit.md) records the browser setup and observations.

## Health smoke checks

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

Expect healthy MongoDB, ping ok 1, health ok and connected, and HTTP 404 for the missing route. Open http://127.0.0.1:5173 and confirm the Connected indicator. Check that the examples appear in Git and private files stay ignored.

For a disconnected check without stopping MongoDB, start the app module alone in a separate terminal on an unused loopback port.

```powershell
node --input-type=module -e "import app from './server/src/app.js'; app.listen(5050, '127.0.0.1')"
```

Request http://127.0.0.1:5050/api/health and expect HTTP 503 with degraded status. Stop this temporary process with Ctrl+C. This exercises the disconnected branch without simulating a network outage.

## Phase 2A checks

From the repository root with Node.js 24, run the offline unit tests first. The integration check needs the existing PatchLog MongoDB service listening on 127.0.0.1 port 27017.

```powershell
npm test --prefix server
npm test --prefix client
docker compose ps mongo
node server/scripts/smokeIssue.js
```

The smoke script generates a unique patchlog_test_phase2a_ database, verifies defaults and timestamps on readback, and reloads after each transition. It checks that a repeated resolution preserves the date, reopening clears it, and the temporary database disappears after cleanup.

To reproduce the invalid-port check in a child process with its own environment, run the following from the repository root. Expect exit 1 and the port-range message. To verify a healthy startup separately, use the README startup commands and request /api/health.

```powershell
node --input-type=module -e "import {spawnSync} from 'node:child_process'; const run=spawnSync(process.execPath,['server/src/server.js'],{env:{...process.env,PORT:'0'},stdio:'inherit'});process.exit(run.status)"
```

On December 12, 2026 all 28 unit tests passed (11 lifecycle and 17 schema). The separate smoke script exited 0. See the development log for the HTTP regression and database isolation results.

## Phases 3 and 4 browser checklist

Run `npm test --prefix client` from the root for field preparation, validation, filters and lifecycle actions. Follow the README to start the services. The following checklist is for independent developer verification.

- [ ] Open the dashboard, compare totals to GET /api/issues and check connection status.
- [ ] Create a uniquely named issue. Try submitting empty required fields first. Edit the steps, reload and check details.
- [ ] Start work, resolve, inspect the resolution date and reopen. Check counts after each action.
- [ ] Combine status, project, priority and search. Enter a missing term and clear filters. Check global counts.
- [ ] Toggle dark mode, reload, resize to 390 pixels and check keyboard navigation and Escape.
- [ ] In two tabs open the same in-progress test issue. Resolve and reopen it in one, then resolve in the stale tab. Check the conflict message and refreshed state.
- [ ] Cancel deletion, then confirm deletion of only the test issue. Check the list and browser console.
- [ ] With browser networking offline, check the unavailable state and form retention. Restore connectivity, use Check saved issues and review any match before retrying.
- [ ] In one tab note All issues and Open. Create an issue in a second tab. Select Open in the first tab. Check both counts and the new row, then search for a nonmatch and confirm global counts remain unchanged.
- [ ] Edit a test record, delete it in a second tab and save the first draft. Confirm the missing message, copyable text and disabled Save.

### Recheck responsive actions

In Chrome or Edge, open the app, press F12 and then Ctrl+Shift+M. Choose Responsive and enter 1440, 1024, 768, 390 and 320 as the width. The issue grid switches to stacked cards at 900 pixels. At 540 pixels and below the form uses one column. At 320 × 568 check that the form scrolls to Save changes and the page needs no horizontal scrolling.

Create a uniquely named issue. Use the row buttons to start work, resolve and reopen. Check the totals after each write. Edit the description, inspect the title link, cancel deletion, then confirm removal of your own issue.

Browser captures show [desktop](issues-desktop.jpg), [390px dark mode](issues-mobile.jpg) and [320px light mode](issues-320.jpg).

## Phase 7 verification

A local Git clone of eb758cc used npm ci for each package. The uncommitted demo script and server manifest were copied in for this check. The API and Vite processes ran on 5087 and 5187 with environment overrides and the existing Compose MongoDB. Health returned 200 and the browser rendered the populated collection. The normal development database retained its original checksum and zero issues.

| Suite | Passed | Purpose |
|---|---:|---|
| Offline server | 28 | Lifecycle matrix and schema validation |
| API integration | 14 | HTTP contracts, persistence, conflicts, isolation and error handling |
| Offline client | 10 | Writable fields, query encoding, response validation, aborts and timeouts |

The 52-test count applies to Phase 7. To repeat the demo check, follow the README in an empty demo workspace. Run seed twice and expect 12 then 0 additions. Verify four issues per status. Run clean twice only if the examples can be removed and expect 12 then 0 deletions.
