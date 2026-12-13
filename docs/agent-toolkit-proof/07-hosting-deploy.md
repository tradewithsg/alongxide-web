# Proof: Amplify Hosting deploy

13 December 2026. The Hosting app was created in the Amplify console by the account admin,
following `gen2-hosting.md`: GitHub App installed for `tradewithsg/alongxide-web` only, branch
`main`, framework auto-detected as **Amplify Gen 2**, build output directory `dist`, a new
service role created by the console (the policy summary showed CloudFormation, STS, Systems
Manager, AppSync and CloudWatch Logs access, matching the reference's description of
`AmplifyBackendDeployFullAccess`), Node.js 22 as a live package update.

| | |
|---|---|
| App id | `d142bwd9mk2s8o` |
| Region | us-east-1 |
| Branch URL | `https://main.d142bwd9mk2s8o.amplifyapp.com` |

## Build 1: failed in the backend phase

```
# Executing command: npm ci --cache .npm --prefer-offline
npm error code EUSAGE
npm error `npm ci` can only install packages when your package.json and package-lock.json
          or npm-shrinkwrap.json are in sync. Please update your lock file with `npm install`
          before continuing.
npm error Missing: @opentelemetry/core@2.0.0 from lock file   (x4)
!!! Build failed
```

Cause: the lock file was written by npm 11.1.0 (local machine); the build image's Node 22
ships npm 10.9.9, which is stricter about dependencies bundled inside
`@aws-amplify/data-construct` and `@aws-amplify/graphql-api-construct`. Those bundles pin
`@opentelemetry/core@2.0.0` for their nested `@opentelemetry/resources` and `sdk-trace-base`,
and npm 11 had recorded the bundled `2.8.0` instead. Reproduced locally with
`npx npm@10.9.9 ci --dry-run`.

Fix: regenerated the lock file with `npx npm@10.9.9 install --package-lock-only`. The only
change is eight added nested entries; no version moved. `npm ci --dry-run` now passes under
both npm 10.9.9 and npm 11.1.0. Build spec unchanged apart from the Node 22 pin added earlier.

## Build 2: green

Triggered automatically by the push of the lock fix at 05:48 UTC; the branch URL served the
built app seven minutes later. The bundle points at the branch's own backend (a second Cognito
user pool and AppSync API, separate from the sandbox), exactly as `gen2-hosting.md` describes:
each branch deploys its own backend. Live at https://main.d142bwd9mk2s8o.amplifyapp.com.
