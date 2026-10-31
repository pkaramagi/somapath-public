# Hosting SomaPath

One Node process serves everything: the API under `/api` and the built frontend from `frontend/dist`. In development Vite serves the app and proxies `/api`; in hosting the backend does both, so there is one origin, no CORS traffic and one port to expose.

What makes that work (all in `backend/`):

- `STATIC_DIR` tells the server where the built frontend is. Any page address loads `index.html`; `/api/...` not-found answers stay JSON. Hashed assets are cached for a year, `index.html` is revalidated on every load.
- `TRUST_PROXY=true` makes the per-IP generation rate limit read the visitor's address from the proxy's `X-Forwarded-For` header. Set it only behind a proxy you control.
- The Content Security Policy allows the `blob:` PDF preview and the pdf.js worker, and upgrades insecure requests only when `FRONTEND_ORIGIN` is `https:`.

The API keys stay in the server environment. They are never in the frontend bundle, in git or in logs.

Both container entry points start Node from `/app` and explicitly set `TSX_TSCONFIG_PATH=/app/backend/tsconfig.json`. This selects the backend's automatic JSX transform. Without it, `tsx` looks for configuration from the working directory and diagram/lesson-plan/test components can fail with `React is not defined`, even though the normal Vitest tests pass. See the [tsx Node CLI configuration](https://tsx.hirok.io/dev-api/node-cli). `backend/src/pdf-runtime.test.ts` exercises both workbook previews and both downloads in a separate Node/tsx process from the repository root, using the container's JSX configuration and prepared demo content only.

The first deployment at `https://pkaramagi1--somapath-web.us-east.modal.run` returned HTTP 200 for Home and health with Meta configured. A later demo smoke check reproduced learner-preview HTTP 500 while the answer key succeeded. The same failure reproduced locally without the backend tsconfig and both files rendered with it. Redeploy the updated container configuration to apply this fix; the public URL still serves the earlier deployment until then.

## Option A: Modal (serverless container)

`modal_app.py` at the repository root builds a Node 22 image, runs the frontend build during the image build and starts the server as a web endpoint. Containers scale to zero when idle and start in a few seconds.

```powershell
pip install modal
modal setup
# First smoke deployment in demo mode (no paid keys needed):
modal secret create somapath MODEL_PROVIDER=mock SHOW_UNVERIFIED_OBJECTIVES=false
modal deploy modal_app.py
```

`modal deploy` prints the public address, `https://<workspace>--somapath-web.modal.run`.

> **Important — do not overwrite existing secret fields:** `modal secret create somapath ... --force` replaces the entire secret and drops any field you omit (such as `MODEL_API_KEY`, `BASETEN_API_KEY` or `SCENE_SIGNING_SECRET`). Prefer editing the `somapath` secret privately in the Modal dashboard so existing keys and settings are preserved, or include every field from the table below when updating it.

### Modal `somapath` secret fields

| Field | Value |
|---|---|
| `MODEL_PROVIDER` | `mock` for the first smoke deployment; `meta` only for the authorised live stage |
| `MODEL_API_KEY` | Owner's Meta key, only in the Modal secret |
| `BASETEN_API_KEY` | Owner's Baseten key for the open Muse backup host (`meta-models/muse-spark-open-1026`), in the same secret |
| `SCENE_SIGNING_SECRET` | 32+ random characters, required in production when a Meta key is set (signs verified Muse Image + SAM 3.1 scene tokens) |
| `FRONTEND_ORIGIN` | Exact public `https://<workspace>--somapath-web.modal.run` address once known |
| `SHOW_UNVERIFIED_OBJECTIVES` | `false` |
| `GENERATE_RATE_LIMIT_PER_MINUTE` | `5` initially |
| `MODEL_TIMEOUT_MS` | `60000` (per-host cap within the 90-second shared request budget) |
| `MODEL_MAX_RETRIES` | `0` |
| `MODEL_MAX_OUTPUT_TOKENS` | `8000` with existing operation caps |
| `MODEL_REASONING_EFFORT` | `minimal` |
| `BASETEN_MODEL_ID` | `meta-models/muse-spark-open-1026` |
| `BASETEN_REASONING_HEADROOM` | `2000` |
| `ALLOW_CONTRIBUTOR_MODE` | `false` |

Keep `META_MODEL_BASE_URL=https://api.meta.ai/v1` and `META_MODEL_ID=muse-spark-1.3` for the primary host; do not point `META_MODEL_BASE_URL` at Baseten when intending Meta-first fallback. `modal_app.py` already sets `NODE_ENV=production`, `HOST=0.0.0.0`, `PORT=3001`, `STATIC_DIR=../frontend/dist` and `TRUST_PROXY=true`. After editing the secret in the Modal dashboard to add `FRONTEND_ORIGIN` (preserving `MODEL_API_KEY`, `BASETEN_API_KEY` and `SCENE_SIGNING_SECRET`), run `modal deploy modal_app.py` again.

Useful commands:

| Command | Effect |
|---|---|
| `modal serve modal_app.py` | Temporary address that redeploys as you edit; stops when you press Ctrl+C |
| `modal app logs somapath` | Server logs (never contain prompts or generated text) |
| `modal app stop somapath` | Take the deployment down |

`modal_app.py` is currently set to `min_containers=1` for the submission/demo period. After the next deployment, Modal maintains one warm container to reduce cold-start waits; additional containers can scale down after 600 idle seconds. Warm containers incur idle compute charges. After judging, change `min_containers` back to `0` and redeploy to allow all containers to scale down. This setting reduces startup delay, not the time Muse takes to generate content. See [Modal's cold-start guidance](https://modal.com/docs/guide/cold-start).

Rate limit: `GENERATE_RATE_LIMIT_PER_MINUTE` (default 5 per visitor IP per minute) applies in Modal as everywhere else. Each Muse call costs money, so keep it low on a public address.

## Option B: Docker on any host (VPS, Render, Railway, Fly)

`Dockerfile` and `docker-compose.yml` at the root build the same single-process image.

```powershell
docker compose up -d --build        # http://<server>:3001
```

Put the host's TLS proxy in front (Caddy example below) and set `FRONTEND_ORIGIN` to the public `https://` address. For platforms that build from a Dockerfile (Render, Railway, Fly), point them at the repository, set the environment variables from the table below, and expose port 3001.

```caddyfile
somapath.example.org {
    reverse_proxy 127.0.0.1:3001
}
```

## Environment variables for hosting

| Variable | Hosting value | Why |
|---|---|---|
| `NODE_ENV` | `production` | Refuses `SHOW_UNVERIFIED_OBJECTIVES=true` |
| `HOST` | `0.0.0.0` | Listen on the container's interface |
| `PORT` | `3001` | Port the container exposes |
| `STATIC_DIR` | `../frontend/dist` (relative to `backend/`) | Serve the built frontend |
| `TRUST_PROXY` | `true` | Correct per-visitor rate limiting behind a proxy |
| `FRONTEND_ORIGIN` | the public `https://` address | CORS and the HTTPS upgrade directive |
| `MODEL_PROVIDER` | `mock` or `meta` | Default mode; demo mode is always offered as well |
| `MODEL_API_KEY` | the Meta key, only in the host's secret store | Primary AI (Muse on Meta, `muse-spark-1.3`) |
| `BASETEN_API_KEY` | the Baseten key, only in the host's secret store | Backup AI host (`meta-models/muse-spark-open-1026`) on Meta service failures |
| `SCENE_SIGNING_SECRET` | 32+ random characters, only in the host's secret store | Required in production when a Meta key is set; signs verified scene tokens |
| `BASETEN_MODEL_ID` | `meta-models/muse-spark-open-1026` | Open Muse model ID on Baseten |
| `BASETEN_REASONING_HEADROOM` | `2000` | Extra completion token room for the open model's reasoning pass |
| `MODEL_TIMEOUT_MS` | `60000` | Per-host cap within the 90-second shared request deadline |
| `MODEL_MAX_OUTPUT_TOKENS` | `8000` | Ceiling above per-operation token budgets |
| `GENERATE_RATE_LIMIT_PER_MINUTE` | `5` | Paid calls per visitor IP per minute |

All other variables keep the defaults in `backend/.env.example`.

## Checklist before a public address

- [ ] `NODE_ENV=production`, `SHOW_UNVERIFIED_OBJECTIVES` unset or false.
- [ ] `FRONTEND_ORIGIN` is the exact public `https://` address.
- [ ] `MODEL_API_KEY`, `BASETEN_API_KEY` and `SCENE_SIGNING_SECRET` are only in the host's secret store; `backend/.env` is not in the image (`.dockerignore` excludes it).
- [ ] `docs/` is not in the image, so no copyrighted syllabus PDFs are served.
- [ ] Open the address on a phone: Choose, Generate draft, Show answers, Export, and the PDF preview must all work.
- [ ] `/api/health` returns `availableProviders` with `meta` when AI mode is intended.

## Signed scene pictures (Job 23 phase 1)

Image/SAM calls use only MODEL_API_KEY on Meta's host; BASETEN_API_KEY cannot draw/check pictures. Add a separate, high-entropy **SCENE_SIGNING_SECRET** (at least 32 characters) to the same Modal secret/runtime environment before enabling Meta in production. Keep it identical across containers and preserve it when editing other secret fields. Startup refuses production Meta image access without it. Never put it in a VITE variable or the image. Development generates an ephemeral process key if absent; saved pictures then safely revert to the labelled studio scene after a restart.

sharp is a backend runtime dependency. Do not omit optional native dependencies during npm ci/prune. The lockfile contains Linux glibc (Modal's Debian image) and Linux musl (Docker's Alpine image) packages.

## Native dependency build failures

A Modal build failed with `Cannot find native binding` because the lockfile lacked `@rolldown/binding-linux-x64-gnu`, although it listed the Windows binding. The missing Rolldown platform records have been restored at the existing version, without upgrading dependencies. Both container builders explicitly install development and optional dependencies before building, then prune development dependencies.

`npm run check:lock` checks the Linux x64 bindings for Rolldown, Tailwind Oxide, Lightning CSS and sharp, including nested dependency versions. It runs before container installs and as part of `npm run check`. If it fails after a dependency update, repair the affected lockfile metadata in a clean directory with no `node_modules`, preserving pinned versions; do not delete the project's lockfile or omit optional dependencies to bypass the failure.

Verification: the original lockfile fails the guard and the repaired lockfile passes. An isolated npm install dry run includes the missing Linux binding. Local `npm run check` passes typechecks, lint, all 1,055 tests and the frontend production build. These checks do not execute Linux binaries. A remote Modal rebuild remains required; the local Docker daemon and this session's Modal API connection were unavailable.

## Shared request deadline (Job 24)

All drafting HTTP handlers share one 90-second model budget, including Meta, Baseten and optional notes. `MODEL_TIMEOUT_MS` (default 60000) caps a host within that budget. Optional notes are skipped below 5 seconds remaining and capped at 8 seconds; prepared notes remain. Leave local validation/PDF response time within Modal's 150-second HTTP window; verify the actual remote route before release.

## Teacher feedback storage

`/feedback` saves each response through `POST /api/feedback` as one JSON file in the `somapath-feedback` Modal Volume (v2, created on first deploy, mounted at `/data`; `FEEDBACK_DIR=/data/feedback` is set in `modal_app.py`). Each file holds the checked answers, a random ID and the time received. No IP address, name, email or school details are stored, and responses are never sent to a model. The route accepts at most 8 KB and 5 responses per minute per address, and refuses unknown fields.

Read responses privately (they are not shown anywhere on the site):

```bash
modal volume ls somapath-feedback feedback
modal volume get somapath-feedback feedback ./feedback-responses
```

Keep downloaded responses out of the repository. Only quote a response publicly when `quoteAllowed` is `true`. Locally, set `FEEDBACK_DIR=.data/feedback` in `backend/.env` to try it (the folder is git-ignored).
