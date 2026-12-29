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

Requires Python 3. From the project root, run:

```text
npm run dev
```

Then open `http://localhost:4173/pages/login.html`.

The frontend configuration is centralized in `js/config/appConfig.js`. Keep `USE_MOCK_AUTH` enabled while using demo data; set it to `false` only after the Express API is available and its endpoints have been tested. `API_BASE_URL` is also configured there. Do not put passwords, tokens, or other secrets in frontend configuration.

The frontend currently uses its in-browser demo data by default. Demo sign-in
accepts any non-empty password. Use `admin@gymcare.test` for the Admin
dashboard or `user@gymcare.test` for the User dashboard. Public registration
creates User accounts only; admin accounts are never available through signup.
Registered demo users are stored in this browser.
With demo mode disabled, public signup calls `/auth/register`; the API must
create a `user` account and return its access token. The backend is not included
in this frontend project.

The shared English/Khmer language service lives in
`js/services/i18nService.js`. The header language selector (also available in
settings) updates the current view immediately and saves the choice in
`localStorage`. Interface labels and known system messages are translated;
member, trainer, class, plan, and other record content is kept as entered.

The existing optional API client defaults to `http://localhost:3000/api`. No backend
is included in this repository, so live API behavior cannot be verified here.
Set `USE_MOCK_AUTH` to `false` in `js/config/appConfig.js` only when the existing API server
is available and implements the corresponding `/admin/*` endpoints.
