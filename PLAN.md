# Field Service App implementation plan

**Draft for approval · Academic demo · No implementation or deployment authorized by this document**

The first milestone is a dispatcher assigning a ticket on the web and the right technician seeing it in “My jobs” within **five seconds** on a connected Android phone, even when push fails. The finished demo must also survive an offline site visit, verify the evidence and let a dispatcher approve or request rework.

## Decisions to confirm

| Decision | Proposed outcome |
| --- | --- |
| Audience and access | Team-only demo accounts, Vietnamese UI, laptop and one Android phone on a tested hotspot |
| Deliverables | Live Firebase Hosting URL, Express API on Cloud Run, signed installable Android APK and repeatable local emulator setup |
| Offline guarantee | One previously loaded ticket through check-in, evidence capture, submission, process restart and automatic sync after reopening online |
| Cost and lifetime | Billing available, target zero spend, alerts before live use. Keep the demo online from rehearsal through grading |
| Completion | Automated checks, three successful physical-device rehearsals, sanitized backup recording and test results |

**Current status (2026-12-24).** 20 of 35 tasks complete. The live Android and web test reached `OPEN → ASSIGNED → IN_PROGRESS → PENDING_REVIEW → APPROVED`. Cloud Firestore confirmed that the ticket and its report both reached `APPROVED`. Physical-device rework, push delivery, end-to-end offline recovery and deployment still need verification.

**Scope.** Follow [AGENTS.md](AGENTS.md) and the [four scenarios and configuration](docs/01-overview.md). Exclude additional roles, account management beyond the two registration flows, cancellation, reassignment, priority levels, structured measurements, payments, inventory, chat, route optimization, multiple companies or languages, iOS and SLA escalation. Fraud checks reduce risk and cannot prove physical presence.

## Implementation sequence

Each checkbox is a separate task. Work in its assigned folder, verify the result, stop and report before starting another task. Record verification and any available commit reference in the project task log when assigned. If code conflicts with the design documents, stop and ask. Keep the documents unchanged.

Checked items track implementation unless the task explicitly requires verification. The pass criteria below track end-to-end verification separately.

### 1. Establish authenticated access

- [ ] **Firebase** — Run the existing emulator suite against an isolated demo project. Check rules and indexes against [permissions](docs/05-permission.md) and the [data model](docs/02-data-model.md). Cover cross-technician isolation, inactive accounts, protected writes, location ownership and Storage restrictions.
- [x] **Server** — Start Express with the public health endpoint, environment-specific Firebase Admin initialization, allowed web origins and the [API contract](docs/04-api-contract.md) error format. Verify Firebase ID tokens, role claims and active profiles before protected operations. (`e962302`)
- [x] **Web and server** — Invite dispatchers and let active dispatchers create technicians.
- [x] **Server** — Provide the account provisioning script. (`e297aac`)
- [ ] **Server** — Seed one dispatcher and two technicians for access tests. Use fictional data and keep credentials out of source control and logs. **Partial.** Cloud Firestore has one active dispatcher profile and one active technician profile.
- [x] **Web** — Add email/password sign-in and dispatcher access checks. (`e297aac`)
- [x] **Web** — Show the read-only dispatcher profile, counts for tickets created by the dispatcher, permissions and sign-out.
- [x] **Web** — Build the Vietnamese ticket dashboard with a prominent create action. Include loading, empty, error and signed-out states. (`3fad141`, `a83c7c4`)
- [x] **Mobile** — Add technician sign-in and Expo Router navigation. Require connectivity for first login and keep Firestore offline persistence disabled. (`e8ca0cc`, `b80a21d`)
- [ ] **Mobile** — Cache the profile and assigned tickets per account in SQLite for returning users. **Partial.** Tickets are cached by account. Profile caching remains open.

**Pass when** each user reaches the correct application, wrong-role and inactive users are refused, and the emulator rules suite passes.

### 2. Prove reliable dispatch first

- [x] **Server** — Implement ticket creation and assignment under `/api/v1/tickets`. Validate the SLA and coordinates, compute the deadline once and record lifecycle events. In a transaction, guard against competing assignments and recheck ticket state, technician eligibility and duty status. (`e962302`)
- [x] **Mobile** — Add Start shift and End shift. Update only the technician’s latest location while on duty, online and in the foreground, using the configured thresholds. Show a permission recovery path when GPS is unavailable. (`e1b02c2`)
- [x] **Web** — Implement the ticket creation form with device name, description, OpenStreetMap/Leaflet site selection and configurable SLA. Submit through Express. (`59de789`)
- [x] **Web / Server** — Verify a signed-in dispatcher can create a ticket in Cloud Firestore and confirm the returned ID, OPEN status and CREATED event. (`e962302`, `59de789`)
- [x] **Web** — Show on-duty technicians. If the last update is over 120 seconds old, show “signal lost” and require confirmation. Re-read state after a conflicting assignment. (`b8f949f`, `a83c7c4`)
- [x] **Mobile** — Listen for the signed-in technician’s assigned tickets, refresh on open and reconnect, and update the SQLite cache. Show details and sync state. A new assignment made while offline becomes visible on reconnection. (`e1b02c2`, `72c674e`)
- [ ] **Server** — Register device tokens, send FCM after assignment commits and remove unregistered tokens. Record send failures in ticket events and return `notificationSent: false` without undoing the assignment.
- [ ] **Mobile** — Register the physical Android device, handle notification permission denial and open the correct authorized ticket from a notification. Verify with a development build and real FCM.
- [ ] **Web** — Display a persistent send-failure warning from event history, including after reload. Distinguish a failed send from an accepted push whose delivery is unknown.

**Pass when** a connected foreground phone displays the assigned ticket within five seconds of assignment confirmation without refresh, including with push disabled. Test actual notification delivery separately. Verify only one competing assignment succeeds and another technician cannot see the ticket.

### 3. Make check-in reliable offline

- [x] **Server** — Implement check-in using the [ticket lifecycle](docs/03-ticket-lifecycle.md). Recalculate Haversine distance, verify ownership, state and GPS accuracy, and persist device and receipt times. Replay the first successful result for a repeated `clientEventId`. (`72c674e`)
- [x] **Mobile** — Implement the [SQLite queue protocol](docs/06-offline-sync.md) before sending any check-in. Preserve per-ticket ordering, stable IDs and offline delay information. Recover interrupted items on restart. Follow configured backoff, retry limits, token refresh and permanent error handling. (`72c674e`, `2c13079`)
- [x] **Mobile** — Show live distance on ticket details. Enable Start work only at or within 100 m with accuracy of 50 m or better. Show provisional check-in and pending sync distinctly. Block logout with unfinished queue items. (`72c674e`, `2c13079`)
- [x] **Mobile** — If server verification fails, block dependent items and explain the recovery in Vietnamese. Require a fresh online check-in and retaken evidence as specified in the sync protocol. Leave other tickets unaffected. (`72c674e`)

**Pass when** boundary tests cover exactly 100 m and 50 m plus values on both sides. Airplane mode and restart preserve queued work. Replaying a successful check-in creates one event.

### 4. Capture and submit evidence

- [ ] **Mobile** — Build one autosaving checklist with 1–5 in-app photos per phase, optional notes and optional signature. Save files durably and persist local references. Restore the draft after restart. Explain denied camera access and exclude gallery imports.
- [ ] **Mobile** — Capture the documented metadata. Apply time, GPS and compass watermark before hashing the final image. Enforce the configured file limit. Queue check-in, photos, optional signature and submission in order, using the same path online and offline.
- [x] **Server** — Implement report submission with the documented evidence checks, timestamp handling and anomaly flags. Validate stored file paths, content types, sizes and hashes. Commit the report, attempt count, latest report reference, ticket transition and event atomically. Deduplicate by `clientReportId`. (`72c674e`)
- [ ] **Mobile** — Show pending, sending, completed and actionable failure states. Reconcile interrupted uploads without overwriting existing evidence. Clear local submitted files and drafts only after confirmed server success.

**Partial mobile work.** In-app capture, watermarks, hashing, durable photos, ordered uploads and notes are implemented. A physical Android device recovered a failed upload and submitted both original photos without a retake. (`ed33e77`) Signature capture, restoring unsent notes and confirmed cleanup of submitted files remain open.
**Pass when** a cached ticket can be checked in, documented and submitted offline. Kill and reopen the app, reconnect and verify one complete report reaches `PENDING_REVIEW`. Repeat with a partial upload and a lost success response. Invalid evidence must leave ticket and report state unchanged.

### 5. Complete review and rework

- [x] **Server** — Implement approve and reject operations for the current pending report. Reject stale or conflicting reviews. Require a rejection reason and send the technician an FCM notification after rejection. Lock approved tickets. (`42368a7`)
- [x] **Web** — Compare before and after photos side by side with capture times, coordinates, flags, notes and signature. Require an extra confirmation to approve flagged evidence. Keep previous attempts available for review. (`42368a7`)
- [x] **Mobile** — Show the rejection reason even when push is missed. Start a blank report with fresh evidence and a new ID for the same technician, without a second check-in. (`72c674e`)

**Verification.** Live approval succeeded. Browser and emulator tests covered rejection, resubmission, previous attempts, flagged approval, competing approvals and simulated FCM failure. Real push delivery and rework on a physical phone remain unverified.
**Pass when** rejection followed by resubmission increments the attempt once, preserves the original report and returns to review. Approval prevents further changes.

### 6. Deploy and rehearse

- [ ] **Cloud setup** — Separate the hosted demo from local emulators. Confirm the project, billing account, budget alert recipients and spending thresholds before enabling paid services. Use restricted runtime identities. Never read, print or commit environment files or service account keys.
- [ ] **Firebase** — Deploy verified rules and indexes, prepare Storage and Authentication, and provision team accounts. Verify access isolation with staged data.
- [ ] **Server** — Deploy Express to Cloud Run. Verify health, authenticated requests and failure logs without recording tokens, raw evidence or precise locations. Capture the previous working revision for rollback.
- [ ] **Web** — Deploy the production Vite build to Firebase Hosting with the hosted API configuration. Verify HTTPS, direct navigation, sign-in and dashboard updates.
- [ ] **Mobile** — Build a signed Android APK with EAS against the hosted services. Install it on the presentation phone. Verify sign-in, FCM, camera, location and offline sync without a development server.
- [ ] **Release verification** — Run the full checklist below three times. Retain the last passing web release, API revision and APK together. If a release fails, restore the compatible set and repeat verification.

## Verification and demo

**Local checks (2026-12-23).** All 15 server, 16 mobile, 4 web and 6 Firebase rules tests passed. Web lint and build, mobile source lint and TypeScript passed.
| Check | Required evidence |
| --- | --- |
| Automated | Passing Firebase emulator suite, server and mobile tests for Haversine, state transitions, retries, ordering and duplicate prevention. Add missing test scripts. Run web lint/build and mobile lint/typecheck |
| Dispatch | Record assignment confirmation and first visible ticket times. Test missed push, failed send, stale location confirmation, off-duty rejection and reconnect |
| Offline | Verify draft restoration, restart during upload, duplicate request handling, exhausted retries and rejected check-in recovery |
| Review | Verify flagged approval confirmation, mandatory rejection reason, fresh resubmission and immutable approval |
| Hosted demo | Three successful runs using staged equipment and sample signatures. Record timings, build identifiers, outcomes and any failures |

**Live presentation, 5–7 minutes.** Begin signed in. Start a shift, create and assign a ticket, show “My jobs” updating live, demonstrate check-in, switch to airplane mode, capture evidence and submit. Restore connectivity, watch the report arrive and approve it. Show rework separately. Test GPS in the room beforehand and keep a sanitized outdoor recording available.

**After grading.** Retain the sanitized recording and test results. Verify the demo project and data boundaries before removing demo records, files and accounts and shutting down hosted demo resources. Confirm that billable resources are no longer running.

## Assumptions and risks

- The release targets a small team, a single offline site visit and manual deployment. Continuous sync while Android has terminated the app is outside the guarantee. The submission date is still unknown.
- Keep React/Vite, Expo Router, Express and Firebase. Check installed versions and matching official documentation before using APIs. Both clients declare Firebase 13 and mobile declares Expo SDK 58. Use `npx expo install` for Expo packages and document each new library’s purpose and Expo Go support.
- The design documents define all field names, enums, limits and retry behavior. Use UTC timestamps, WGS84 `{lat, lng}` coordinates and the existing API contracts. No new public endpoints or lifecycle states are proposed.
- Indoor GPS, network quality, missed pushes and cold starts can disrupt the presentation. Rehearse on the intended hotspot, check health beforehand and keep the recording ready. A ticket cannot be reassigned if its technician becomes unavailable.
- [Firebase Storage requires Blaze billing](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024). Budget alerts do not cap charges. Exact costs, cloud project access and the APK signing setup remain unverified.

**Next verification step** — Run the Firebase rules suite against the isolated demo project and record the baseline.
