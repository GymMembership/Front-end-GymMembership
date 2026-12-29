# GymCare Frontend Structure Refactoring Plan

## Goal

Improve maintainability without changing the existing HTML, CSS, JavaScript, visual design, or Node.js + Express architecture. Refactor in small steps and verify the app after each step.

## Current architecture (from the supplied project)

```text
index.html                 Shared application shell
pages/                     Small route entry pages
css/                       Shared, dashboard, and responsive styles
js/app.js                  Main application and feature logic
js/router.js               Role-based page routing and shared-shell loading
js/components/             Small reusable UI helpers
js/services/               API client and data/business helpers
js/utils/                  Shared formatting and validation helpers
```

The current `app.js` is one IIFE with shared in-memory state. It contains authentication, mock API behavior, Admin rendering and actions, User workspace logic, and event binding. Trainers are profiles managed in the Admin workspace, not login roles; Users can browse those profiles. Because these functions share state and call one another, moving large blocks directly into separate files can break the application. Use small modules and dependency injection rather than copying functions blindly.

## Phase 1 – Centralize configuration (completed)

### Added: `js/config/appConfig.js`

- `API_BASE_URL` is now defined in one place.
- `USE_MOCK_AUTH` is now defined in one place.
- Keep mock mode enabled while the backend is unavailable.
- Do not put passwords, private keys, or secrets in frontend files.

### Updated: `js/app.js`

- Imports `USE_MOCK_AUTH` from the configuration module.
- Removed the local duplicate constant.

### Updated: `js/services/api.js`

- Imports `API_BASE_URL` from the configuration module.
- Request behavior is otherwise unchanged.

### Updated: `README.md`

- Documents the new configuration location and the demo-mode switch.

## Proposed target structure (gradual migration)

```text
Gym-Membership-Frontend/
├── assets/
├── css/
│   ├── style.css
│   ├── dashboard.css
│   └── responsive.css
├── docs/
│   └── STRUCTURE-REFACTOR-PLAN.md
├── js/
│   ├── app.js                     # bootstrap only, after migration
│   ├── router.js
│   ├── config/
│   │   └── appConfig.js
│   ├── state/
│   │   ├── appState.js            # shared state and persistence
│   │   └── adminState.js          # Admin workspace state, if needed
│   ├── components/
│   │   ├── modal.js
│   │   ├── navbar.js
│   │   ├── sidebar.js
│   │   └── toast.js               # extract from app.js
│   ├── features/
│   │   ├── auth/
│   │   │   └── authController.js
│   │   ├── admin/
│   │   │   ├── adminController.js
│   │   │   ├── adminRenderers.js
│   │   │   └── adminDialogs.js
│   │   └── user/
│   │       ├── userController.js
│   │       └── userRenderers.js
│   ├── services/
│   │   ├── api.js
│   │   ├── authService.js
│   │   ├── memberService.js
│   │   ├── membershipService.js
│   │   ├── classService.js
│   │   ├── trainerService.js
│   │   └── paymentService.js
│   ├── data/
│   │   └── demoData.js             # demo records only
│   └── utils/
│       ├── helpers.js
│       └── validators.js
├── pages/
├── index.html
├── package.json
└── README.md
```

Do not create empty folders just to match this diagram. Add a module when its code is actually moved there.

## File-by-file migration order

| Order | File | Planned change | Risk control |
|---|---|---|---|
| 1 | `js/config/appConfig.js` | Keep API URL and demo/live mode settings centralized. | Completed; no behavior change. |
| 2 | `js/app.js` + new `js/components/toast.js` | Extract toast display and its timer into a small reusable component. | Keep the same `#toast` element and message behavior. |
| 3 | `js/app.js` + new `js/data/demoData.js` | Move static demo catalogs and sample records out of the main controller. | Move constants only first; do not move state-mutating functions yet. |
| 4 | `js/app.js` + new `js/state/appState.js` | Extract default member state, storage key, safe loading, and persistence. | Preserve existing localStorage key and data shape for backward compatibility. |
| 5 | `js/app.js` + `js/features/auth/` | Move sign-in, sign-out, role checks, and auth view coordination. | Keep `authService.js` as the API-facing service; controller owns UI flow. |
| 6 | `js/app.js` + `js/features/admin/` | Move Admin renderers, dialogs, and actions into smaller modules. | Pass shared state and required callbacks explicitly. Do not duplicate state. |
| 7 | `js/app.js` | Remove the obsolete Trainer login/workspace flow; keep trainer profile management in Admin. | Preserve class assignments and User-facing trainer profiles. |
| 8 | `js/app.js` + `js/features/user/` | Move the User dashboard, calendar, bookings, payments, and profile UI logic. | Preserve booking rules and existing saved data. |
| 9 | `js/app.js` | Leave only application startup, controller creation, and initialization. | Run all role and navigation checks before deleting old code. |
| 10 | `README.md` and this plan | Document final module responsibilities and run/test instructions. | Keep documentation aligned with implemented code. |

## Rules for every migration

1. Make one small extraction at a time.
2. Move code; do not redesign the UI in the same change.
3. Do not create a second copy of shared state.
4. Keep existing HTML IDs and `data-*` attributes until the migration is complete.
5. Keep API calls in `services/`; keep DOM rendering and click handling in feature controllers/renderers.
6. Keep authorization enforcement in the Express backend. Hiding a frontend button is not security.
7. Run JavaScript syntax checks and test only the Admin and User login, registration, and logout flows after each step.
8. Do not disable mock mode until the real backend endpoints and response shapes have been verified.

## Validation after each step

- Run `node --check` on every changed JavaScript module.
- Run `npm run dev` from the project root.
- Open `/pages/login.html`, `/pages/admin.html`, and `/pages/member.html`.
- Test Admin and User demo sign-in and User-only public registration.
- Test navigation, refresh, browser Back/Forward, modal open/close, and logout.
- Confirm no existing local demo state is lost.

## Important items for the later workflow/business-logic phase

The project currently contains separate membership duration/price definitions in different modules and views. Reconcile those only in the business-logic phase, using the agreed GymCare plans (Daily, 1 Month, 3 Months, 1 Year) as the intended product rules. Do not mix that data correction into the structural extraction commits.
