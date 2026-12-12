# CodeZero activity record

Four reviews were completed. CZ-02 reached planning and stopped before submission. The evidence below comes from the supplied activity accounts for CZ-01 and CZ-02 and the three supplied release reviews. CodeZero performed analysis, planning and some verification. Codex desktop implemented the application, wrote the corrections and ran the [independent release checks](quality-audit.md). The developer requested the Phase 8 review and limited changes to meaningful corrections. The dispositions below describe the working tree. Final developer acceptance is pending.

## CZ-01 — Architecture and dependency review · completed

**Objective and tools.** Check the foundation before adding persistence and CRUD. CodeZero used `list_repositories` and `get_repo_overview`. Only the initial README was indexed. `get_graph` returned zero nodes and edges. Working-tree `find_references` located the definition, import and call of `databaseIsHealthy` across database configuration and the health route. The review also covered startup, browser health presentation and the planned issue write path.

**Findings and decision.** No Critical or Major issue was reported. The developer carried the startup, connection styling and API recommendations into subsequent phases. All four are **already corrected**.

- [Startup](../server/src/server.js) rejects port zero and other invalid ports. [Header](../client/src/Header.jsx) derives styling from explicit health states.
- [Error middleware](../server/src/middleware/errorHandler.js) maps validation and lifecycle errors to 400 and 409. The [controller](../server/src/controllers/issueController.js) uses a conditional lifecycle write.

**Verification and limits.** CodeZero reported lint and HTTP 400, 404 and 503 checks. Live Docker connectivity and a populated dependency graph were unverified in this activity. Codex subsequently recorded six rejected port values, tested HTTP errors and concurrent writes, and exercised health states in the browser. See the [development log](development-log.md).

## CZ-02 — REST implementation plan · incomplete

**Objective and tools.** Plan CRUD on top of commit `2919530`. The reported repository index matched that revision. Dependency analysis traced [Issue](../server/src/models/Issue.js) to [issueLifecycle](../server/src/domain/issueLifecycle.js). Reference lookup covered `transitionIssue`. Reusing the existing schema and transition module was the basis for the API work.

**Failure and decision.** The command helper repeatedly failed before executing the plan-saving command.

> Failed to create unified exec process: helper_unknown_error: setup refresh had errors

The developer attributed this to Windows drive-root ACL provisioning for the approved-write helper. That diagnosis remains **unverified**. The plan was neither submitted nor approved in the interface. No completed plan artifact, application changes or tests are credited to CodeZero for this attempt.

**Outcome and verification.** The developer handed implementation to Codex desktop. Phase 2B reused both modules, added the REST routes and conditional writes, and passed 28 offline and 11 HTTP tests at that stage. Commit `825ab67` contains the API work. The developer reported CodeZero 2.3.0 in a dedicated VS Code profile and a ChatGPT-authenticated Codex CLI. The earlier default-profile inventory could not confirm that separate setup.

## CZ-03 — Release review · completed

**Objective and tools.** Trace failure recovery from React to MongoDB. `get_repo_overview(view="index")` reported `eb758cc` while the clean checkout was `2e0bcc4`. Phase 8 checked the Git delta. The intervening changes covered documentation, demo assets, the seeder and server manifest. Dashboard and API sources matched. `get_graph(level="file")` returned 20 nodes and 27 import edges. Local `find_references` covered `useIssueMutation`, `useIssues` and `updateIssue`.

**Scope and limits.** CodeZero checked App, Header, IssueDialog, the hooks, request and field helpers, Express startup through persistence, scripts, tests and architecture notes. It ran 28 server and 10 client offline tests and an in-memory probe. It reproduced the generic transport error and invalid rendering inputs. Duplicate persistence, conflicting counts and the failed recovery read were source-based scenarios. It did not run MongoDB integration, browser or build checks. No Critical or lifecycle-rule defect was reported.

**Decision, corrections and independent verification.** All four findings were confirmed against the review baseline. Codex addressed them in Phase 8.

| Finding | Disposition and evidence |
|---|---|
| 01 · Medium · Lost create response | **Corrected for same-draft retries.** A browser test dropped a saved 201 response. One click sent two POSTs and originally produced two rows. With a per-draft key, the repeat produced one row. An interrupted body also retained the draft and Check saved issues found one match. New drafts and deleted records fall outside the guarantee. |
| 02 · Medium · Stale totals | **Corrected.** The dashboard previously fetched totals separately. A MongoDB facet now feeds filtered rows and the global overview together. An HTTP test and two browser tabs verified the new row and count. |
| 03 · Medium · Deleted issue still editable | **Corrected.** [Mutation recovery](../client/src/useIssueMutation.js) treats an individual 404 as final. Only 409 needs a detail reload. A browser check retained unsaved text, disabled Save and showed the updated action on conflict. |
| 04 · Low · Invalid date or steps | **Corrected.** The [request helper](../client/src/api.js) checks timestamps and optional text before rendering. Malformed fixtures fail in [client tests](../client/api.test.js). |

## CZ-04 — Coverage and edge cases · completed

**Objective and tools.** Compare tested behavior with actual callers. Both the index and clean checkout were at `2e0bcc4`. Repository overview and file graph returned 21 nodes and 29 import edges. Working-tree reference searches covered `transitionIssue`, `useIssueMutation` and `prepareFields`. CodeZero compared the client form, hooks and helpers with the model, domain, routes, database probe, test harness, browser checklist and historical audit.

**Findings and limits.** CodeZero ran the same 38 offline tests successfully and inspected all 14 then-current HTTP cases. It identified strong schema, lifecycle, concurrency and isolation coverage. It ran no HTTP suite, browser or coverage instrumentation. These totals are separate review runs and do not measure line coverage.

**Decision and outcome.** Retain the deterministic concurrency harness. Add focused regressions and verify rendered flows separately. All seven suggested gaps were real at the baseline. They describe test coverage, without implying seven product defects.

| Recommendation | Independent Phase 8 follow-up |
|---|---|
| 1. Lost POST after persistence | Client simulation, HTTP replay test and actual browser disconnect exercise passed. |
| 2. Filtered rows and global counts | [HTTP regression](../server/tests/issueApi.test.js) and cross-tab filter check passed. |
| 3. Separate 404 and 409 | Helper regressions and both browser paths passed. |
| 4. Late search success or failure | **Unresolved automation gap.** Rapid input checked in browser. Controlled out-of-order completion and rejection remain unverified. No stale display defect confirmed. |
| 5. Invalid form submission | Browser check confirmed title focus, associated error and retained fields. The server log showed no extra POST. **Component automation remains open.** |
| 6. Connected but ping fails | HTTP regression controls one failed ping and checks 503 then 200, both with no-store. |
| 7. Malformed render fields | Client tests reject invalid dates and non-text steps. |

The Node suites exercise helpers and HTTP behavior. Mounted React component tests remain an accepted coverage limitation for this release.

## CZ-05 — Security and maintainability · completed

**Objective and tools.** Assess the local trust boundary. The indexed and clean local revisions matched `2e0bcc4`. CodeZero used `get_repo_overview(view="index")`, `get_graph(level="file")` (21 nodes, 29 import edges) and working-tree `find_references` for `readFields`, `transitionIssue` and `dropDatabase`. All three release reviews traced environment-derived service addresses manually because graph coverage was incomplete.

**Findings.** No confirmed vulnerability in the reviewed local paths. The review checked explicit MongoDB filters and escaped search, write allowlists, parser limits, generic errors, React text rendering, startup logs, configuration, lockfiles, lifecycle guards, cleanup and effect cancellation. Its verdict was ready for single-user loopback use. The tracked-text check excluded private files and Git history. CZ-05 did not run services, tests or dependency audits.

**Decision, verification and outcome.**

- M1 (Low) and M2 (Medium) duplicate CZ-03-04 and CZ-03-03. Both are **corrected** with the verification above.
- R1 (Low) was a potential drift risk. No mismatch was observed. A [contract test](../server/tests/issueModel.test.js) now compares priorities, maximum lengths, status labels' keys and next actions with the server definitions.
- R2 (Low) is an **accepted reproducibility limitation**. Compose retains the moving `mongo:8.0` tag. The [testing guide](testing.md) records the local image digest. A fresh image pull was not tested.
- **Accepted scope limits** include unauthenticated loopback services, full collection reads, ordinary same-field overwrites and process-default shutdown. CORS cannot authenticate direct clients. Public hosting needs separate security work.

Codex independently checked the configuration, lockfile metadata (168 client and 85 server entries), ignore rules, MongoDB health, isolated cleanup and npm audits. No CodeZero implementation work item or source edits were reported for CZ-03 through CZ-05. Assessment credit for the activities remains a decision for the evaluator.
