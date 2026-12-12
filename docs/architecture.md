# Architecture

The browser loads React from Vite on 127.0.0.1 port 5173. On mount and every 15 seconds, React requests GET /api/health from Express on port 5000. The browser waits up to five seconds. Only the configured client origin receives a matching CORS header.

Node loads optional server/.env settings. The startup module waits for Mongoose to connect before opening the API socket. An initial connection failure exits with code 1. Importing app.js alone opens no socket and makes no database connection.

The health route checks Mongoose connection state and sends a MongoDB ping. A successful ping returns HTTP 200. A lost connection or failed ping returns HTTP 503 while the API is running. Unknown paths return JSON with HTTP 404. Unexpected request errors pass through the final Express error handler.

Compose runs mongo:8.0 on patchlog_database with persistent storage in patchlog_data. The host API uses 127.0.0.1 port 27017 and database patchlog. MongoDB creates databases lazily. The health endpoint only needs a ping.

## Issue documents and lifecycle

Issue.js defines field types, defaults, length limits and document validation. A resolved issue requires a date in resolvedAt. For open and in_progress, resolvedAt must be empty. Mongoose manages the ObjectId and creation and update dates. The default _id index supports issue lookups. Additional indexes can be chosen once list queries and sort orders are known.

issueLifecycle.js owns the shared status values and the cycle open → in_progress → resolved → open. transitionIssue(current, target) returns status and resolvedAt together. Resolving records the current time, reopening clears it and repeating a status preserves both fields. UNKNOWN_STATUS identifies unsupported input. INVALID_TRANSITION identifies a conflict with the current state.

## Issue REST API

| Method and path | Success | JSON response |
|---|---|---|
| GET /api/issues | 200 | Issue array, possibly empty |
| GET /api/issues/:id | 200 | Issue |
| POST /api/issues | 201 | Created issue |
| PATCH /api/issues/:id | 200 | Updated issue |
| DELETE /api/issues/:id | 204 | Empty body |

Supply a nonempty JSON object for writes. POST accepts title, description, project, stepsToReproduce and priority. PATCH also accepts status. All supplied values must be strings. The controller rejects unknown or protected fields, including IDs, lifecycle timestamps and the internal version. Creation enforces open and null resolvedAt. The schema validates content and applies defaults. IDs in paths must be 24 hexadecimal characters.

The list accepts status, priority, project and search once each. Filters combine with AND. Project matches exactly. Search matches a literal substring of the title, description or project, ignoring case, with a 100-character limit. Duplicate, blank, nested and unsupported parameters return 400. Results are ordered by createdAt descending, then _id descending. Unpaginated lists and substring scans are suitable for small local datasets. React derives dashboard statistics from the full list.

Errors use a JSON object with one error string. Status 400 covers input and validation failures, 404 a missing issue or route, 409 a prohibited transition or stale lifecycle write, and 500 an unexpected server error. Health retains its own 200/503 response format.

### Concurrent writes

PATCH reads the issue, applies the allowed fields and validates the resulting document. A lifecycle request asks MongoDB to match the status, resolution timestamp and internal version that the controller read. In one write, MongoDB sets the requested fields and derived resolution timestamp and increments the version for a real transition. The version detects an intervening cycle that returned to the original state. A same-status request preserves resolvedAt. A status-only repeat also preserves updatedAt.

If the condition fails, the API checks whether the issue still exists and returns 409 or 404 accordingly. Only supplied fields and server-managed changes are written, so independent edits can coexist. Overlapping edits to the same ordinary field use the last successful write. The concurrency check covers changes between the controller's read and write. There is no client-facing version precondition.

## React dashboard

App owns the filter values and active dialog. The four status totals serve as navigation. useIssues loads the full collection for totals and project options. With active filters it requests a second, server-ordered list. Query changes abort obsolete requests and debounce search by 280 ms. A successful mutation refreshes both lists with the current selections. Refresh issues also picks up changes from other sessions.

api.js uses VITE_API_URL, native fetch, JSON error handling and an explicit empty response path for 204. IssueDialog shows complete data from the list and uses a native modal for focus containment. It retains ordinary form values on recoverable failures. issues.js prepares trimmed, changed fields and maps the current status to the next action. The API owns transition validation and resolution timestamps. On conflict the dialog reads the latest issue and asks the user to review it before another action.

Header checks health every 15 seconds. Checking, connected, degraded and offline are explicit states. CSS variables implement light and dark themes. The browser stores patchlog-theme when local storage is available. The current tab can switch themes even if storage is blocked.

## Failure recovery

The client validates issue responses before rendering and handles empty DELETE responses separately. Aborting an obsolete read cancels response processing. A write timeout can leave persistence uncertain, so check the list before resubmitting. On deletion during editing the form keeps text available to copy and disables saving. Dialog errors receive focus so keyboard users can reach them after a long form scroll.

## System diagram

```mermaid
flowchart LR
  A[App.jsx and IssueDialog.jsx] --> B[api.js]
  H[Header.jsx] --> B
  B --> C[Express app.js]
  C --> D[issueRoutes.js]
  C --> E[healthRoutes.js]
  D --> F[issueController.js]
  F --> G[issueLifecycle.js]
  F --> I[Issue.js]
  I --> J[(MongoDB)]
  E --> K[databaseIsHealthy]
  K --> J
```

## Request and response

```mermaid
sequenceDiagram
  participant UI as React useIssues
  participant API as api.js
  participant HTTP as Express controller
  participant DB as MongoDB via Mongoose
  UI->>API: Request full or filtered collection
  API->>HTTP: GET /api/issues
  HTTP->>HTTP: Validate parameters and build filter
  HTTP->>DB: Find and sort by createdAt and _id
  DB-->>HTTP: Matching issues
  HTTP-->>API: 200 JSON array
  API-->>UI: Validated results for current request
```

## Issue creation

```mermaid
flowchart TD
  A[IssueForm] --> B[prepareFields trims and validates]
  B --> C[POST /api/issues]
  C --> D[readFields checks allowed keys and types]
  D --> E[Set open status and null resolvedAt]
  E --> F{Issue validation passes?}
  F -->|Yes| G[Save with timestamps]
  G --> H[201 and refresh active lists]
  F -->|No| I[400 and retain draft]
```

## Lifecycle

```mermaid
stateDiagram-v2
  [*] --> open
  open --> in_progress: Start work
  in_progress --> resolved: Resolve and timestamp
  resolved --> open: Reopen and clear timestamp
```

Resolved means closed. Repeating a state preserves its resolution timestamp. A request to skip a step returns 409.

## Conditional status write

```mermaid
flowchart TD
  A[Read current issue] --> B[transitionIssue computes status and resolvedAt]
  B --> C[Validate complete candidate]
  C --> D{Atomic match on ID, status, resolvedAt and __v}
  D -->|Match| E[Write supplied fields and lifecycle pair]
  E --> F[200 with updated issue]
  D -->|Miss| G{ID still exists?}
  G -->|Yes| H[409 refresh and review]
  G -->|No| I[404 missing issue]
```

The server increments __v in the same operation for a real transition. For example, open at version 0 and open at version 3 look identical in a list. Matching the version prevents an earlier in-flight request from overwriting the later state.
