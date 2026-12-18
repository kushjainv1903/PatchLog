<div align="center">

# 🐞 PatchLog

**A local bug tracker for developers: record reproduction steps, prioritize issues across projects, and follow each fix through a strict lifecycle.**

[![Node.js](https://img.shields.io/badge/Node.js-24-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-8.0-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Mongoose](https://img.shields.io/badge/Mongoose-9-880000?style=for-the-badge)](https://mongoosejs.com/)
[![Docker](https://img.shields.io/badge/Docker_Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docs.docker.com/compose/)
[![ESLint](https://img.shields.io/badge/Lint-ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white)](https://eslint.org/)

<img src="docs/screenshots/dashboard-light.jpg" alt="PatchLog dashboard showing twelve demonstration issues across four projects" width="800">

</div>

---

## 📖 Overview

Developers who work on several projects at once tend to track bugs in scattered notes, chat messages, or a hosted tracker that is more than a single machine needs. Reproduction steps get lost, priorities are implicit, and it is unclear which fixes are still in flight.

**PatchLog** is a React dashboard backed by an Express and MongoDB API that keeps this in one place. Each issue stores a description, reproduction steps, a project, and a priority. Status can only move through a fixed cycle (`open → in_progress → resolved → open`), enforced on the server, so the dashboard always reflects a legitimate state.

**Why it's useful:**

- 🔁 **Enforced lifecycle**: the API rejects skipped steps and concurrent conflicting transitions with `409`, so state is never silently overwritten.
- 🔎 **Whole-workspace counts**: dashboard totals are computed independently of search and filters, so narrowing the list never hides the overall picture.
- 🛡️ **Safe retries**: issue creation supports an `Idempotency-Key`, so a dropped connection does not produce duplicate reports.
- 🏠 **Local-first**: runs on one machine with a single Docker container for MongoDB and no accounts or API keys.

---

## ⚡ Key Features

| Category | Feature |
| :--- | :--- |
| **Issue management** | Create, view, edit, and delete issues; deletion requires confirmation. Each issue holds title, description, project, priority, reproduction steps, and dates. |
| **Prioritization** | `low`, `medium`, `high`, and `critical` priorities; issues are grouped by project. |
| **Filtering** | Combine project, priority, status, and text filters. Search is a case-insensitive literal match across title, description, and project, debounced at 280 ms. |
| **Lifecycle** | Each row offers only the next permitted action. Resolving records a timestamp; reopening clears it. |
| **Dashboard** | Clickable status totals that filter the list; project options come from the full workspace. |
| **Reliability** | Idempotent creation, atomic conditional status writes, aborted superseded requests, and drafts preserved on recoverable failures. |
| **Health monitoring** | The header polls API and database health every 15 seconds and shows connected, degraded, offline, or checking states. |
| **Interface** | Light and dark themes (persisted when browser storage is available) and a stacked-card layout on small screens. |
| **Demo data** | Optional seeder creates 12 example issues in a separate `patchlog_demo` database, with a matching cleanup command. |

---

## 🧠 How It Works

Every request passes through validation, lifecycle rules, and an atomic write before the dashboard refreshes.

| Stage | Name | Responsibility |
| :---: | :--- | :--- |
| **01** | **Request** | React calls the API through `fetch`, with an abortable request and a debounced search. |
| **02** | **Validation** | The controller rejects unknown or protected fields, non-string values, malformed IDs, and invalid or duplicate query parameters with `400`. |
| **03** | **Lifecycle check** | `transitionIssue` computes the new status and `resolvedAt` together, and rejects unsupported or skipped transitions. |
| **04** | **Schema validation** | Mongoose enforces field types, length limits, defaults, and the rule that only resolved issues carry a resolution date. |
| **05** | **Conditional write** | MongoDB matches the previous status, resolution time, and lifecycle version in the same write, so a stale transition returns `409`. |
| **06** | **Dashboard query** | `GET /api/issues?view=dashboard` returns filtered `items` and an unfiltered `overview` from one `$facet` aggregation. |
| **07** | **Render** | The UI shows rows from `items` and counts from `overview`, then refreshes after each successful mutation. |

<details>
<summary><strong>Lifecycle state diagram</strong></summary>
<br>

```mermaid
stateDiagram-v2
  [*] --> open
  open --> in_progress: Start work
  in_progress --> resolved: Resolve and timestamp
  resolved --> open: Reopen and clear timestamp
```

Repeating a status preserves its resolution timestamp. Skipping a step returns `409`.

</details>

---

## 🏛️ Architecture

The server separates HTTP handling, domain rules, and persistence. The status cycle is defined once in `issueLifecycle.js` and shared by the controller and the Mongoose model.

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

| Layer | Module / Location | Core Responsibility |
| :--- | :--- | :--- |
| 🌐 **Routing** | [`server/src/routes/`](server/src/routes/) | Maps `/api/issues` and `/api/health` to handlers. |
| ⚙️ **Controller** | [`server/src/controllers/issueController.js`](server/src/controllers/issueController.js) | Input validation, filters, idempotent creation, and conditional status writes. |
| 🔁 **Domain rules** | [`server/src/domain/issueLifecycle.js`](server/src/domain/issueLifecycle.js) | Status values and the transition function. |
| 🗄️ **Persistence** | [`server/src/models/Issue.js`](server/src/models/Issue.js) | Mongoose schema, validation, and timestamps. |
| 🔌 **Startup & config** | [`server/src/server.js`](server/src/server.js), [`server/src/config/database.js`](server/src/config/database.js) | Waits for MongoDB before opening the socket; exits with code 1 on an initial connection failure. |
| 🚨 **Error handling** | [`server/src/middleware/`](server/src/middleware/) | JSON `404` for unknown paths and a final handler for unexpected errors. |
| 🖥️ **UI** | [`client/src/App.jsx`](client/src/App.jsx), [`client/src/IssueDialog.jsx`](client/src/IssueDialog.jsx), [`client/src/Header.jsx`](client/src/Header.jsx) | Filter state, issue dialog, and health indicator. |
| 🪝 **Client data** | [`client/src/useIssues.js`](client/src/useIssues.js), [`client/src/useIssueMutation.js`](client/src/useIssueMutation.js), [`client/src/api.js`](client/src/api.js) | Fetching, mutations, and JSON error handling. |

> 💡 The server checks both the document (schema) and how it may change (lifecycle module). The client contains no transition logic beyond mapping the current status to the next button; the API owns validation.

📘 Full breakdown with system, lifecycle, and conditional-write diagrams: **[docs/architecture.md](docs/architecture.md)**

---

## 🌐 HTTP API

On Vercel, open the issue list first and retain the secure cookie for later calls. The public demo gives each browser profile a temporary workspace. It returns 403 for missing sessions on writes, 404 for another workspace's issue and 429 for rate limits. The local server uses the original single-user workflow.

| Method | Path | Success |
| :--- | :--- | :--- |
| `GET` | `/api/health` | `200` healthy or `503` degraded |
| `GET` | `/api/issues` | `200` array ordered by creation date, or `{ items, overview }` with `view=dashboard` |
| `GET` | `/api/issues/:id` | `200` issue |
| `POST` | `/api/issues` | `201` created, or `200` for a matching keyed replay |
| `PATCH` | `/api/issues/:id` | `200` updated issue |
| `DELETE` | `/api/issues/:id` | `204` empty body |

Required fields are `title` (3–120 characters), `description` (up to 2,000), and `project` (up to 80). `stepsToReproduce` (up to 3,000) is optional and `priority` defaults to `medium`.

```text
GET /api/issues?project=Commerce+API&priority=critical&status=open&search=checkout
```

Errors use `{"error": "…"}`: `400` invalid input, `404` missing record, `409` invalid or concurrent transition or conflicting key reuse, `413` oversized body, `500` unexpected error.

---

## 🧪 Testing & Quality

Tests use Node's built-in test runner with strict assertions and `fetch`. The API suite needs MongoDB running and uses a temporary database that it removes afterwards.

| Suite | Scope | Command |
| :--- | :--- | :--- |
| Server unit | Lifecycle rules and Mongoose model validation | `npm test --prefix server` |
| Server API | HTTP integration against a real MongoDB | `npm run test:api --prefix server` |
| Client | API client and issue helpers | `npm test --prefix client` |
| Lint | ESLint with React Hooks and Refresh rules | `npm run lint --prefix client` |
| Build | Production Vite build | `npm run build --prefix client` |

📘 More detail: [docs/testing.md](docs/testing.md) · [docs/quality-audit.md](docs/quality-audit.md)

---

## 🖼️ Gallery

<div align="center">
<img src="docs/screenshots/dashboard-dark.jpg" alt="Dashboard in the dark theme" width="420">
<img src="docs/screenshots/issue-details.jpg" alt="Issue details dialog" width="420"><br><br>
<img src="docs/screenshots/create-issue.jpg" alt="Create issue form" width="420">
<img src="docs/screenshots/mobile.jpg" alt="Mobile card layout" width="200">
</div>

---

## Deploy on Vercel

Use the [Vercel setup guide](docs/vercel.md) to serve the dashboard and API together from the repository root. A hosted MongoDB database keeps the deployed app independent of your laptop. The instructions below are for local development.

## 📦 Installation & Setup

### Prerequisites

- Git
- Node.js 24 and npm (lockfile v3)
- Docker Desktop (Linux containers) or a Docker Engine with Compose that supports `up --wait`

### Step 1: Clone and install

```powershell
git clone https://github.com/kushjainv1903/PatchLog.git
cd PatchLog
npm ci --prefix server
npm ci --prefix client
```

### Step 2: Start MongoDB

```powershell
docker compose up -d --wait mongo
docker compose ps mongo
```

### Step 3: Start the API (terminal 1)

```powershell
npm run dev --prefix server
```

### Step 4: Start the client (terminal 2)

```powershell
npm run dev --prefix client
```

Open **http://127.0.0.1:5173/**. Use the numeric host so the browser origin matches the server's CORS setting. Verify the API at `http://127.0.0.1:5000/api/health`; a healthy response is `{"status":"ok","mongodb":"connected"}`. A new workspace starts empty.

The commands are the same in a POSIX shell. Stop each process with `Ctrl+C`, then run `docker compose stop mongo` to keep data in the named volume.

### Environment variables

Defaults work without any `.env` file. To customize, copy [`server/.env.example`](server/.env.example) to `server/.env` and [`client/.env.example`](client/.env.example) to `client/.env`, then restart the affected process.

| Variable | Where | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `PORT` | server | `5000` | API port |
| `MONGODB_URI` | server | `mongodb://127.0.0.1:27017/patchlog` | MongoDB connection string |
| `CLIENT_ORIGIN` | server | `http://127.0.0.1:5173` | Origin allowed by CORS |
| `NODE_ENV` | server | `development` | Runtime mode |
| `VITE_API_URL` | client | `http://127.0.0.1:5000` | API base URL (visible to the browser; keep secrets out) |

### Optional: demo workspace

With MongoDB running, use a **separate PowerShell window**. The seeder targets only `patchlog_demo` and creates 12 example issues across four projects.

```powershell
npm run demo:seed --prefix server
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/patchlog_demo'
$env:PORT = '5087'
$env:CLIENT_ORIGIN = 'http://127.0.0.1:5187'
npm start --prefix server
```

In another fresh PowerShell window at the repository root:

```powershell
$env:VITE_API_URL = 'http://127.0.0.1:5087'
npm run dev --prefix client -- --port 5187
```

Open **http://127.0.0.1:5187/**. To remove the seeded records afterwards, run `npm run demo:clean --prefix server`. Issues you created manually are kept. A walkthrough is in [docs/demo-script.md](docs/demo-script.md).

### Troubleshooting

If startup fails, confirm that ports `27017`, `5000`, and `5173` are free and that the MongoDB container reports healthy.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, plain CSS |
| **Backend** | Node.js (ES modules), Express 5, cors |
| **Database** | MongoDB 8.0, Mongoose 9 |
| **Infrastructure** | Docker Compose (MongoDB only) |
| **Testing** | Node built-in test runner |
| **Linting** | ESLint 10 with React Hooks and Refresh plugins |

---

## 📚 Documentation

| Doc | Description |
| :--- | :--- |
| [docs/architecture.md](docs/architecture.md) | System behavior, lifecycle, concurrency, and recovery |
| [docs/testing.md](docs/testing.md) | Test suites and how to run them |
| [docs/quality-audit.md](docs/quality-audit.md) | Quality review notes |
| [docs/demo-script.md](docs/demo-script.md) | Walkthrough of the demo workspace |

---

## ⚠️ Scope

The hosted demo requires no login. Issues expire 24 hours after the workspace starts. Tabs in the same browser profile share access. Clearing cookies loses access, and anyone with a copy of the cookie could use that workspace. Use sample data only. [Demo security and limits](docs/vercel.md)

The local server is a persistent single-user tracker on loopback. Keep it private. Both modes support modest datasets and use last-write-wins for simultaneous edits to the same ordinary field.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Run `npm run lint --prefix client` and both test commands before committing
4. Open a pull request with a clear description of the change
