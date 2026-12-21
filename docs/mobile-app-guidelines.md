# Mobile App Development Guidelines (Expo / React Native / TypeScript)

These guidelines serve as the mandatory reference for AI coding agents and human reviewers when generating, editing, or refactoring code inside `mobile-app/`.

**Core Stack:** React Native (Expo SDK), TypeScript, Firebase (Auth, Firestore read + self-write `technicianLocations`, Storage create-only), Node.js REST API, `expo-location`, `expo-camera`, `expo-sqlite`.
**Target Platform:** Android (MVP v1.0). Use `Platform.OS` guards only when platform-specific behavior is strictly required (e.g., `mockLocationDetected`, keyboard handling).

---

## 1. Directory Structure (Feature-Based Modular Architecture)

Organize code by **business domain (`features/`)**, not by global file type. Keep `App.tsx` minimal.

```text
mobile-app/
├── assets/                   # Static images, icon.png, adaptive-icon.png, splash.png
├── src/
│   ├── app/                  # Navigation setup, Root Providers, Auth Guard
│   ├── components/           # Shared, domain-agnostic UI (Button, Badge, Card, EmptyState, Modal)
│   ├── config/               # Single Source of Truth for constants & env validation
│   │   └── constants.ts      # GEOFENCE_RADIUS_M, GPS_MAX_ACCURACY_M, SYNC_RETRY_BACKOFF_S, etc.
│   ├── features/             # Domain modules (isolated business logic & UI)
│   │   ├── auth/             # M-00: Login, Firebase Auth session, FCM token registration
│   │   ├── tickets/          # M-01 & M-02: Ticket queue, duty toggle, detail & GPS check-in
│   │   ├── reporting/        # M-03: In-app camera, watermark, compression, SHA-256, signature, submit
│   │   └── sync-queue/       # M-04: Offline queue (expo-sqlite), sequential background sync worker
│   ├── lib/                  # Third-party SDK initialization & wrappers
│   │   ├── firebase.ts       # Firebase Auth, Firestore (offline persistence OFF), Storage
│   │   ├── apiClient.ts      # REST API wrapper (auto Bearer token, 401 single retry, typed errors)
│   │   └── database.ts       # expo-sqlite connection, schema initialization & migrations
│   ├── hooks/                # Global reusable hooks (useNetworkStatus, useAppState)
│   ├── types/                # Shared TypeScript interfaces & enums (Ticket, Report, ApiError)
│   └── utils/                # Pure, side-effect-free helpers (haversine.ts, date.ts, uuid.ts)
├── App.tsx                   # Thin entry point: wraps providers and mounts Navigator only
├── app.json                  # Expo config, Android package name, permissions
└── eas.json                  # EAS Build profiles (preview -> APK)
```

### Inside a Feature Folder (`src/features/<feature-name>/`)
Only create subdirectories that actually contain files:

```text
src/features/tickets/
├── screens/                  # Screen components (TicketListScreen.tsx, TicketDetailScreen.tsx)
├── components/               # Feature-specific UI (TicketCard.tsx, DutyToggle.tsx)
├── hooks/                    # State & side-effects (useMyTickets.ts, useGeofenceWatch.ts)
├── services/                 # API, Firestore, SQLite, or hardware calls (ticketApi.ts)
└── index.ts                  # Public barrel export (expose only what other modules need)
```

---

## 2. One-Way Data Flow & Separation of Concerns

Enforce a strict unidirectional dependency chain inside every feature:

`screens/` (UI & events only) $\rightarrow$ `hooks/` (state, loading, error orchestration) $\rightarrow$ `services/` (API / Firestore / SQLite / Hardware)

* **Screens** must NOT contain raw `fetch()` calls, SQL queries, Firestore listeners, or heavy business calculations (e.g., Haversine math).
* **Shared Components (`src/components/`)** must remain domain-agnostic ("dumb" UI). Never import `Ticket` or `Report` types into `src/components/`.
* **Cross-Feature Imports:** Import from another feature only via its `index.ts` barrel export. Avoid circular dependencies.

---

## 3. Naming Conventions

| Artifact | Convention | Example |
| :--- | :--- | :--- |
| Feature folders | `kebab-case` | `sync-queue/`, `tickets/` |
| Screen components | `PascalCase` + `Screen` suffix | `TicketDetailScreen.tsx` |
| UI components | `PascalCase` | `TicketCard.tsx`, `StatusChip.tsx` |
| Custom hooks | `camelCase` + `use` prefix | `useGeofenceWatch.ts`, `useNetworkStatus.ts` |
| Services / API / Utils | `camelCase` | `ticketApi.ts`, `haversine.ts`, `uuid.ts` |
| Constants | `UPPER_SNAKE_CASE` | `GEOFENCE_RADIUS_M`, `PHOTO_MAX_BYTES` |
| Types / Interfaces | `PascalCase` | `Ticket`, `LocationPoint`, `ApiErrorResponse` |

---

## 4. Domain & Architecture Rules (Strict Enforcement)

1. **No Hardcoded Business Thresholds:**
   All operational limits must live in `src/config/constants.ts`:
   * `GEOFENCE_RADIUS_M = 100`
   * `GPS_MAX_ACCURACY_M = 50`
   * `GPS_POLL_INTERVAL_MS = 3000`
   * `DUTY_UPDATE_MIN_INTERVAL_S = 20` / `DUTY_UPDATE_MIN_DISTANCE_M = 50`
   * `PHOTO_MAX_BYTES = 8388608` (8 MB) / `MIN_PHOTOS_PER_PHASE = 1` / `MAX_PHOTOS_PER_PHASE = 5`
   * `SYNC_RETRY_BACKOFF_S = [5, 15, 60, 300, 900]` / `SYNC_MAX_ATTEMPTS = 8`

2. **Hardware & Library Isolation:**
   * Never call `expo-sqlite`, `expo-location`, `expo-camera`, or `fetch()` directly inside screen files. Wrap them in `src/lib/` or `features/<name>/services/`.
   * **Anti-Spoofing Camera Rule:** Always use `expo-camera` for in-app capture (`source = "IN_APP_CAMERA"`). **Never** add gallery/image-picker imports (`launchImageLibrary`).

3. **Data Format Consistency:**
   * Coordinates: Always use flat WGS84 objects `{ lat: number; lng: number }`. Do **not** use Firestore `GeoPoint`.
   * Timestamps in API/JSON: Always ISO 8601 UTC strings (e.g., `"2026-11-24T08:15:00.000Z"`).
   * Enums: Always `UPPER_SNAKE_CASE` (`OPEN`, `ASSIGNED`, `IN_PROGRESS`, `PENDING_REVIEW`, `APPROVED`, `REJECTED`).
   * Idempotency: Always generate UUID v4 on the client for `clientEventId` (check-in) and `clientReportId` (report submission).

4. **Offline Queue & Firestore Rules:**
   * **Disable Firestore Offline Persistence** inside `src/lib/firebase.ts` so it never conflicts with the custom `expo-sqlite` queue.
   * **Strict Causal Order in `sync-queue`:** Always sync `check-in` $\rightarrow$ upload images to Firebase Storage $\rightarrow$ call `POST /reports`.
   * **Error Handling:** If the server returns `422` (permanent business error) on a queued check-in, mark it `FAILED_PERMANENT` and block dependent report submissions. Only retry on network errors, `429`, or `5xx`.

5. **Environment Variables & API URL:**
   * Read backend URL from `process.env.EXPO_PUBLIC_API_URL`.
   * **Never** hardcode `localhost` or local LAN IPs (`192.168.x.x`) into committed source code.

---

## 5. UI & Code-Review Checklist

Before completing any task, the agent must verify:
- [ ] Every screen calling async data handles all 3 UI states: **Loading**, **Empty**, and **Error** (with retry action).
- [ ] `App.tsx` remains thin (providers + navigator only).
- [ ] No empty placeholder folders were created.
- [ ] All imports are updated cleanly with zero circular dependencies.
- [ ] TypeScript passes with zero errors (`npx tsc --noEmit`).