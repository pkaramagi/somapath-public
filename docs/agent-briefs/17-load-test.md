# Job 17: Local load test

**Reader:** the lead agent and the owner (for the "can it handle 1,000 users?" question).
**Worktree and branch:** `git worktree add ../somapath-job17 -b job17-load-test s2-mathematics`, then `npm install`. Run the API alone on port 3109 in demo mode: `PORT=3109 MODEL_PROVIDER=mock GENERATE_RATE_LIMIT_PER_MINUTE=100000 npm run dev -w backend`. The high rate limit is set only in your shell for this test; never edit `backend/.env` or the config defaults.

## Goal

Measure how one SomaPath API process behaves under load **in demo mode** (no Muse calls), so we know where it breaks and what would need to change for many teachers at once. Muse latency and cost are a separate question; do not test them.

## Scenarios (use `autocannon` or `k6`, installed in your worktree)

1. `GET /api/health` and `GET /api/curriculum/objectives`: 10, 50 and 200 concurrent connections for 30 s each.
2. `POST /api/workbooks/generate` (demo, standard plan): 5, 20 and 50 concurrent for 30 s.
3. `POST /api/workbooks/export` student PDF (use a body captured from scenario 2): 2, 5, 10 and 20 concurrent for 30 s. PDF rendering is CPU-heavy; this is the scenario most likely to break.
4. `POST /api/zambia-ece/packs/export` whole pack: 2, 5 and 10 concurrent.
5. A mixed run that mimics teachers: per virtual user, generate, then preview the student PDF, then export both PDFs, with 5 s think time; ramp from 10 to 200 users over 5 minutes.

For each: requests per second, p50, p95 and p99 latency, error rate, peak memory (RSS) and CPU of the Node process (sample with `pidusage` or Windows performance counters), and whether the process stayed up.

## Output

`docs/reviews/LOAD-TEST.md`:
- the machine (CPU, cores, RAM, Node version);
- a table per scenario;
- the breaking point (the concurrency where p95 goes over 5 s or errors exceed 1%);
- what limits it (CPU on PDF rendering, memory, event-loop blocking: measure with `perf_hooks.monitorEventLoopDelay`);
- an estimate of how many concurrent teachers one process supports in demo mode;
- a short, concrete list of changes that would raise it (for example PDF rendering in worker threads, caching of identical exports, horizontal scaling behind a load balancer), each with the expected effect.

Commit the report and the load scripts on your branch.

## Rules

Read `AGENTS.md` and `docs/agent-briefs/README.md`. Demo mode only, no paid calls; never touch `backend/.env`; do not edit app code; stop only the servers you started.
