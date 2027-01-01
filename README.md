# GymCare frontend

GymCare is a static HTML, CSS, and JavaScript fitness portal. The root
`index.html` contains the shared application shell; the files in `pages/` are
small entry points that load that shell, rather than copies of its markup.

## Project structure

```text
index.html
pages/
  login.html
  admin.html
  member.html
css/
  style.css
  dashboard.css
  responsive.css
js/
  app.js
  config/
    appConfig.js
  router.js
  components/
  services/
  utils/
assets/
  images/
  icons/
  logos/
```

GymCare has two login roles: Admin and User. Trainers are profiles managed by
Admins, not login accounts. Users can view trainer profiles and assigned
coaches while exploring classes.

## Admin workspace

The Admin workspace includes the dashboard, class schedule, member and
membership management, trainer directory, membership plans, payments,
reports, profile, and settings. Demo records and workspace edits are kept in
the browser so the pages can be explored without a database. Membership
remaining days and status are derived from each membership's expiry date.

Membership plan durations are Daily, 1 Month, 3 Months, and 1 Year. The payment
page can filter and export the visible demo records as CSV. Profile and display
preferences are saved locally; password changes are validated in the UI but
require an API endpoint to actually update credentials.

## Run locally

Start the backend, database, and Nginx-served frontend together from the
backend project so frontend API requests use the same-origin `/api/` proxy:

```powershell
cd Backend_GymMembership
docker compose up --build
```

Open `http://localhost:8080/pages/login.html`. The backend listens on port
`8000`, runs migrations and seed data on startup, and the frontend is served
by the Nginx container that proxies `/api/` requests to it.

The frontend configuration is centralized in `js/config/appConfig.js`.
`USE_MOCK_AUTH` is `false` for live API mode; set it to `true` to use local
demo data instead. `API_BASE_URL` uses the relative path `/api/v1`, which
expects the frontend to be served behind an Nginx reverse proxy for the API.
Do not put passwords, tokens, or other secrets in frontend configuration.
Use the admin email and password configured in the backend `.env`; public
registration creates member accounts only.

The shared English/Khmer language service lives in
`js/services/i18nService.js`. The header language selector (also available in
settings) updates the current view immediately and saves the choice in
`localStorage`. Interface labels and known system messages are translated;
member, trainer, class, plan, and other record content is kept as entered.

The shared API client sends the current bearer token on authenticated requests.
Admin classes, plans, members, subscriptions, trainers, and payments use the
corresponding FastAPI routes. Detailed attendance analytics are not provided by
the backend; the Admin reports page labels those panels as unavailable.
Set `USE_MOCK_AUTH` to `false` in `js/config/appConfig.js` only when the existing API server
is available and implements the corresponding `/admin/*` endpoints.
