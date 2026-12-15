# Contributing to HumanCare Connect

These rules are for new code and for code you touch. Older code does not follow all of them yet; it is being
moved over in small, tested phases. Do not reorganise unrelated files inside a feature pull request.

## Where new code goes

### Backend

Use the feature-folder pattern that `backend/services/liveChat/`, `services/search/` and `services/whiteLabel/`
already follow:

| Layer | Location | Does | Does not |
|---|---|---|---|
| Route | `routes/<area>.js` | Declares paths, auth and rate-limit middleware, calls a controller | Query the database or hold business rules |
| Controller | `controllers/<feature>Controller.js` | Reads the request, calls services, shapes the response and status code | Talk to providers (S3, email, payments) directly |
| Service | `services/<feature>/*.js` | Business rules, database access, provider calls | Read `req` or write `res` |
| Model | `models/<Name>.js` | Mongoose schema and indexes | Business rules |
| Helper | `utils/*.js` | Small, generic, stateless functions used by several features | Feature logic (that belongs in a service) |

- Mount a new router in `backend/server.js` next to the related `app.use("/api/...")` lines.
- Read configuration from `process.env` in one place per feature (a `config.js` in its service folder).
- Background work goes in `jobs/`, started from the server; one-off maintenance goes in `scripts/`.

### Frontend

| What | Location |
|---|---|
| A new self-contained feature (pages, components, hooks, API calls together) | `src/features/<feature>/` |
| A page for an existing area | `src/pages/<area>/` (`admin/`, `doctors/`, `user/`, `partner/`, ...), not the top of `pages/` |
| A component used by several areas | `src/components/` |
| A hook or helper used by several areas | `src/hooks/`, `src/utils/` |
| Backend calls | Through `src/api.js` (the shared axios client) or a helper in `src/api/`; never a new axios instance |
| A route | `src/App.jsx`, lazy loaded, plus its metadata in `src/seo/routes.js` (the build checks this) |

- Use the `@/` import alias (Vite maps it to `src/`) in new components and pages instead of long `../../../`
  paths. Plain Node (`node --test`) does not know the alias, so files that a `*.test.mjs` imports keep relative
  paths.
- Keep a component's CSS next to it with the same name (`Thing.jsx`, `Thing.css`).
- Never put secrets in `VITE_*` variables; they are public in the bundle.

## Naming

| Kind | Style | Example |
|---|---|---|
| React component and page files | PascalCase, says what it is | `DoctorProfileCard.jsx` |
| Hooks | `use` + PascalCase | `useCategoryPrice.js` |
| Backend files (routes, controllers, services, utils) | camelCase | `appointmentController.js` |
| Mongoose models | PascalCase, singular | `Appointment.js` |
| Folders | camelCase or kebab-case, no spaces or apostrophes | `whiteLabel/` |
| Tests | Same name as the file under test | `bookingTime.test.js`, `ticketTime.test.mjs` |

Avoid names that do not say what the code does (`Aa.jsx`, `Demo.jsx`, `New.jsx`).

## Old and duplicate files

- Do not commit copies such as `-old.js`, `.v1.jsx` or `Thing2.jsx`. Git keeps the history; delete the old file
  in the same pull request that replaces it.
- Do not commit generated output, run logs, editor lock files (`~$*.xlsx`) or personal notes.
- Reports and write-ups go in `docs/`, not the repository root.

## Tests

- Backend: `node:test` files in `backend/tests/`, named `*.test.js`. Use the in-memory MongoDB helpers; never a
  real database.
- Frontend: `node:test` files named `*.test.mjs`, next to the code or in `frontend/tests/`.
- Prefer tests that call the code over tests that read source files as text. Text-matching tests break when
  code moves even though behaviour is unchanged.
- Never skip or delete a failing test to get a green build. Fix the cause, or raise it in the pull request.

## Branches and pull requests

1. Branch from `uat`: `feature/<short-name>`, `fix/<short-name>` or `refactor/<short-name>`.
2. Keep a pull request to one purpose. A structure change and a behaviour change go in separate pull requests.
3. Before opening it, run in each folder you changed: `npm run lint`, `npm test` and, for the frontend,
   a build.
4. Open the pull request into `uat`. CI must pass. Describe what changed and how you tested it.
5. After it is merged and tested on UAT, it goes to `main` (production).

Doctor enrollment changes go on the `doctor-enroll` branch only.

## Safety

- Never commit `.env` files, keys, tokens or real patient data.
- Never point local work, tests or scripts at the production database or live payment, email or SMS providers.
