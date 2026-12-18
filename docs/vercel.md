# Deploy PatchLog on Vercel

Vercel serves the built React dashboard at `/` and routes `/api/*` to [one Node.js function](../api/patchlog.mjs). It uses the existing Express routes and reuses MongoDB connections while the function stays warm. After deployment you can close your terminal and turn off your computer.

## 1. Choose how to host MongoDB

**New database through Vercel** — Complete step 2 first. In the Vercel Marketplace select [MongoDB Atlas Native Integration](https://www.mongodb.com/docs/atlas/reference/partner-integrations/vercel/), choose a dedicated demo workspace on the Free plan if available and connect it to the new project. Review billing and network settings before confirming. The integration configures `MONGODB_URI` for you. Verify it appears in Production, then skip the manual URI instructions.

Atlas documents that this integration can allow connections from all IPs because Vercel's outbound IPs change. Credentials are still required. Use a separate cluster for demo data and choose restricted network access for sensitive workloads.

**Manual Atlas setup** — Use this alternative if managing the database yourself.

1. Create or select a cluster in [MongoDB Atlas](https://cloud.mongodb.com/). Choose a free option if available and check the price before confirming.
2. Under Database Access, create a database user with read and write access just to a new database named `patchlog`. Keep its credentials private.
3. Under Connect → Drivers → Node.js, copy the connection string. Set the database path to `/patchlog` before the query string. Replace the password placeholder, encoding special characters in the username or password. Keep Atlas's connection options.
4. Configure [Atlas network access](https://www.mongodb.com/docs/atlas/security/ip-access-list/) for the Vercel runtime. Your laptop's IP alone only permits your laptop. If you have [fixed Vercel outbound IPs](https://vercel.com/docs/networking/static-ips), allow those addresses. Default Vercel egress addresses can change. Use a supported network integration or a restricted egress setup for private data.

For example, if the URI ends in `/?retryWrites=true&w=majority`, change that ending to `/patchlog?retryWrites=true&w=majority`.

The local Docker database stays on your computer. A new Atlas database starts empty. Do not expose your local MongoDB port to the internet.

## 2. Import the GitHub repository

1. Open [New Project](https://vercel.com/new) and import `kushjainv1903/PatchLog` from GitHub.
2. Keep the root directory at `./`. Choose **Other** if asked for a framework. Leave the build, install and output overrides off so [vercel.json](../vercel.json) controls the build.
3. Use Node.js 24.x and confirm the production branch is `main`. Set up database access and protection as described below. If connecting Atlas after the first deployment, redeploy after the environment variable is available.

With [Vercel for GitHub](https://vercel.com/docs/git/vercel-for-github), pushes or merges to `main` trigger production deployments. Local edits only reach Vercel after you commit and push them. Use a separate database for preview deployments.

### Alternative for a local deployment through the CLI

Use PowerShell in the directory containing [vercel.json](../vercel.json). This approach uploads the working files when you deploy, including local changes that are absent from GitHub.

```powershell
npx vercel@latest login
npx vercel@latest link
```

Select your account or team. For a new project, decline linking to an existing project, name the new project and select `./` as the code directory. Use **Other** for the framework if asked. Keep the build and output overrides off. Choose Node.js 24.x in the project settings. Skip connecting Git until the deployment changes are on the branch you intend to publish.

The repository configuration installs the two locked npm packages separately, runs `npm run build --prefix client` and serves `client/dist`. Selecting only `client` or `server` as the root excludes part of the app.

## 3. Protect access and deploy

The Vercel function always uses [visitor isolation](../server/src/middleware/publicDemo.js). A first list request creates an empty workspace. Cookies must be enabled. Tabs on the same host and browser profile share the workspace. Losing the cookie loses access. There is no recovery or account login. Use disposable examples only.

- Access ends 24 hours after the workspace starts. MongoDB [TTL indexes](https://www.mongodb.com/docs/manual/core/index-ttl/) remove expired sessions, issues and rate counters asynchronously.
- Per IP address, the API allows 120 total requests per fixed minute, including at most 30 writes. Shared networks share these limits. HTTP 429 includes Retry-After. Set additional edge limits for high traffic because the application limiter still performs a database operation per attempt.
- Use a dedicated [Atlas database user](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/) with readWrite on the demo database alone. The function creates its own collections and indexes. It needs no Atlas administration privileges. Restrict network access once a stable outbound route is available. Verify connectivity before removing an existing rule.
- Existing documents in the original issues collection remain untouched. The public demo uses separate collections. Protect or retire previous deployment URLs and revoke superseded credentials once the new deployment is verified. Older releases may still expose the original shared tracker. See [Deployment Protection](https://vercel.com/docs/deployment-protection).

For a GitHub import with manual Atlas setup, add `MONGODB_URI` under **Settings → Environment Variables** for Production. Skip this if the Atlas integration has already added it. Keep it out of Git, screenshots and all `VITE_` settings. Leave `VITE_API_URL`, `PORT` and `CLIENT_ORIGIN` unset. Deploy or redeploy from the dashboard, then continue to step 4.

For the CLI alternative with manual Atlas setup, paste the Atlas URI only into the private value prompt.

```powershell
npx vercel@latest env add MONGODB_URI --environment production --sensitive
```

Once the database is connected and access settings are in place, deploy from the project root.

```powershell
npx vercel@latest deploy --prod
```

Repeat the CLI deploy command after changing production settings or local source files if you use this alternative.

## 4. Check the new production URL

| Path on the new domain | Expected result |
|---|---|
| `/` | PatchLog dashboard |
| `/api/health` | HTTP 200 and `{"status":"ok","mongodb":"connected"}` |
| `/api/issues?view=dashboard` | HTTP 200 with `items` and `overview` arrays |

Create a disposable issue and reload to confirm persistence. Open the same URL in a separate private browsing session. Verify that its issue count is zero and its project selector omits the first visitor's project. Delete the test issue from the original window. Both local development servers can stay stopped.

- **Vercel 404 at the homepage** — Check the current production domain, successful deployment, repository root and `client/dist/index.html` in the build. A deleted deployment's old URL may no longer work.
- **404 on API requests** — Confirm the upload included `api/patchlog.mjs`, `server/` and `vercel.json`. Check that the deployment contains a function for `/api/patchlog`.
- **503 from the API** — The function is running. Check the production URI, database user, password encoding and Atlas network access. Redeploy after changing environment variables.
- **Requests to localhost** — Confirm you deployed the updated production build and refresh the page. Local Vite development continues to use the local API by default.
