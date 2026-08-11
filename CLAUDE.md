# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Andon** is a downtime and defect tracking system for manufacturing. This repository
(`pc_andon_frontend`) holds the Vue.js frontend — the whole app, not just an app talking to itself:
it renders the operator interface, reports, and area administration, backed by the Express API in the
sibling `pc_andon_backend` repo.

**Andon is split across three sibling repositories checked out side by side on disk** —
`pc_andon_backend` (Express API + independent Node services), `pc_andon_frontend` (this one — note
this repo's own root **is** the frontend; there is no `frontend/` wrapper folder, `package.json`/
`src/`/`Dockerfile.prod` etc. sit directly here), and `pc_andon_dev` (deploy configs, `nginx/`,
`systemd/`, docs — no code, no compose files, no `Makefile`). There is no root monorepo; each repo is
built, versioned, and deployed independently. See `pc_andon_backend/CLAUDE.md` for the backend and
`../pc_andon_dev/DEPLOY.md` for the full deploy story.

**Runtime requirements:** Node.js 22, pnpm ≥ 10 (`engine-strict=true` in `.npmrc`). Both `.nvmrc` and
`.npmrc` live at this repo's root.

**There is no root `package.json` or `pnpm-workspace.yaml`** covering backend+frontend together — this
repo has its own `pnpm-lock.yaml` and is built/run independently (`pnpm run dev`/`pnpm run serve`, not
`pnpm --filter`). The local `pnpm-workspace.yaml` here exists only for pnpm's `onlyBuiltDependencies`,
not for cross-package linking to the backend repo.

## Commands

Package name `vue-auth`.

```bash
pnpm run serve       # Dev server on port 8080 (hot reload, talks to backend on http://localhost:20000)
pnpm run build       # Production build → /dist (also runs scripts/generate-version-file.js, see below)
pnpm test:unit       # Jest unit tests
pnpm test:e2e:run    # Cypress E2E headless
```

**Dev is not containerized** — no `docker-compose.dev.yml`/`Dockerfile.dev` in this repo. Run `pnpm
run serve` directly on the host; point `VUE_APP_BASE_URI` (`.env.local`/`.env.development`) at the
backend dev stack, which *is* containerized (`pc_andon_backend/docker-compose.dev.yml`, profile
`app`, port 20000).

## Architecture

```
Frontend (Vue 2 + Vuetify) → HTTP REST + WebSocket → Backend (Express, pc_andon_backend)
```

Communicates with the backend via Axios (`VUE_APP_BASE_URI`) and WebSocket
(`vue-native-websocket`). Production URL: `https://andon.agcru.ad`.

## Frontend Structure (`src/`)

Vue 2.7 + Vuetify 2.6 + Vue Router 3 + Vuex. Real-time updates via `vue-native-websocket`. Charts via `Chart.js` + `vue-chartjs`.

```
src/
├── api/           — Axios API clients
├── auth/          — auth helpers
├── components/    — 25+ feature component folders (charts, defects, layouts, shift-interface, etc.)
├── constans/      — legacy constants (typo in folder name, kept as-is)
├── constants/     — current constants
├── general-functions/ — shared utility functions
├── plugins/       — Vue plugins (Vuetify setup)
├── router/        — Vue Router config
├── store/         — Vuex store: modules/, schemas/, services/
├── styles/        — global SCSS
├── utils/         — frontend utilities (websocket.js, checkAppVersion.js, etc.)
└── views/         — page-level components (Andon/, Auth/, technical-information/)
```

## Key Environment Variables

`.env.local` / `.env.production`:
- `VUE_APP_BASE_URI` — backend URL (`http://localhost:20000` in dev, `https://andon.agcru.ad` in prod)

## Version check / stale-tab reload

`scripts/generate-version-file.js` runs as part of `pnpm run build` (`vue-cli-service build && node
scripts/generate-version-file.js`) and writes `dist/version.json` (`{ version }` from `package.json`).
`src/utils/checkAppVersion.js` fetches `/version.json` at runtime (`cache: 'no-store'`) and, if the
version differs from the bundle's own `packageJson.version`, force-reloads the page once (guarded by
`sessionStorage` so it doesn't loop) — this is how open tabs pick up a new deploy without a manual
refresh. `nginx/andon.conf` (in `pc_andon_dev`) serves `/version.json` with `no-cache`/`no-store`
headers so this check never sees a stale cached copy. **Don't reinvent a separate version file for
ops purposes (e.g. in the Dockerfile) — this one already exists and is wired end to end.**

## Docker & Deployment

Three compose files, all here (none in `pc_andon_dev`):

| File | Purpose |
|------|---------|
| `docker-compose.build.yml` | Builds `frontend-build` via `Dockerfile.prod` |
| `docker-compose.prod.yml` | One-shot `frontend` service, image from `REGISTRY_PROD`: copies built `dist` + tenant config to the host (`./dist:/output`, relative to this repo's own checkout — resolves to `/opt/andon/pc_andon_frontend/dist` on the prod server), then exits. No `profiles:` — always runs on `up` |
| `docker-compose.prod-bor.yml` | Same `frontend` service, but a plain local image tag (`andon-frontend-build:latest`, no `${REGISTRY}` prefix) — BOR has no route to the registry, see below |

`Dockerfile.prod` is shared with whatever process builds the prod image on the actual build server —
that process `git clone`s this same repo directly (flat, same layout as local; no monorepo wrapping
`frontend/` into a bigger checkout), so `COPY package.json ...`/`COPY . .` have no path prefix and work
identically everywhere, local or prod. Nginx config for local dev proxying is at
`devops/full_proxy.conf`; the deployed nginx config (`nginx/andon.conf`) lives in `pc_andon_dev`.

**Build image is tagged with the version from `package.json`** (`VERSION` in `Makefile`, read via
`grep`/`sed` — no Node.js needed on the build host), pushed to a registry as both `:<version>` and
`:latest`. **Prod always runs `:latest`** — it's not pinned to a specific version,
`docker-compose.prod.yml` pulls `${REGISTRY:-10.25.9.65:20007}/andon-frontend-build:latest`.
This is unrelated to the frontend's own internal `dist/version.json` mechanism above — that one is
about detecting a new deploy in already-open browser tabs, not the Docker image tag.

**Registry address differs by machine** — the registry itself lives only on the prod server
(`reportmgcgroup`, `10.25.9.65:20007`). `Makefile` has two constants: `REGISTRY_PROD` (`10.25.9.65:20007`,
used by default) and `REGISTRY_LOCAL` (`host.docker.internal:20007`). Reason: on the prod server
`dockerd` runs directly on the host, so its own IP resolves fine; on a Windows dev laptop, Docker
Desktop's `dockerd` runs inside a separate WSL2/Hyper-V VM with its own network namespace, so it can't
reach an SSH tunnel bound to the Windows host's `localhost` — only `host.docker.internal` (Docker
Desktop's bridge back to the Windows host) gets there. Pushing from a dev laptop therefore also needs
an SSH tunnel first: `ssh -L 20007:localhost:20007 user@10.25.9.65`.

`Makefile` here is fully self-contained — it never references `pc_andon_backend`, and vice versa:

- `make build` — `docker compose build` (normal layer cache), tags both `andon-frontend-build:<VERSION>`
  and `andon-frontend-build:latest` locally
- `make build-clean` — same, but `--no-cache` — use when you don't trust the cache, e.g. before a
  real deploy; costs a full re-download of every layer, don't run it routinely
- `make load` — tags and pushes `<VERSION>` and `latest` to `REGISTRY_PROD`, then removes the
  registry-tagged local aliases (the un-prefixed `andon-frontend-build:<VERSION>`/`:latest` build tags
  stay) — run this on the prod server
- `make load-local` — same, but to `REGISTRY_LOCAL` — run this from a dev laptop (needs the SSH tunnel above)
- `make prod-mgc` — `docker compose -f docker-compose.prod.yml pull` then `up -d --force-recreate`
  (pulls `latest` from `REGISTRY_PROD`) — run this on the prod server. The frontend image is
  tenant-agnostic (same `dist` for every site, `config.js` is generated from `BASE_URI`/etc. at
  container start — see below)
- `make deploy-mgc` — `load` + `prod-mgc` (on the prod server)

**BOR has no route to `REGISTRY_PROD`** (neither `pull` nor `push` reach it), so it doesn't share
`prod-mgc`/`deploy-mgc` — images travel there offline instead, via `docker-compose.prod-bor.yml`
(same `frontend` service, but image `andon-frontend-build:latest` with no `${REGISTRY}` prefix, since
BOR never talks to any registry):

- `make save-bor` — `docker save andon-frontend-build:latest` into `.build/andon-frontend-build-latest.tar`
  — run wherever `make build` ran, then copy the tar to the BOR server by hand (scp/USB/file share)
- `make prod-bor` — `docker compose -f docker-compose.prod-bor.yml up -d --force-recreate`, no pull —
  run on the BOR server itself, after `docker load -i andon-frontend-build-latest.tar`

There is no `deploy-bor` — the BOR flow spans two machines (build+save where there's a build
toolchain and internet, load+run on BOR itself) with a manual transfer step in between, so it can't
be one Makefile target.

Deploying both frontend and backend means running `make deploy-mgc` (or the `save-bor`/`prod-bor`
pair for BOR) in each repo separately (see `pc_andon_backend/CLAUDE.md`).

## Coding & Commit Conventions

See `AGENTS.md` and `.gitmessage` for full details. Summary:

- **Indentation:** 2 spaces (JS, Vue, CSS, JSON, YAML)
- **Line endings:** LF, UTF-8, final newline (`.editorconfig`)
- **Commits:** Conventional Commits — `type(scope): description` (max ~72 chars)
  - Scopes: `frontend`, `devops`, `deps`
  - Examples: `feat(frontend): add area filter`, `fix(frontend): correct shift-interface layout`
- **Vue components:** PascalCase filenames; store modules in `kebab-case` or `camelCase` matching surrounding folder
- **Do not commit:** `.env` files, coverage reports, IDE settings, `package-lock.json` (this repo uses pnpm)
