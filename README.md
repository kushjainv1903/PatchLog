# PatchLog

PatchLog helps a developer track bugs across projects on one machine. Record how to reproduce a problem, prioritize it, and follow the fix from the first report through resolution or reopening.

![PatchLog showing twelve demonstration issues across four projects](docs/screenshots/dashboard-light.jpg)

[Dark theme](docs/screenshots/dashboard-dark.jpg) · [Issue details](docs/screenshots/issue-details.jpg) · [Create form](docs/screenshots/create-issue.jpg) · [Mobile](docs/screenshots/mobile.jpg) · [Demo walkthrough](docs/demo-script.md)

## Working with issues

- Create, inspect and edit issues. Click a title for the full description, reproduction steps and dates. Deletion requires confirmation.
- Choose low, medium, high or critical priority. Group work by project and combine project, priority, status and text filters.
- Select a dashboard total to filter by status. Counts always describe the whole workspace. Each row offers only the next permitted action.
- Switch between light and dark themes. The preference persists when browser storage is available. On smaller screens, rows become stacked cards.
- Check API and database health in the header. Forms show validation errors and preserve drafts on recoverable failures. A lifecycle conflict refreshes the data for review.

## Run locally

Use Git, Node.js 24, npm and Docker Desktop with Linux containers or a compatible Docker Engine with Compose supporting `up --wait`. The verified environment used Node 24.18.0, npm 12.2.3 and Compose 5.8.1. Neither package pins an npm minimum. Use npm with lockfile v3 support. Vite, ESLint and Mongoose have their own Node engine constraints, and Node 24 supports the scripts used here.

Start Docker and run these commands in PowerShell or a POSIX shell.

```sh
git clone https://github.com/kushjainv1903/PatchLog.git
cd PatchLog
npm ci --prefix server
npm ci --prefix client
docker compose up -d --wait mongo
docker compose ps mongo
```

From the repository root, start the API in one terminal.

```sh
npm run dev --prefix server
```

From the same root in a second terminal, start Vite.

```sh
npm run dev --prefix client
```

Open [PatchLog](http://127.0.0.1:5173/). Use the numeric host so the browser origin matches CORS. In another PowerShell window run `Invoke-RestMethod http://127.0.0.1:5000/api/health` or open [the health endpoint](http://127.0.0.1:5000/api/health). Expect `{"status":"ok","mongodb":"connected"}`. A new workspace starts empty.

The defaults need no environment files. For custom settings copy [server/.env.example](server/.env.example) to `server/.env` and [client/.env.example](client/.env.example) to `client/.env`. Set PORT, MONGODB_URI and CLIENT_ORIGIN on the server and VITE_API_URL on the client. Restart the affected processes. VITE_ values are visible to the browser. Keep secrets out of them.

Stop each development process with Ctrl+C. Run `docker compose stop mongo` when finished to preserve data in the named volume. If startup fails, check that ports 27017, 5000 and 5173 are free and MongoDB is healthy.

## Optional demo workspace

From the repository root, with Compose MongoDB running, use the following in a **separate PowerShell window**. The seeder targets only `patchlog_demo` on local port 27017. It creates 12 example reports across four projects with four issues in each status and three of each priority.

```powershell
npm run demo:seed --prefix server
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/patchlog_demo'
$env:PORT = '5087'
$env:CLIENT_ORIGIN = 'http://127.0.0.1:5187'
npm start --prefix server
```

In another fresh PowerShell window at the repository root run

```powershell
$env:VITE_API_URL = 'http://127.0.0.1:5087'
npm run dev --prefix client -- --port 5187
```

Open [the demo](http://127.0.0.1:5187/). These example reports illustrate workflows and do not describe confirmed defects. Repeating the seed skips existing IDs and preserves edits. The [seeder](server/scripts/demo.js) validates records with a copy of the Issue schema and applies lifecycle transitions. It marks generated documents with `demoSource: patchlog-demo-v1`.

After the demo, stop both commands with Ctrl+C and close the demo terminals to discard their environment overrides. Optional cleanup from the root uses `npm run demo:clean --prefix server`. It removes only records matching both the stable seed IDs and marker, including edited examples. Issues created manually remain. The empty demo collection can remain on disk.

## Architecture and tools

```mermaid
flowchart LR
  UI[React dashboard] --> Fetch[api.js]
  Fetch --> Routes[Express issue routes]
  Routes --> Controller[issueController.js]
  Controller --> Rules[issueLifecycle.js]
  Controller --> Model[Mongoose Issue]
  Model --> DB[(MongoDB 8.0)]
  Model -. shared statuses .-> Rules
```

JavaScript ES modules run in the browser and Node.js. React and React DOM render the interface with plain CSS. Vite and its React plugin provide development and production builds. Express handles HTTP and the cors middleware restricts browser origins. Mongoose validates and persists documents. Docker Compose manages local MongoDB. ESLint uses the JavaScript, browser globals, React Hooks and Refresh rules. Tests use Node's built-in test runner, strict assertions and fetch.

The schema validates a single document. The domain module checks how it can change. MongoDB matches the previous status, resolution time and lifecycle version in the same write to reject a stale transition. React keeps global counts independent of search results and aborts superseded requests. Hooks and native fetch cover this local workflow without another state or networking framework. [Architecture and diagrams](docs/architecture.md)

## HTTP API

| Method | Path | Success |
|---|---|---|
| GET | /api/health | 200 healthy or 503 degraded |
| GET | /api/issues | 200 array ordered by creation date, or dashboard data with `view=dashboard` |
| GET | /api/issues/:id | 200 issue |
| POST | /api/issues | 201 created issue, 200 for a matching keyed replay |
| PATCH | /api/issues/:id | 200 updated issue |
| DELETE | /api/issues/:id | 204 empty body |

Send a JSON object. Required text fields are `title` (3–120 characters), `description` (up to 2,000) and `project` (up to 80). Optional `stepsToReproduce` allows 3,000 characters. Priority defaults to `medium`. Creation sets `open` and a null resolution date. PATCH accepts only writable changes and can request a status transition.

**Lifecycle** — `open → in_progress → resolved → open`. Resolved is the closed state. Reopening clears the resolution date. Repeating a status preserves it.

For example, `GET /api/issues?project=Commerce+API&priority=critical&status=open&search=checkout` combines exact project and enum filters with a case-insensitive literal search across title, description and project. Search allows 100 characters. Supply each parameter once.

The dashboard adds `view=dashboard` to receive filtered `items` and an unfiltered `overview` of statuses and projects from one query. Other callers can omit it to get a plain array.

The create form sends an optional `Idempotency-Key` header (lowercase UUID v4) per draft. Repeating the key with matching create fields returns the existing issue. Changed fields conflict. If the connection drops, use **Check saved issues** before retrying. Closing the draft clears its key.

Issue errors use `{"error":"…"}`. Expect 400 for invalid fields, filters, keys or IDs, 404 for missing records, 409 for invalid or concurrent transitions or conflicting key reuse, 413 for oversized bodies and 500 for unexpected errors.

## Verification

Run from the repository root with the local MongoDB service running for the API suite.

```sh
npm test --prefix server
npm run test:api --prefix server
npm test --prefix client
npm run lint --prefix client
npm run build --prefix client
```

Phase 8 passed **61 tests** across 29 offline backend tests, 17 HTTP integration tests and 15 frontend tests. The API suite creates a unique temporary database and verifies removal after testing. [Testing guide](docs/testing.md) · [Quality audit](docs/quality-audit.md)

## Scope and development

PatchLog is a local single-user assessment project. Authentication, authorization and public deployment hardening are outside its scope. MongoDB runs without credentials on loopback. Use non-sensitive data. Full-list statistics and substring searches suit modest datasets. Refresh to see changes from another session. Concurrent edits to the same ordinary field use the last successful write.

CodeZero provided architecture, release, test coverage and security reviews. Its API planning attempt stopped when the sandbox helper failed before plan submission. Codex desktop implemented the application and ran the release checks. [CodeZero record](docs/codezero.md) · [Development log](docs/development-log.md) · [Assessment checklist](TASKS.md) · [Interview guide](docs/interview-guide.md)
