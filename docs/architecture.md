# Architecture

The browser loads React from Vite on 127.0.0.1 port 5173. On mount and every 15 seconds, React requests GET /api/health from Express on port 5000. The browser waits up to five seconds. Only the configured client origin receives a matching CORS header.

Node loads optional server/.env settings. The startup module waits for Mongoose to connect before opening the API socket. An initial connection failure exits with code 1. Importing app.js alone opens no socket and makes no database connection.

The health route checks Mongoose connection state and sends a MongoDB ping. A successful ping returns HTTP 200. A lost connection or failed ping returns HTTP 503 while the API is running. Unknown paths return JSON with HTTP 404. Unexpected request errors pass through the final Express error handler.

Compose runs mongo:8.0 on patchlog_database with persistent storage in patchlog_data. The host API uses 127.0.0.1 port 27017 and database patchlog. MongoDB creates databases lazily. The health endpoint only needs a ping.

## Issue documents and lifecycle

Issue.js defines field types, defaults, length limits and document validation. A resolved issue requires a date in resolvedAt. For open and in_progress, resolvedAt must be empty. Mongoose manages the ObjectId and creation and update dates. The default _id index supports issue lookups. Additional indexes can be chosen once list queries and sort orders are known.

issueLifecycle.js owns the shared status values and the cycle open → in_progress → resolved → open. transitionIssue(current, target) returns status and resolvedAt together. Resolving records the current time, reopening clears it and repeating a status preserves both fields. UNKNOWN_STATUS identifies unsupported input. INVALID_TRANSITION identifies a conflict with the current state.

## Phase 2B write contract

On create, whitelist user-editable fields and enforce open status and null resolvedAt. Ignore or reject client-supplied lifecycle fields, IDs and timestamps. A Mongoose default only applies to an omitted value. For edits, whitelist the permitted fields and route status requests through transitionIssue.

Read the previous state, compute the transition, then conditionally update using the issue ID and expected previous status. Set status and resolvedAt together in the same operation. A failed match needs a fresh read to distinguish a missing issue from a stale transition. Map validation and unknown input to client errors and lifecycle conflicts to HTTP 409. Query update validators alone cannot check transition history or guarantee cross-field consistency.
