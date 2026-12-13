# Agent log: how the Agent Toolkit `aws-amplify` skill shaped this app

Build session: 13 December 2026, Claude Code 2.1.345 (Claude desktop app, Code tab) on
Windows 11. Skill: `aws/agent-toolkit-for-aws` → `skills/core-skills/aws-amplify`
(metadata.version 3, commit `3d2612997c6e4d2741f9d9c01f26d24590cbd8aa`), installed into
`.claude/skills/aws-amplify/` (see `01-install-skill.md`).

The skill's `SKILL.md` has a "Gen 3 or Gen 2: Decide First" table and a "Which Reference to
Load" table. The references below were read in full and applied as follows.

| Step | Reference read | Rule applied here |
|---|---|---|
| Decide Gen 2 vs Gen 3 | `SKILL.md` | "Nothing, or no project: Gen 3 ... unless they ask for Gen 2 (`ampx`, `define*`)". The brief asked for `defineAuth`/`defineData`/`defineStorage`/`defineFunction` and AppSync real-time subscriptions, which the Gen 3 backend does not offer (`backend-available.md`: no file storage, Postgres only). Also `aws amplifygen3` is not in the installed AWS CLI 2.38.5. Decision: Gen 2. |
| Scaffold | `gen2-scaffolding.md` | Framework scaffolder first (`npm create vite@latest alongxide-web -- --template react-ts`), then the backend. The brownfield install path was used (`npm install -D @aws-amplify/backend @aws-amplify/backend-cli`, `npm install aws-amplify`) and `amplify/backend.ts` written by hand. `amplify/` and `src/` are siblings; `.gitignore` lists `node_modules/`, `.env*`, `amplify_outputs.json`, `.amplify/`. Unique `package.json` name `alongxide-web`. |
| Frontend config | `gen2-frontend-config.md` | `Amplify.configure(outputs)` once in `src/main.tsx` (React/Vite entry point), no `{ ssr: true }`. |
| Auth | `gen2-auth-backend.md`, `gen2-auth-web.md` | `defineAuth({ loginWith: { email: true } })`; guest access disabled via `cfnIdentityPool.allowUnauthenticatedIdentities = false`; `<Authenticator>` with `@aws-amplify/ui-react/styles.css` imported. |
| Data schema | `gen2-data-schema.md`, `gen2-data-relationships.md` | `a.schema()` with `Errand` and `StatusEvent`; `hasMany`/`belongsTo` declared on both sides with `errandId: a.id().required()`; top-level enums referenced with `a.ref()` and `.required()` on the ref (enums have no `.default()`); owner rules with `defaultAuthorizationMode: 'userPool'`; `a.json()` written as `JSON.stringify(...)`; `export type Schema = ClientSchema<typeof schema>`. |
| Data client, real-time | `gen2-data-client.md` | `generateClient<Schema>()` once at module scope (`src/lib/client.ts`); every call checks `{ data, errors }`; `observeQuery()` in `useEffect` with `return () => sub.unsubscribe()`; client-side sorting because `observeQuery` cannot sort server-side. |
| Function | `gen2-functions.md`, `gen2-functions-apis.md` | `defineFunction({ runtime: 22 })` (a number), `a.query().handler(a.handler.function(feeQuote))`, `allow.authenticated()`; no manual table grants on the handler function; errors returned as data (`valid: false, message`) because thrown errors reach the client as a bare message. `@types/aws-lambda` installed. |
| Storage | `gen2-storage.md`, `gen2-storage-client.md` | `defineStorage` with a path ending in `/*`, every rule ending in `.to([...])`, `allow.authenticated` as a PROPERTY (data uses `allow.guest()` as a method); per-resource files under a shared prefix `receipts/<errandId>/...`; `uploadData` + `getUrl` from `aws-amplify/storage`. |
| AI | `gen2-ai.md`, then `gen2-functions-apis.md` and the toolkit's `amazon-bedrock` skill | First built as `a.generation()` with `a.ai.model('Claude Haiku 4.5')` and a non-owner rule. The reference states generation routes accept only Anthropic models, and Bedrock refuses Anthropic models for this account's country (see `06-bedrock-model-swap.md`), so the AI step became a Lambda-backed custom query calling Amazon Nova Lite through the Converse API with tool use. Bedrock skill rules applied: Converse over InvokeModel, `maxTokens` set explicitly, adaptive retry, tool input validated as untrusted, IAM scoped to `bedrock:InvokeModel` on Nova ARNs only. |
| Sandbox | `gen2-sandbox-secrets.md` | `npx ampx sandbox --once` for agent/CI shells; `npm run dev` only after `amplify_outputs.json` exists; `AWS_REGION` set explicitly. |
| Hosting | `gen2-hosting.md` | `amplify.yml` with a backend phase running `npx ampx pipeline-deploy --branch $AWS_BRANCH --app-id $AWS_APP_ID`, frontend `baseDirectory: dist` for Vite, npm cache paths; service role with `AmplifyBackendDeployFullAccess`. |
| Rules file | `SKILL.md` + toolkit Quick Start | The toolkit's `rules/aws-agent-rules.md` merged into `CLAUDE.md`. |

Everything under `amplify/` was type-checked with `npx tsc -p amplify --noEmit` before the first
sandbox deploy. Screenshots of the Claude Code session and terminal are in `screenshots/`.
