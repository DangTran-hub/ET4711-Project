# Frontend Architecture & Code Review Guidelines (React + Vite)

> **Purpose:** This document is the single source of truth for AI coding agents and developers when creating, modifying, or refactoring files in the React web frontend (`web/`). Following these rules keeps the codebase modular, predictable, and easy to review.

---

## 1. Core Architectural Principle: Feature-Based Modularity

Organize code by **business domain (feature)** rather than by technical file type alone. Everything related to a specific feature (UI components, hooks, API calls, helpers) lives together inside `src/features/<feature-name>/`.

* Keep `App.jsx` (or `App.tsx`) **thin** — only wire up global providers, top-level routing, and layout composition.
* Never dump API calls, complex `useEffect` logic, or multi-section JSX directly into `App.jsx`.

---

## 2. Standard Directory Structure

```text
src/
├── app/                      # App-wide providers (AuthProvider, etc.) and router setup
├── assets/                   # Static files (images, icons, global CSS)
├── components/               # Reusable, domain-agnostic UI components (Button, Modal, Badge, Spinner)
├── features/                 # Domain-specific feature modules
│   ├── auth/                 # Login page, auth guard, role verification, session hooks
│   │   ├── components/       # LoginForm.jsx, AuthGuard.jsx
│   │   ├── hooks/            # useAuth.js
│   │   ├── services/         # authService.js
│   │   └── index.js          # Optional public exports
│   ├── tickets/              # Ticket list, ticket cards, create/assign modals, SLA timers
│   │   ├── components/
│   │   ├── hooks/
│   │   └── services/
│   ├── map/                  # Dispatch map (Leaflet), markers, popups, list-map sync
│   │   ├── components/
│   │   ├── hooks/
│   │   └── services/
│   └── audit/                # Before/After acceptance drawer, photo comparison, approve/reject flow
│       ├── components/
│       ├── hooks/
│       └── services/
├── hooks/                    # Shared custom hooks used across multiple features
├── lib/                      # Third-party client configurations (firebase.js, apiClient.js)
├── utils/                    # Pure helper functions (formatDate.js, haversine.js, statusMaps.js)
├── App.jsx                   # Minimal root component (layout & routing only)
└── main.jsx                  # Application entry point
```

> **Note:** For TypeScript projects, replace `.js` / `.jsx` with `.ts` / `.tsx`. Only create folders when they actually contain files—avoid empty placeholder directories.

---

## 3. File & Folder Naming Conventions

| Entity | Convention | Examples |
| :--- | :--- | :--- |
| **Folders** | `kebab-case` or lowercase | `features/tickets/`, `components/ui/` |
| **React Components** | `PascalCase` (`.jsx` / `.tsx`) | `TicketCard.jsx`, `CreateTicketModal.jsx`, `AcceptanceDrawer.jsx` |
| **Custom Hooks** | `camelCase`, prefixed with `use` | `useAuth.js`, `useTickets.js`, `useSlaTimer.js` |
| **Services / API Modules** | `camelCase`, suffixed with `Service` or `Api` | `authService.js`, `ticketApi.js` |
| **Pure Utilities** | `camelCase` | `formatDate.js`, `haversine.js`, `statusMaps.js` |
| **Third-Party Configs** | `camelCase` inside `src/lib/` | `firebase.js`, `apiClient.js` |
| **Constants / Enums** | `UPPER_SNAKE_CASE` inside files | `TICKET_STATUS`, `API_BASE_URL` |

---

## 4. Boundary & Responsibility Rules (For Easy Code Review)

1. **Shared UI (`src/components/`) vs. Feature UI (`src/features/*/components/`):**
   * If a component knows nothing about project business rules (e.g., `Button`, `Modal`, `Badge`, `Spinner`), place it in `src/components/`.
   * If it references tickets, technicians, maps, or SLA states, place it inside the corresponding `src/features/<feature>/components/`.
2. **Separation of Concerns Inside a Feature:**
   * `components/`: Rendering UI and forwarding user events only. Keep JSX readable and focused.
   * `hooks/`: State management, `useEffect` subscriptions, and async side-effects.
   * `services/`: All network requests (`fetch` / `apiClient` / Firestore queries). Components should **not** hardcode API URLs or raw `fetch()` calls.
3. **Single Source of Truth for Endpoints & Error Handling:**
   * Define base API paths and Bearer Token injection once in `src/lib/apiClient.js`.
   * Branch error logic on `error.code` and HTTP status (never on human-readable `error.message`).
4. **No Circular Dependencies:**
   * Features may import from `src/components/`, `src/hooks/`, `src/lib/`, and `src/utils/`.
   * Avoid feature-to-feature circular imports. If two features need the same logic, lift it to `src/utils/` or `src/hooks/`.

---

## 5. Mandatory AI Agent Rules When Generating Code

Before generating or modifying code, every AI agent **must**:

1. **Place new files accurately** according to Section 2 and name them according to Section 3.
2. **Keep diffs minimal and focused:** Touch only the files required for the requested task. Do not refactor unrelated code unless explicitly asked.
3. **Always handle 3 UI states** for async data views: `Loading`, `Empty`, and `Error`.
4. **Prevent race conditions** in async `useEffect` calls (using cleanup flags/counters or `AbortController`).
5. **Preserve existing API contracts & data shapes** (`docs/02-data-model.md`, `docs/04-api-contract.md`). Never rename JSON fields or endpoints unilaterally.
6. **Verify after changes:** Run the build/lint check (e.g., `npm run build`) to ensure zero broken imports or syntax errors.