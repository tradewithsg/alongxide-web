# Proof: moving the AI step from Claude Haiku 4.5 to Amazon Nova Lite

13 December 2026. The sandbox deploy succeeded, but the "Draft the form from this" button
returned only AppSync's generic `A custom error was thrown from a mapping template.` The IAM
user used for the sandbox has no Bedrock or CloudWatch permissions, so the real error had to
come from the Bedrock console, signed in as the account admin.

## What the console showed

Playground, Claude Haiku 4.5, prompt `hello`:

```
ValidationException
Access to Anthropic models is not allowed from unsupported countries, regions, or territories.
Please refer to https://www.anthropic.com/supported-countries for more information on the
countries and regions Anthropic currently supports.
```

The use-case form for Anthropic models was submitted first and did not change the result.
The account is registered in Nigeria, so no Anthropic model is callable from it, from the
console or from AppSync.

## What the skill said

`gen2-ai.md`, line 9: "`a.generation()` routes MUST use an Anthropic (Claude) model.
`a.conversation()` routes take any supported model (Nova, Llama, Cohere and Mistral are
conversation-only)." A conversation route is multi-turn chat with its own UI and owner rules,
which is not what a one-shot form filler needs. The same reference points to
`gen2-functions-apis.md` for logic the app calls through a custom query.

The toolkit's `amazon-bedrock` skill (installed by the `aws configure agent-toolkit` wizard)
was loaded for the Lambda side: Converse API over InvokeModel, `maxTokens` always set, adaptive
retry on the client, tool-use pattern from `sdk-converse-api-typescript.md`, and model output
treated as untrusted input.

## What changed

| File | Change |
|---|---|
| `amplify/functions/parse-errand/resource.ts` | New `defineFunction` (Node 22, 30 s, 512 MB) with `BEDROCK_MODEL_ID=us.amazon.nova-lite-v1:0`. |
| `amplify/functions/parse-errand/handler.ts` | `ConverseCommand` with a `draft_errand` tool schema and `toolChoice: { tool }`; every field validated and clipped; failures returned as `{ error }` data. |
| `amplify/data/resource.ts` | The query is now `draftErrand: a.query().handler(a.handler.function(parseErrand))` returning the `ParsedErrand` custom type; the `a.generation()` route is gone. |
| `amplify/backend.ts` | `parseErrand` added to `defineBackend`; `addToRolePolicy` with `bedrock:InvokeModel` on `foundation-model/amazon.nova-*` and the account's `inference-profile/*.amazon.nova-*`. |
| `src/pages/NewErrand.tsx` | `client.generations.parseErrand` became `client.queries.draftErrand`; `data.error` shown to the user. |
| `package.json` | `@aws-sdk/client-bedrock-runtime` added; `aws-cdk-lib` and `constructs` pinned as dev dependencies for the IAM statement. |

Cost note: Nova Lite is priced per token at a small fraction of Claude Haiku; a draft is well
under one naira. Nothing else in the app leaves the free tier at demo volumes.

## One redeploy failure on the way

The first redeploy kept the query name `parseErrand`. CloudFormation's pre-deployment validation
failed the data stack's function nested stack with `Validation failed with 1 error(s)` and no
resource detail reachable from the sandbox IAM user. The most likely cause (unverified: the sandbox user's
`cloudformation:DescribeEvents` call was denied): the old `a.generation()` route had created an
`AWS::AppSync::Resolver` for `Query.parseErrand` in a different nested stack, which is only
deleted in the clean-up phase after the new stack is updated, so a new resolver for the same
field cannot be created in the same operation. Renaming the query to `draftErrand` (which also
matches the button text) made the next deploy succeed; a fresh deploy such as the Amplify Hosting
branch never had the old route.

## Result on the sandbox: the function works, the account is throttled

Second redeploy succeeded. The Lambda now logs the Bedrock error (name, message, HTTP status;
never the request text) and the direct invocation with `aws lambda invoke --log-type Tail`
showed, for every Amazon Nova model tried (`us.amazon.nova-lite-v1:0`, `amazon.nova-lite-v1:0`,
`amazon.nova-micro-v1:0`, `us.amazon.nova-micro-v1:0`, `amazon.nova-pro-v1:0`,
`us.amazon.nova-2-lite-v1:0`):

```
ThrottlingException (HTTP 429): Too many tokens per day, please wait before trying again.
```

on the very first request of the day, after zero prior usage. This is the Bedrock tokens-per-day
quota, which a new AWS account starts with at a very low or zero applied value. The code path is
right (IAM, model id, Converse request all accepted); the account admin raises the quota in
Service Quotas (Amazon Bedrock, "tokens per day" for the model) and the same deployment then
works without a redeploy. The button shows the message as data in the meantime.

## Attempt: call Bedrock in us-west-2 (did not help)

Service Quotas, read as the account admin, showed every Amazon Nova Lite quota in us-east-1 with
an applied account-level value of 0 (AWS default 5,760,000,000 tokens per day; 2,000 requests
and 4,000,000 tokens per minute), and the daily token quota marked **Not adjustable**. The same
page for us-west-2 showed the applied values equal to the defaults. The Lambda's Bedrock client was pointed at us-west-2 with `BEDROCK_REGION`, and the IAM
statement's inference-profile ARN widened to any region of this account. Result, for both
`us.amazon.nova-lite-v1:0` and the direct `amazon.nova-lite-v1:0` in us-west-2: the same
`ThrottlingException: Too many tokens per day` on the first request. The displayed quota is not
what the service enforces for this account; the restriction is account-wide and only AWS can
lift it (support case, or the account ageing out of the new-account tier). The region override
stays available but unset. The AI step is optional in the product and the app degrades to the
hand-filled form.
