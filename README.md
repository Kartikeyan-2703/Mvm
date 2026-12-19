# Moveon Motors

## Repository layout

- [frontend](frontend/) contains the React app, public assets, Tailwind and Vite configuration. Production builds go to `frontend/dist/`.
- [backend](backend/README.md) contains the API, connection adapter, local services and backend tests.
- [database](database/README.md) contains the PostgreSQL schema migrations, migration engine and CLI.
- [shared](shared/) contains city data, validation, pricing and other modules used on both sides.
- [e2e](e2e/) contains Playwright tests against both services. [docs](docs/) contains requirements and verification notes.

## Local setup

Use Node 24.13 or later. Run commands from the repository root. The root npm workspace installs the frontend and common tools. The backend keeps its independent lockfile.

```powershell
npm ci
npm --prefix backend ci
npm run dev:local
```

Open http://127.0.0.1:5174 for the app with the local API. See the [admin walkthrough](docs/admin-local.md). For frontend development alone use `npm run dev` on port 5173. The frontend alone cannot accept submissions.

## Checks

```powershell
npx tsc --noEmit
npm run lint
npm run build
node backend/tests/production-bundle.mjs
npm run test:backend
npm run test:e2e
```

For hosting, run the build from the root and publish `frontend/dist`. Configuration for Vite still loads from the root. Only expose public values via VITE_ variables. See [production setup](docs/pending-setup.md).
