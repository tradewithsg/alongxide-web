# Sending help home: building AlongXide Web with Amplify Gen 2 and the Agent Toolkit for AWS

Every Nigerian abroad knows the message. It arrives on WhatsApp at an awkward hour: "Can you
send something for Mummy's drugs?" or "The yam at New Benin is cheap this week." The money is
the easy part. Remittances to Nigeria run at roughly twenty billion dollars a year, and there
are a dozen apps that will move it in minutes. What those apps cannot do is walk into the
market, argue about the price of palm oil, carry the bag to Ugbowo and hand it to an elderly
woman who does not use smartphones. That last mile is still done by a cousin, a neighbour, or
nobody.

AlongXide is a Nigerian errand and delivery marketplace that already solves that last mile
inside Nigeria: a requester posts an errand, a verified runner accepts it, and the payment sits
in escrow until the goods are delivered. The business is live, with a mobile app, published
fee rules and real escrow. What it did not have was a front door for the people sending the
money in the first place. AlongXide Web, built for the AWS Amplify hackathon, is that front
door: a web app where someone in London or Houston posts an errand for a Nigerian city or
campus, sees the exact cost before paying, funds escrow, and watches the errand happen live.

## Why Amplify Gen 2

The brief was deliberately small and finished rather than large and half-built: sign in, post
an errand, get a fee quote, fund escrow, run the job, upload a receipt, confirm delivery, and
follow all of it in real time. That list maps almost one-to-one onto the Amplify Gen 2 building
blocks, each a TypeScript file under `amplify/`.

Authentication is a Cognito user pool defined in eight lines with `defineAuth`. The data layer
is an AppSync GraphQL API over DynamoDB, declared with `defineData` and a schema of two models,
`Errand` and `StatusEvent`, joined with `hasMany` and `belongsTo`. The timeline that makes the
product feel alive costs nothing extra: the client calls `observeQuery()` on `StatusEvent`
filtered by errand, and AppSync keeps a subscription open, so when a runner in Benin City taps
"Items bought, on my way", the requester's browser in London stamps the new row without a
refresh. Receipt photos go to an S3 bucket from `defineStorage`, under a prefix per errand. The
fee quote is one Lambda function behind a custom `a.query()`, and it applies the same rules the
production AlongXide server applies: a 1.5 percent platform fee on budget plus reward, a 2
percent runner fee on the reward, and a minimum reward of 500 naira in town or 300 on campus.
Those numbers are read, read-only, from AlongXide's public configuration endpoint and
snapshotted in the repository, with a build-time check that warns if they drift.

The optional stretch was the part I expected to be hardest, and it was the only part that
changed shape. The first version was an `a.generation()` route in the same schema, sending free
text to Claude Haiku 4.5 on Amazon Bedrock. It deployed cleanly and failed on the first call.
The Bedrock console gave the real reason: Anthropic models cannot be invoked from an account
registered in Nigeria. The skill's AI reference is explicit that generation routes accept only
Anthropic models, so instead of fighting it the AI step became a small Lambda function behind a
custom query, calling Amazon Nova Lite through the Bedrock Converse API. The model answers by
filling in a tool schema, so the output arrives already structured, and the handler checks every
field before the form sees it. Same button, same result: describe the errand the way you would
text a cousin, and the title, city, market and shopping list fill themselves.

## Building with the Agent Toolkit for AWS

The hackathon asks builders to use the Amplify skill from the Agent Toolkit for AWS and keep
proof. I built the app in Claude Code with the `aws-amplify` skill from
`aws/agent-toolkit-for-aws` installed into the project itself, so the skill files are committed
alongside the code as evidence. The skill is not a wizard; it is a set of short, opinionated
reference files, and its first job was to make a decision I had not expected to face.

AWS now has Amplify Gen 3, driven by `aws amplifygen3` in the AWS CLI, with a managed Postgres
backend and row-level security. The skill's own rule says to recommend Gen 3 for a new web app
unless the builder asks for the Gen 2 primitives. This app needed AppSync subscriptions for the
live timeline and S3 for receipt photos, which the Gen 3 backend does not provide, and the brief
named `defineAuth`, `defineData`, `defineStorage` and `defineFunction` explicitly. The skill's
Gen 2 references then did exactly what good documentation should: they prevented mistakes before
they happened. Framework scaffolder first, backend second. Every resource passed to
`defineBackend()`. `runtime: 22` as a number, never a string. Storage access rules written with
`allow.authenticated` as a property while data rules use `allow.guest()` as a method, a trap I
would certainly have fallen into. `observeQuery` cannot sort on the server, so sort on the
client. A generation route must use an Anthropic model and must not use an owner rule. Guest
identities are on by default, so turn them off. Each of those is one line in the repository and
one line in the agent log kept in `docs/agent-toolkit-proof/`.

## What is and is not real

Payments are simulated. "Fund escrow" and "Confirm delivery and release" change status and
stamp the timeline; no money moves. Any signed-in user can act as a runner, where production
would use a Cognito group and field-level rules. Those simplifications are listed in the README
rather than hidden, because the point of the prototype is the shape of the product, not a second
payment integration.

## Commercial potential

AlongXide already has runners, verification, escrow and fee rules in production in Nigeria.
AlongXide Web adds the demand side that pays in foreign currency and cares most about
transparency: a diaspora requester who can see the receipt from the market and the exact fee
before anything is charged. The next steps are obvious and incremental: connect the simulated
escrow to the existing provider, add the runner group, and let the AI step estimate budgets
from live market prices. The hackathon version is deliberately unannounced and unlinked from
alongxide.com until judging ends, so that what the judges see is exactly what was built for
this competition, deployed on Amplify Hosting's free tier from a public GitHub repository.
