# TrạmLink · ET4711 Field Service

TrạmLink helps dispatchers assign maintenance jobs and review repairs. Technicians can check in, take photos and submit reports even when the job site has no signal.

[Open the dispatcher website](https://et4711-project.web.app/) · [Download the Android APK](https://et4711-project.web.app/downloads/TramLink.apk) · [Show the download QR code](https://et4711-project.web.app/downloads/TramLink.svg)

## Get started

**Dispatchers** — Sign in on the website or register with an invitation code. Create a technician account and share the login details privately.

**Technicians** — Open the APK on an Android 7.0+ phone and follow the installation prompts. Sign in online with the account your dispatcher provided. Allow location and camera access, then enable notifications for new assignments and rework.

## Complete a job

1. **Start a shift.** The technician starts a shift in the app so the dispatcher can assign work.
2. **Assign a ticket.** The dispatcher enters the device name and fault, marks the site on the map, sets a deadline and selects an on-duty technician.
3. **Check in.** The technician opens the job and taps **Start work** within 100 m of the site. GPS accuracy must be 50 m or better.
4. **Submit a report.** Use the in-app camera to take 1–5 photos before the repair and 1–5 afterward. Add notes about the work or materials and submit.
5. **Review the repair.** The dispatcher compares the photos and approves the report or requests rework with a reason. The technician can then correct the issue and resubmit.

**Working offline?** Open the assigned job before leaving coverage. The app queues check-ins, photos and reports. When you reconnect, open the app and wait for the report to reach `PENDING_REVIEW` before clearing app data or uninstalling.

## Architecture

| Component | Built with | Responsibility |
| --- | --- | --- |
| [Dispatcher website](web/) | React, Vite, Leaflet, Firebase Hosting | Map, dispatch and report review |
| [Android app](mobile/) | React Native, Expo, SQLite | GPS check-in, photo capture and an offline queue that syncs each ticket in order |
| [API](server/) | Node.js, Express, Firebase Admin SDK, Cloud Run | Verifies permissions, distance and ticket status, validates evidence and sends push notifications through FCM |
| [Firebase](firebase/) | Authentication, Firestore, Storage | User identity, real-time job data, photos and access rules |

Both clients sign in with Firebase and read Firestore directly under security rules. The phone uploads photos to Storage. Ticket changes and report submissions go through `/api/v1`, which Firebase Hosting forwards to Cloud Run.

[Data model](docs/02-data-model.md) · [Ticket lifecycle](docs/03-ticket-lifecycle.md) · [API contract](docs/04-api-contract.md) · [Permissions](docs/05-permission.md) · [Offline sync](docs/06-offline-sync.md)
