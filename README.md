# AlongXide Web

**Send an errand home to Nigeria. Pay into escrow. Watch it happen live.**

AlongXide Web is a companion web app to [AlongXide](https://alongxide.com), a Nigerian
errand and delivery marketplace that is already live. This app is the front door for the
diaspora: someone in London, Houston or Toronto posts an errand for a Nigerian city or
campus ("buy these items at New Benin market and deliver to my mum"), picks a runner
reward, pays into escrow (simulated in this prototype), and follows a live status timeline
until the recipient has the goods.

Built for the **AWS Amplify hackathon** on AWS Builder Center with **AWS Amplify Gen 2**
and the **`aws-amplify` skill from the Agent Toolkit for AWS**. Category: `#commercial-potential`.

> This repository and app are original work created for the hackathon and were not
> published anywhere before judging. Payments are simulated; no real money moves.

- Live app: https://main.d142bwd9mk2s8o.amplifyapp.com (AWS Amplify Hosting, us-east-1)
- Demo video: _unlisted link added at submission_
- Article: [ARTICLE.md](ARTICLE.md)

## What it does

1. **Describe the errand.** Free text, the way you would text a cousin. An optional AI step
   (Amazon Nova Lite on Amazon Bedrock, called from a Lambda function) turns it into a title, city,
   market and shopping list. Everything stays editable.
2. **See the real cost before paying.** A Lambda function applies AlongXide's published rules:
   1.5% requester fee on budget plus reward, 2% runner fee on the reward, minimum reward
   ₦500 in town and ₦300 on campus. The quote updates as you type.
3. **Post and fund escrow.** The errand appears to runners only once escrow is funded.
4. **Runner console.** A signed-in runner accepts the job, marks "at the market", uploads a
   receipt photo to S3, marks "on the way" and "delivered".
5. **Live timeline.** Every step is a `StatusEvent` row; the requester's browser holds an
   AppSync subscription and the timeline stamps in without a refresh.
6. **Confirm and release.** The requester confirms delivery; the reward (minus the runner fee)
   is released to the runner.

## Architecture

```
Browser (React 19 + Vite + TypeScript, @aws-amplify/ui-react Authenticator)
   │
   ├── Amazon Cognito user pool            amplify/auth/resource.ts     (email sign-in, no guest access)
   │
   ├── AWS AppSync GraphQL API             amplify/data/resource.ts
   │     ├── Errand, StatusEvent models  → Amazon DynamoDB tables
   │     ├── subscriptions (observeQuery) → live timeline and job board
   │     ├── quoteFees custom query      → AWS Lambda  amplify/functions/fee-quote/
   │     └── draftErrand custom query    → AWS Lambda  amplify/functions/parse-errand/
   │                                          → Amazon Bedrock (Amazon Nova Lite, Converse API)
   │
   └── Amazon S3 bucket                    amplify/storage/resource.ts  (receipts/<errandId>/…)

Deployed by AWS Amplify Hosting from GitHub: amplify.yml runs `npx ampx pipeline-deploy`
for the backend and `npm run build` for the Vite frontend.
```

### Amplify Gen 2 features used

| Feature | Where | Why |
|---|---|---|
| **Auth** (Cognito) | `amplify/auth/resource.ts`, `src/App.tsx` | Email sign-up/sign-in with the Authenticator; `preferred_username` as the display name. Unauthenticated identities disabled in `backend.ts`. |
| **Data** (AppSync + DynamoDB) | `amplify/data/resource.ts`, `src/lib/client.ts` | `Errand` and `StatusEvent` models with `hasMany`/`belongsTo`; owner and authenticated rules; `userPool` default auth mode. |
| **Real-time** | `src/components/Timeline.tsx`, `src/pages/*.tsx` | `observeQuery()` subscriptions drive the timeline, the requester dashboard and the runner job board. |
| **Functions** (Lambda) | `amplify/functions/fee-quote/`, `amplify/shared/fee-rules.ts` | `quoteFees` custom query; pure fee maths shared with the UI. |
| **Storage** (S3) | `amplify/storage/resource.ts`, `src/lib/actions.ts` | Receipt photos under `receipts/*`, shown with `getUrl()` in the timeline. |
| **Bedrock** (through Functions) | `amplify/functions/parse-errand/` | `draftErrand` custom query; tool use on Amazon Nova Lite turns free text into a structured errand. Optional; the form works without it. |
| **Hosting** | `amplify.yml` | Git-based CI/CD, backend and frontend in one build. |

### Fee rules

The numbers come from AlongXide's public configuration endpoint
(`https://api.sparrko.com/api/config`, read-only) and are snapshotted in
[`docs/alongxide-public-config.json`](docs/alongxide-public-config.json).
`npm run check:config` compares the compiled rules with the live endpoint and warns on drift;
it runs in the Amplify build but never fails it.

| Rule | Value |
|---|---|
| Requester (platform) fee | 1.5% of item budget + runner reward |
| Runner fee | 2% of the runner reward, deducted from the payout |
| Minimum runner reward | ₦500 in town, ₦300 inside a university campus |
| Total into escrow | budget + reward + requester fee |

## Run it locally

Prerequisites: Node.js 22+, npm, an AWS account with credentials configured
(`aws sts get-caller-identity` works), and a region (`AWS_REGION=us-east-1`).

```bash
npm ci
npx ampx sandbox --once      # deploys a personal cloud sandbox and writes amplify_outputs.json
npm run dev                  # http://localhost:5173
```

`amplify_outputs.json` is generated and git-ignored. The first sandbox in a new account and
region prints a one-time CDK bootstrap link; open it, bootstrap, and run the command again.
Tear down with `npx ampx sandbox delete`.

Other scripts: `npm run typecheck` (frontend and backend), `npm run check:config`,
`npm run build`.

### The optional AI step

`draftErrand` is a custom query backed by the `parse-errand` Lambda function, which calls
Amazon Nova Lite on Amazon Bedrock through the Converse API. The model answers by filling in a
tool schema, so the output is already structured, and the handler validates every field before
returning it. The IAM grant in `backend.ts` allows `bedrock:InvokeModel` on Amazon Nova models
only; change `BEDROCK_MODEL_ID` in `amplify/functions/parse-errand/resource.ts` to try another.

Why not the Amplify AI Kit's `a.generation()` route? It only accepts Anthropic models, and this
AWS account (registered in Nigeria) gets `Access to Anthropic models is not allowed from
unsupported countries` from Bedrock. The first version of this app used that route; the swap is
recorded in `docs/agent-toolkit-proof/06-bedrock-model-swap.md`. A new AWS account can start with Bedrock quotas
applied at zero in some regions, which surfaces as `ThrottlingException: Too many tokens per day`
on the very first call. Service Quotas showed zero in us-east-1 for this account and full
defaults in us-west-2, yet calls in us-west-2 were throttled the same way, so the restriction is
account-wide and lifts only on AWS's side (support case or account age). `BEDROCK_REGION` on the
function can redirect the call to another region if that ever helps.
If the model call fails for any reason the button shows a plain message and the rest of the
form works as normal. Bedrock is
pay-per-token (a fraction of a naira per draft on Nova Lite); everything else in this app sits
inside the AWS free tier at demo volumes.

## Deploy with Amplify Hosting

1. Push this repository to GitHub (public).
2. In the AWS console, open **AWS Amplify**, choose **Create new app**, pick **GitHub**,
   authorise, and select this repository and the `main` branch.
3. Amplify detects `amplify.yml`. Keep the defaults, let it create the service role
   (it needs `AmplifyBackendDeployFullAccess` for Gen 2 backends), and **Save and deploy**.
4. The first build takes about 10 minutes (CDK bootstrap, Cognito, AppSync, DynamoDB, S3, Lambda).
   The app is then live at `https://main.<app-id>.amplifyapp.com`.

Every push to `main` redeploys backend and frontend. Branch deploys give each branch its own
backend. See `.claude/skills/aws-amplify/references/gen2-hosting.md` for the CLI route.

## Built with the Agent Toolkit for AWS

Hackathon rule: use the Amplify skill from the Agent Toolkit for AWS while building, and keep
proof. The proof lives in [`docs/agent-toolkit-proof/`](docs/agent-toolkit-proof/):

- [`01-install-skill.md`](docs/agent-toolkit-proof/01-install-skill.md): the exact commands
  that installed the `aws-amplify` skill from `aws/agent-toolkit-for-aws` (commit
  `3d26129`) into this project at `.claude/skills/aws-amplify/`, which is committed here.
- [`02-agent-log.md`](docs/agent-toolkit-proof/02-agent-log.md): the agent's own log of
  which skill references it read and which rule from each shaped this code.
- [`aws-agent-rules.md`](docs/agent-toolkit-proof/aws-agent-rules.md): the toolkit's
  recommended rules file, also merged into [`CLAUDE.md`](CLAUDE.md) as the skill's
  Quick Start recommends.
- `screenshots/`: terminal and Claude Code screenshots taken during the build.

## Project structure

```
amplify/                 Gen 2 backend (auth, data, storage, functions, shared fee rules)
amplify.yml              Amplify Hosting build spec
src/                     React app: pages, components, lib (client, actions, format, places)
scripts/                 check-public-config.mjs (read-only drift check)
docs/                    public-config snapshot, Agent Toolkit proof
.claude/skills/          the Agent Toolkit aws-amplify skill, as installed
ARTICLE.md               hackathon article (500+ words)
DEMO_SCRIPT.md           demo video script and shot list
SUBMISSION_CHECKLIST.md  what to do by hand before and after submitting
```

## Known simplifications

- Escrow is simulated: funding and release only change status and stamp the timeline.
  Production AlongXide uses a licensed escrow provider.
- Any signed-in user can act as a runner and may update any errand. Production would use a
  Cognito group for runners and field-level authorization rules.
- Receipt photos are readable by any signed-in user (per-prefix access). Production would
  scope paths per errand participant.

## License

MIT. See [LICENSE](LICENSE).
