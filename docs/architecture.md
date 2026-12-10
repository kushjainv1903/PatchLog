# Architecture

The browser loads React from Vite on 127.0.0.1 port 5173. On mount and every 15 seconds, React requests GET /api/health from Express on port 5000. The browser waits up to five seconds. Only the configured client origin receives a matching CORS header.

Node loads optional server/.env settings. The startup module waits for Mongoose to connect before opening the API socket. An initial connection failure exits with code 1. Importing app.js alone opens no socket and makes no database connection.

The health route checks Mongoose connection state and sends a MongoDB ping. A successful ping returns HTTP 200. A lost connection or failed ping returns HTTP 503 while the API is running. Unknown paths return JSON with HTTP 404. Unexpected request errors pass through the final Express error handler.

Compose runs mongo:8.0 on patchlog_database with persistent storage in patchlog_data. The host API uses 127.0.0.1 port 27017 and database patchlog. MongoDB creates databases lazily, so a ping alone may leave patchlog absent from database listings. No issue collection exists yet.
