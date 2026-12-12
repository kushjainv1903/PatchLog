# PatchLog interview guide

Use the [demo](demo-script.md) to show one issue moving through its lifecycle. Then trace a PATCH request in the [architecture diagrams](architecture.md). Explain your own decisions and use the [activity record](codezero.md) for attribution.

## Product and architecture

**1. Why choose an issue tracker?** A useful bug report combines a symptom, reproduction steps, priority and progress. A small tracker demonstrates the full path from a React form to persistent data and gives us a concrete business rule to enforce.

**2. Why MERN?** The assessment requires it. React handles interactive views, Node runs the server, Express maps HTTP requests to handlers and MongoDB stores each issue as a document. Mongoose adds validation and timestamps. Plain CSS and native fetch keep the client small.

**3. How does one edit reach the screen?** [IssueDialog](../client/src/IssueDialog.jsx) prepares changed fields. The mutation hook calls PATCH through [api.js](../client/src/api.js). Express checks the ID, the controller validates and updates the document, and React requests the current dashboard again.

**4. Why separate startup from the Express app?** [server.js](../server/src/server.js) validates the port and waits for MongoDB. [app.js](../server/src/app.js) only assembles middleware and routes. Tests can import it and choose an isolated connection and a free port.

**5. Why use PATCH?** A priority change sends only priority. The [controller](../server/src/controllers/issueController.js) allows a fixed set of string fields, validates the resulting document and writes only supplied or derived values. DELETE returns 204 with no JSON body.

## Data integrity

**6. What are the allowed transitions?** Open → In progress → Resolved → Open. Resolve sets a server timestamp. Reopen clears it. Repeating a status preserves its resolution date. Open straight to Resolved returns 409.

**7. Why have both Mongoose and a domain function?** [Issue.js](../server/src/models/Issue.js) checks a document in isolation, including required fields and the relationship between status and resolvedAt. [transitionIssue](../server/src/domain/issueLifecycle.js) compares the old and requested states. A valid resolved document could still be an illegal next step from open.

**8. What makes the lifecycle write atomic?** One findOneAndUpdate matches the ID, prior status, resolvedAt and version. It sets the new state and date together and increments the version on a real change. A competing write can invalidate the match between validation and persistence.

**9. Why compare the version as well as the status?** An issue can go from open through the entire cycle and return to open while a request is paused. The status and null date match again. The version changed three times, so the earlier write fails.

**10. What can concurrent editors still overwrite?** The guard covers the server's read-to-write interval. Separate ordinary fields survive selective writes. For the same field, the last successful write wins. Detecting edits since the form opened would require a client-supplied precondition.

**11. How did a single click create duplicates?** A test dropped a successful response and the browser repeated the POST. A pending button alone couldn't prevent it. The [mutation hook](../client/src/useIssueMutation.js) keeps a UUID per draft. The server hashes it into an ObjectId and the unique ID prevents a second insert. An identical replay returns 200. Different create fields give 409. Closing the draft loses the key and deletion removes the stored protection.

## React and failures

**12. Where does state live?** [App](../client/src/App.jsx) owns filters and dialog selection. The form uses native inputs and reads FormData at submit. The hooks track request results, pending actions and errors. The header stores the theme preference locally when possible.

**13. How do you keep search responsive?** [useIssues](../client/src/useIssues.js) waits 280 ms when search text is present. A changed query cancels the timer and aborts the previous request. Path and refresh revision checks keep obsolete results out of the current list.

**14. How do filtered counts stay correct?** The dashboard asks for one MongoDB aggregation. One facet filters and sorts rows. The other projects every issue's status and project. React calculates totals and options from that overview, so a new row and its count arrive together.

**15. How does a 404 differ from a 409?** An individual mutation returning 404 means the record is gone. The edit draft stays copyable with Save disabled. On 409 the dialog reloads the current issue so the user can choose a valid action. Neither branch automatically repeats the write.

**16. How do you detect a database outage?** [databaseIsHealthy](../server/src/config/database.js) checks connection state and a bounded ping. The health route returns 503 if either fails. The header polls every 15 seconds and distinguishes that result from an unreachable API.

## Verification and tradeoffs

**17. How do you test without damaging local data?** Offline tests cover domain, model, client helpers and contract consistency. The [HTTP suite](../server/tests/issueApi.test.js) generates a unique loopback database, confirms absence, creates the collection, checks ownership during cleanup and verifies removal. A controlled pause before a real write makes concurrency tests repeatable.

**18. What security decisions matter here?** Keep services on loopback and secrets out of browser settings. Allowlist string inputs, escape literal search, reject oversized JSON, render text through React and hide unexpected server details. CORS limits browser access. Local processes can still call the unauthenticated API.

**19. What did the AI tools actually do?** CodeZero reviewed architecture, release behavior, coverage and security. It attempted API planning, but its helper failed before submission. Codex desktop implemented and tested the changes. The lost-response experiment shows how a review hypothesis was checked against actual behavior.

**20. What would you improve next?** Add deterministic component tests for late search results and form recovery. For larger collections, paginate rows, aggregate counts and measure query plans. For shared deployment, design authentication, permission checks, secure database access and transport protection before exposing the service.
