# Phase 1 smoke checks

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

These are manual checks. Automated tests belong to a later phase.
