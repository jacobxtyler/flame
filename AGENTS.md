# Repository Guidelines

## Project Structure & Module Organization

Flame is a self-hosted start page with an Express backend and React/Redux TypeScript frontend. `server.js` starts the API and WebSockets; `api.js` connects routes. Backend code lives in `routes/`, `controllers/`, `middleware/`, `models/`, and `utils/`. SQLite setup and migrations live in `db/`; runtime data belongs in `data/`.

Frontend code lives in `client/src/`, with components in `components/`, Redux logic in `store/`, and shared interfaces in `interfaces/`. Static assets live in `client/public/`. Backend regression tests live in `tests/`. Container definitions (`Dockerfile`, `Dockerfile.multiarch`, `Dockerfile.dev`, `docker-compose.yml`) are in the repository root; Kubernetes manifests are in `k8s/`.

## Build, Test, and Development Commands

Use Node.js 24, as specified in the README.

- `npm run dev-init`: install both dependency sets and initialize runtime directories.
- `npm run dev`: start the backend with Nodemon and the frontend development server.
- `npm run dev-server` / `npm run dev-client`: run either service separately.
- `npm start`: start the backend, defaulting to port 5005.
- `npm run build --prefix client`: create the production frontend bundle.
- `npm test`: run backend regression tests.
- `npm test --prefix client -- --watchAll=false --passWithNoTests`: run frontend tests without watch mode.

Behind a reverse proxy, `TRUST_PROXY` controls the client address used for rate limiting (see README). The README documents the dependency security verification procedure, including the npm `overrides` and pins in both `package.json` files and the known remaining React Scripts advisories. Never run `npm audit fix --force`; commit both refreshed lockfiles when updating dependencies. Node is not required on the host: npm commands can run in a `node:24-alpine` container with the repository mounted.

## Coding Style & Naming Conventions

Follow `.prettierrc`: two spaces, single quotes, parenthesized arrow parameters, 80-column wrapping, and ES5 trailing commas. Backend modules use CommonJS; frontend modules use ES imports and strict TypeScript. Use PascalCase for React components and matching `Component.module.css` files; use camelCase for functions and controller filenames. Frontend ESLint extends `react-app` and `react-app/jest`; Prettier is a client development dependency.

## Testing Guidelines

Backend tests use `node:test` and strict assertions; name files `tests/*.test.js`. Frontend tooling provides Jest and React Testing Library; use `*.test.tsx` for component tests. No coverage threshold is configured. Add regression tests for behavior changes, restore modified environment variables, and manually check affected UI flows.

## Commit & Pull Request Guidelines

History includes concise imperative messages and prefixes such as `fix:` and `chore:`. Follow those patterns. Describe the problem, resulting behavior, and validation in PRs; link relevant issues and include screenshots for visual changes. Respect the README's focus on app categories and reproducible bug fixes.

## Configuration & Data

Keep passwords and secrets out of commits. Supply `PASSWORD` or `PASSWORD_FILE` at runtime. Back up persistent SQLite data before migration or deployment changes.
