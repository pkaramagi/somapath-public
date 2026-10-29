# Hosting SomaPath

One Node process serves everything: the API under `/api` and the built frontend from `frontend/dist`. In development Vite serves the app and proxies `/api`; in hosting the backend does both, so there is one origin, no CORS traffic and one port to expose.

What makes that work (all in `backend/`):

- `STATIC_DIR` tells the server where the built frontend is. Any page address loads `index.html`; `/api/...` not-found answers stay JSON. Hashed assets are cached for a year, `index.html` is revalidated on every load.
- `TRUST_PROXY=true` makes the per-IP generation rate limit read the visitor's address from the proxy's `X-Forwarded-For` header. Set it only behind a proxy you control.
- The Content Security Policy allows the `blob:` PDF preview and the pdf.js worker, and upgrades insecure requests only when `FRONTEND_ORIGIN` is `https:`.

The API key stays in the server environment. It is never in the frontend bundle, in git or in logs.

## Option A: Modal (serverless container)

`modal_app.py` at the repository root builds a Node 22 image, runs the frontend build during the image build and starts the server as a web endpoint. Containers scale to zero when idle and start in a few seconds.

```powershell
pip install modal
modal setup
# Demo mode only (no key):
modal secret create somapath MODEL_PROVIDER=mock
# Or AI mode (the key is typed once here and stored by Modal, never in the repository):
modal secret create somapath MODEL_PROVIDER=meta MODEL_API_KEY=<your Meta key>
modal deploy modal_app.py
```

`modal deploy` prints the public address, `https://<workspace>--somapath-web.modal.run`. Add it to the secret as `FRONTEND_ORIGIN` and deploy again:

```powershell
modal secret create somapath MODEL_PROVIDER=meta MODEL_API_KEY=<key> FRONTEND_ORIGIN=https://<workspace>--somapath-web.modal.run --force
modal deploy modal_app.py
```

Useful commands:

| Command | Effect |
|---|---|
| `modal serve modal_app.py` | Temporary address that redeploys as you edit; stops when you press Ctrl+C |
| `modal app logs somapath` | Server logs (never contain prompts or generated text) |
| `modal app stop somapath` | Take the deployment down |

Before a demo or judging, set `min_containers=1` in `modal_app.py` so the first visitor never waits for a cold start, and deploy again. Costs are per container-second; at `min_containers=0` an idle deployment costs nothing.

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
| `MODEL_API_KEY` | the key, only in the host's secret store | AI (Muse) mode |
| `GENERATE_RATE_LIMIT_PER_MINUTE` | `5` | Paid calls per visitor IP per minute |

All other variables keep the defaults in `backend/.env.example`.

## Checklist before a public address

- [ ] `NODE_ENV=production`, `SHOW_UNVERIFIED_OBJECTIVES` unset or false.
- [ ] `FRONTEND_ORIGIN` is the exact public `https://` address.
- [ ] The key is only in the host's secret store; `backend/.env` is not in the image (`.dockerignore` excludes it).
- [ ] `docs/` is not in the image, so no copyrighted syllabus PDFs are served.
- [ ] Open the address on a phone: Choose, Generate draft, Show answers, Export, and the PDF preview must all work.
- [ ] `/api/health` returns `availableProviders` with `meta` when AI mode is intended.

## Signed scene pictures (Job 23 phase 1)

Image/SAM calls use only MODEL_API_KEY on Meta's host; BASETEN_API_KEY cannot draw/check pictures. Add a separate, high-entropy **SCENE_SIGNING_SECRET** (at least 32 characters) to the same Modal secret/runtime environment before enabling Meta in production. Keep it identical across containers and preserve it when editing other secret fields. Startup refuses production Meta image access without it. Never put it in a VITE variable or the image. Development generates an ephemeral process key if absent; saved pictures then safely revert to the labelled studio scene after a restart.

sharp is a backend runtime dependency. Do not omit optional native dependencies during npm ci/prune. The lockfile contains Linux glibc (Modal's Debian image) and Linux musl (Docker's Alpine image) packages. Test both clean image paths before deployment; the local Docker daemon was unavailable during Job 23. No Modal build or deployment was attempted.
