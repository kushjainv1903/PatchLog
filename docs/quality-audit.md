# PatchLog quality audit

## Phase 8 release decision

**Ready for local single-user use. Submission pending.** The review began on clean main at `2e0bcc4`. GitHub reported a public repository and remote main matched that commit. Phase 8 changes are local. The [activity record](codezero.md) maps review IDs to decisions and separates CodeZero findings from Codex implementation.

### Evidence from the final working tree

- Fresh locked installs in a disposable copy and the existing checkout passed 29 server, 17 HTTP and 15 client tests. Lint and production builds passed. Compose validation, healthy loopback MongoDB, ping and the separate persistence smoke check passed.
- Both full and production-only npm audits returned zero reported vulnerabilities for each package. Both version-3 locks had registry URLs and integrity metadata for every package entry other than their roots. These checks do not cover the container image, Git history or private files.
- Both database hashes were identical before and after the audit. Development retained one issue and the demo database retained zero. Neither seed nor clean ran in Phase 8. All generated databases were verified removed. No databases with the test prefix remained.
- The eight earlier JPEGs decoded and their content matched the linked views. The five Phase 7 demo images and three earlier responsive checks remain historical captures.

### Isolated browser exercises

Codex ran React and Express on separate loopback ports with a fresh, uniquely named MongoDB database for each run. A temporary HTTP wrapper discarded the first successful create response after persistence. A single browser submission produced two POSTs and two rows before key protection. Repeating the experiment with the correction produced two POSTs and one row. Interrupting another response after headers left the draft and warning visible. Check saved issues found one match without repeating the write.

In another tab, selecting Open after creation showed the new row and both totals of one. A stale Resolve after a competing resolution and reopen showed the conflict alert, Open and Start work. A deleted edit retained the unsaved description with Save disabled. The wrapper would have refused a subsequent detail read. The request log showed no such read after the 404. Other checks covered whitespace validation and title focus, ordinary editing, search and confirmed deletion.

No new mobile, theme, assistive technology or controlled out-of-order network exercise was run in Phase 8. The current dashboard aggregation is intended for small collections. Retry protection lasts only while the keyed record exists and the draft retains its key. See [architecture](architecture.md) for the API contract.

### Assessment review

| Criterion | Evidence and remaining work |
|---|---|
| Functional MERN and integration | Browser, HTTP and database checks exercised the actual stack. |
| Quality and architecture | Separate startup, controller, schema, domain and UI modules. Contract checks guard duplicated client rules. |
| Problem solving | Controlled stale writes and interrupted responses reproduced failures and verified recovery. |
| CodeZero assistance | Four reviews and one incomplete planning attempt documented. Official credit remains unverified. |
| Functionality and testing | 61 tests plus separate browser and smoke exercises. Independent developer checks remain open. |
| Documentation | README, API, diagrams, screenshots and walkthrough checked against code. |
| Reproducibility | Fresh installs passed. Recheck the published final revision. The MongoDB tag can move. |
| Demonstration | Seeder and script available. Developer recording, review and sharing remain open. |
| Explainability | [Twenty practice questions](interview-guide.md) prepared. Personal rehearsal remains open. |

The official assessment form and full evaluator rubric were unavailable. Use the [submission checklist](../TASKS.md) and verify any specific evidence format, activity minimum, video requirements and deadline with the original instructions.

## Historical Phase 5 and 6 audit

Codex desktop reviewed clean main at 7ad0fbf. Baseline results were 28 offline server tests, 11 isolated API tests and four client tests passing. Lint and build passed.

## Findings recorded before changes

| ID | Severity | File and location | Evidence and impact | Proposed correction |
|---|---|---|---|---|
| Q1 | Medium | client/src/api.js, request response handling | A mocked 200 object passed as a list and reproduced "result.map is not a function". A 204 on a read also returned undefined and could leave loading stuck. | Check response shape and reserve 204 for DELETE. |
| Q2 | Medium | client/src/api.js, response.json catch | Catching all body read failures as null loses cancellation and timeout after headers. A timed-out write can have an unknown outcome. | Preserve abort reasons and tell users to check before retrying writes. |
| Q3 | Medium | client/src/IssueDialog.jsx, missing branch | A 404 followed by a missing read sets missing and unmounts the edit form, discarding text the user could copy. | Keep missing edits visible for copying and block saving. |
| Q4 | Low | client/src/IssueDialog.jsx, save feedback | An error appears above the form while the mobile dialog can be scrolled to the submit button. | Focus the error and scroll it into view. |
| Q5 | Low | client/src/style.css, header and filters | The compact header has limited room for longer connection messages. A selected 80-character project can crowd adjacent controls. | Allow status wrapping and constrain filter controls. |

## Corrections and regression results

Q1–Q4 were corrected in the API client and dialog. The browser now rejects unsupported issue responses, distinguishes canceled requests from timeouts, focuses failure messages and keeps deleted drafts available to copy with Save disabled. Q5 was preventive styling for long health and filter labels. At 320 pixels a selected long project can be shortened in the selector. The full project wraps in the issue card.

Final results were 28 offline server tests, 14 HTTP integration tests and 10 client tests passing. Six additional client tests cover response contracts, failed writes, cancellation, timeouts and retry. Three additional HTTP tests exercise protected and nested inputs, body limits, lifecycle versions and generic internal errors. Lint, production build and Compose validation passed. The API suite verified removal of its generated database.

## Failure exercises

- A separate frontend targeted a closed loopback port. The unavailable message and failed create retained the draft and focused the alert. A second instance of the actual Express app started with Mongoose disconnected. Health returned the degraded state and the list showed an error. After connecting the instance to an empty isolated namespace the indicator returned to Connected and Retry loaded the empty list. The namespace was absent from the final database inventory. The normal services stayed running.
- A real loopback HTTP response stalled after headers. The client timed out after 5037 ms. Automated timeout tests use simulated abort signals. The unexpected database error test replaces one model call, and the resulting HTTP 500 contains a generic message.
- In two tabs, resolving from stale state after another session reopened the issue showed a conflict and refreshed data. Editing after deletion showed the missing-record alert, retained unsaved text and disabled Save. The isolated API tests also cover concurrent deletion and an intervening full lifecycle cycle.
- Browser checks covered rapid search changes, project filtering, double-click creation yielding one issue, edit, start, resolve, reopen, cancellation and confirmed deletion. The QA record was removed and the final issue count was zero. The primary tab logged no browser errors.
- Checked both themes, theme persistence, long unbroken titles and project names, a 2000-character description, keyboard Escape, focus restoration and scrollable dialogs. At 1440, 1024, 768, 390 and 320 pixels the rendered page fit the viewport. Focus outlines and reduced-motion CSS were reviewed. Contrast was assessed visually. Physical devices and assistive technology were outside the automated checks.

## Security and consistency

Both package trees returned zero reported vulnerabilities for npm audit and npm audit --omit=dev. Tracked files included only the expected three documentation JPEGs as binary assets. Review of tracked configuration and source found no hardcoded secrets, unsafe HTML insertion or absolute workstation paths in application code. Ignore rules cover local environment files, builds and dependencies.

Express uses its default JSON limit (oversized request returned 413). The controller checks writable keys and string types before casting, builds explicit queries, escapes literal search patterns and rejects duplicate or nested filters. Validation and generic errors keep diagnostics out of responses. Browser output uses React text rendering. Loopback bindings and the configured development CORS origin are appropriate for the local scope.

The lifecycle guard matches status, resolvedAt and __v. Only real transitions increment __v. Repeated resolution retains its timestamp. Full candidate validation precedes the conditional write. Separate fields survive concurrent edits, a deleted record produces 404 and an intervening cycle produces 409.

## Accepted limitations

Local single-user use only. Authentication, authorization and public deployment hardening remain outside scope. The server waits for initial database connection before listening and exits on failure. Shutdown relies on process defaults without explicit request draining. Cross-session updates need refresh. The server guards its read-to-write interval, while simultaneous ordinary field edits use the last write. Global totals load the full collection. After an ambiguous write timeout, refresh before resubmitting. Independent developer verification remains open.

## Phase 7 release recheck

A clean local checkout passed 28 server unit tests, 14 HTTP integration tests and 10 client tests. Client lint and production build passed. Full and runtime-only npm audits reported zero vulnerabilities for both packages. These checks reflect the installed lockfiles and advisory data at verification time. The three earlier QA images are retained alongside five new live demo screenshots. The browser verified the seeded list, details, creation form, themes and mobile rendering. The failure exercises above are historical Phase 5 and 6 results.
