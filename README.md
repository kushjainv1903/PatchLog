# PatchLog

PatchLog is a developer issue tracker for reporting bugs and following fixes across projects. Create and edit issues, track work through resolution and reopening, and confirm deletions. Select a status total to filter the list, then narrow results by project, priority or search. Counts cover the entire workspace. Open a title for details and available actions. The theme button saves the light or dark preference locally when browser storage is available.

## Local setup

Use Node.js 24, npm and Docker Desktop running Linux containers. From the repository root in PowerShell, install locked dependencies on first setup and start MongoDB.

```powershell
npm ci --prefix server
npm ci --prefix client
docker compose up -d --wait mongo
```

Run the following commands in separate terminals from the repository root.

```powershell
npm run dev --prefix server
```

```powershell
npm run dev --prefix client
```

Open [PatchLog](http://127.0.0.1:5173) and check [API health](http://127.0.0.1:5000/api/health). Use the numeric address shown so the browser origin matches CORS.

The defaults work without .env files. For overrides, copy each package's .env.example to .env in that directory and restart the affected process. Match VITE_API_URL to the API address and CLIENT_ORIGIN to the browser origin. Vite exposes VITE_ values publicly.

**Local development only.** MongoDB has no authentication. Local processes and containers on its network can access the data. Keep ports on loopback, use non-sensitive test data and never deploy this configuration publicly. CORS does not authenticate callers.

Use Ctrl+C in each development terminal to stop it. Run `docker compose stop mongo` here to stop just this database and preserve its volume.

## Project notes

- [Milestones](TASKS.md)
- [Architecture](docs/architecture.md)
- [Verification](docs/testing.md)
- [Development log](docs/development-log.md)
- [CodeZero experience](docs/codezero.md)

## Quality checks

Run the server and client offline suites with `npm test --prefix server` and `npm test --prefix client`. With PatchLog MongoDB running, run `npm run test:api --prefix server` for isolated HTTP tests. See [quality audit](docs/quality-audit.md) for failure exercises and local-use limitations.
