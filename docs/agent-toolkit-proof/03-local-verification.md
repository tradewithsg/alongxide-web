# Proof: local verification before the first deploy

Run on 13 December 2026 in the Claude Code session, after writing the backend and frontend
by following the skill's Gen 2 references (see `02-agent-log.md`).

```text
$ npx tsc -p amplify --noEmit        # Amplify Gen 2 backend definitions
(no errors)

$ npx tsc -b --noEmit                # React frontend, strict mode
(no errors)

$ npx vite build
vite v8.4.2 building client environment for production...
✓ 1648 modules transformed.
dist/index.html                   0.92 kB │ gzip:   0.48 kB
dist/assets/index-B2RXKaBQ.css  321.85 kB │ gzip:  32.50 kB
dist/assets/index-HLp-3fQl.js   905.39 kB │ gzip: 255.68 kB
✓ built in 1.00s

$ node scripts/check-public-config.mjs
[check-public-config] OK: live rules match (snapshot 2026-12-13T03:30:52.167Z).
```

The frontend check used a git-ignored stub `amplify_outputs.json`, as the real file is only
written by `npx ampx sandbox --once` (locally) or `npx ampx pipeline-deploy` (Amplify Hosting),
per `gen2-sandbox-secrets.md` and `gen2-hosting.md`.
