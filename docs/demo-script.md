# PatchLog demo · about 2 minutes 45 seconds

Before recording, follow the [demo workspace setup](../README.md). Confirm the demo URL uses port 5187 and shows exactly 12 sample issues before using the counts below. Start with the light dashboard and clear filters. Keep the architecture diagram and a fresh terminal test summary ready. The words below are a suggested narration. Adapt the motivation to your own experience.

### 0:00–0:20 · Show the dashboard

“I chose an issue tracker because a bug report needs more than a title. I want to know where the problem happens, how to reproduce it and whether the fix is finished. PatchLog keeps that information together across projects. I built it with React, Express, Node.js and MongoDB.”

### 0:20–0:40 · Open the checkout retry example

“These totals show all twelve demo issues. I can click a title to inspect the report. Here a slow checkout can produce duplicate orders. The report includes the priority, the project and the steps someone else can follow.”

### 0:40–1:10 · Close details and click New issue

“Let me report another problem in Developer Portal. The CSV export drops the last row. I’ll add the expected and actual counts and give it medium priority. The server starts it as open.”

Use the following text, prepared in advance to save typing time.

- Title — CSV export drops the last row
- Project — Developer Portal
- Description — Ten records appear in the table. Only nine appear in the CSV.
- Steps — Filter to ten records, export CSV and count the data rows.

Click Create issue. Edit the new row and change its priority to high.

“Since this affects the accuracy of reports, I’ll raise the priority. Only the changed field goes back to the API.”

### 1:10–1:35 · Start work, resolve and reopen the CSV issue

“I’ll start work and resolve it. Resolved is the closed state. In details, I can see when it was resolved. If the problem comes back, I can reopen it. The server clears the resolution date and the counts update.”

### 1:35–1:58 · Filter and remove the walkthrough record

“I’ll search for CSV, select Developer Portal and high priority. The global totals stay visible while I narrow the list. Delete asks me to confirm the title first. I’ll remove just the report I created, clear the filters and switch to dark mode.”

### 1:58–2:24 · Show the architecture diagram

“React calls the Express API using fetch. Mongoose checks the shape of each issue. A separate JavaScript function checks the next status. When two updates overlap, MongoDB checks the previous state and version before writing. That lets the API reject a stale change even if the issue has moved back to its original status.”

### 2:24–2:45 · Show the latest test results and AI activity record

“The tests cover validation, client helpers and real HTTP requests against a temporary database. CodeZero reviewed the architecture, release risks, coverage and security. Its planning helper failed before submission. Codex desktop helped implement and test the fixes, including protection against duplicate creates when a response is lost.”
