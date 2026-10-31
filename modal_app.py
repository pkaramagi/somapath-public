"""Deploy SomaPath on Modal (modal.com): one container runs the API and serves the built frontend.

First time:
    pip install modal
    modal setup                                  # signs in to your Modal workspace
    modal secret create somapath MODEL_PROVIDER=mock SHOW_UNVERIFIED_OBJECTIVES=false
    modal deploy modal_app.py                    # prints the public https://...modal.run address

For AI mode, edit the `somapath` secret privately in Modal's dashboard to add `MODEL_API_KEY`, `BASETEN_API_KEY`,
`SCENE_SIGNING_SECRET` (32+ random characters), `FRONTEND_ORIGIN` and the Baseten settings
(`BASETEN_MODEL_ID=meta-models/muse-spark-open-1026`, `BASETEN_REASONING_HEADROOM=2000`,
`MODEL_MAX_OUTPUT_TOKENS=8000`, `MODEL_TIMEOUT_MS=60000`), then run `modal deploy modal_app.py`.
Do not recreate the secret with `--force` unless you include every existing field, or earlier keys will be dropped.
`modal serve modal_app.py` gives a temporary address that reloads while you edit.
Teacher feedback is saved in the `somapath-feedback` Volume, one JSON file per response. Read it privately with
`modal volume ls somapath-feedback feedback` and `modal volume get somapath-feedback feedback ./feedback`.
See docs/hosting.md.
"""

import os
import subprocess

import modal

PORT = 3001

# Node 22 on Debian; Modal adds its own Python to run the function wrapper. Paths that
# .dockerignore excludes (node_modules, docs, tmp, .env) stay out of the image. The repository is copied
# into the image so npm can build the frontend during the image build, not on every container start.
image = (
    modal.Image.from_registry("node:22-bookworm-slim", add_python="3.12")
    .workdir("/app")
    .env({"TSX_TSCONFIG_PATH": "/app/backend/tsconfig.json"})
    .add_local_dir(".", "/app", copy=True, ignore=modal.FilePatternMatcher.from_file(".dockerignore"))
    .run_commands(
        "npm run check:lock",
        "npm ci --include=dev --include=optional",
        "npm run build -w frontend",
        "npm prune --omit=dev",
    )
)

app = modal.App("somapath", image=image)

# Feedback responses, one file per response so containers never overwrite each other. Modal commits the
# Volume in the background every few seconds and on shutdown. Created on first deploy.
feedback_volume = modal.Volume.from_name("somapath-feedback", create_if_missing=True, version=2)


@app.function(
    # The secret holds the server environment: MODEL_PROVIDER, MODEL_API_KEY, BASETEN_API_KEY,
    # SCENE_SIGNING_SECRET, FRONTEND_ORIGIN, BASETEN_MODEL_ID, BASETEN_REASONING_HEADROOM and any other
    # backend/.env.example variable. Keys never leave Modal and are never in this file or in git.
    secrets=[modal.Secret.from_name("somapath")],
    volumes={"/data": feedback_volume},
    cpu=1.0,
    memory=1024,  # A4 PDF rendering with embedded fonts and MathJax
    timeout=300,
    scaledown_window=600,  # extra containers can stay idle for up to 10 minutes
    min_containers=1,  # demo/judging: keep one warm; idle compute is billed (return to 0 afterwards)
)
@modal.concurrent(max_inputs=20)
@modal.web_server(PORT, startup_timeout=60)
def web() -> None:
    env = {
        **os.environ,
        "NODE_ENV": "production",
        "HOST": "0.0.0.0",
        "PORT": str(PORT),
        "STATIC_DIR": "../frontend/dist",
        "TRUST_PROXY": "true",
        "FEEDBACK_DIR": "/data/feedback",
    }
    subprocess.Popen(["node", "--use-system-ca", "--import", "tsx", "backend/src/server.ts"], cwd="/app", env=env)
