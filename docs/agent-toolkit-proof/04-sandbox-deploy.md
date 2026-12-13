# Proof: first successful sandbox deploy

`npx ampx sandbox --once` in `us-east-1` (after the one-time CDK bootstrap from the Amplify
console, exactly as `gen2-sandbox-secrets.md` describes). Account id redacted.

```text
Amplify Sandbox
  Identifier:   trade
  Stack:        amplify-alongxideweb-trade-sandbox-6e793c1b04
  Region:       us-east-1
5:08:49 AM Synthesizing backend...
5:09:03 AM ✔ Backend synthesized in 14.31 seconds
5:09:03 AM Running type checks...
5:09:47 AM ✔ Type checks completed in 44 seconds
...  (CloudFormation: auth, data, storage, function nested stacks)
5:14:03 AM ✔ Deployment completed in 236.548 seconds
5:14:05 AM File written: amplify_outputs.json
```

What the generated (git-ignored) `amplify_outputs.json` contains, in outline:

```json
{
  "version": "1.5",
  "auth":    { "aws_region": "us-east-1", "user_pool_id": "us-east-1_...", "unauthenticated_identities_enabled": false },
  "data":    { "default_authorization_type": "AMAZON_COGNITO_USER_POOLS",
               "model_introspection": { "models": ["Errand", "StatusEvent"], "queries": ["quoteFees"], "generations": ["parseErrand"] } },
  "storage": { "bucket_name": "amplify-alongxideweb-...-alongxidewebreceiptsbuck-..." }
}
```

The first attempt had failed at synthesis with `Syntax Error: Expected Name, found Int "2"`: the
Bedrock system prompt contained a double-quoted example, and Amplify embeds that prompt in a
GraphQL directive string. Removing the quotes fixed it (commit 35b157a).
