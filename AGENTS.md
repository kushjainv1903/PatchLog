# Working on PatchLog

Help developers report, prioritize and resolve bugs across projects. Implement only the approved milestone in TASKS.md. Stop after reporting its results and wait for explicit approval for the next phase. Obtain explicit approval before committing and again before pushing.

## Architecture and conventions

- Keep the React and Vite client in client/ and the Express API in server/. Each owns its npm manifest and lockfile. Use local dependencies only.
- Use JavaScript ES modules, plain CSS, Node.js and MongoDB with Mongoose. Use Docker Compose for local MongoDB.
- Keep HTTP configuration in app.js and startup in server.js. Route handlers should delegate persistence to the server side. Never access MongoDB from the browser.
- Prefer descriptive names, short functions and readable control flow. Explain decisions in terms a junior developer can follow. Match the existing single quotes and two-space indentation.
- Avoid new libraries unless their purpose is clear and within scope.

## Safety and verification

- Keep services on loopback. Never log credentials, commit secrets or put secrets in VITE_ variables. Keep examples sanitized.
- Work only in PatchLog. Preserve unrelated changes and containers. Never reset data or remove volumes without permission.
- Follow docs/testing.md. Verify healthy and failure paths, run frontend lint and build, and add automated tests for business logic and API changes when authorized. Use isolated test data.
- Report commands, observed results, failures and skipped checks accurately. Never invent CodeZero activity. Update the log and check off only verified work.
