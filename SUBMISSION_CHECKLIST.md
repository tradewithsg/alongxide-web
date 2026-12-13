# Hackathon submission checklist (AWS Builder Center, deadline 15 January 2027)

Everything here is done by hand in a browser. Keep the app unpublished until results.

## Before submitting

- [ ] Amplify Hosting build is green and the live URL opens and signs in.
- [ ] Repository is **public** on GitHub, default branch `main`, README renders.
- [ ] README has the Agent Toolkit proof section with your own screenshot(s) from this session (see `docs/agent-toolkit-proof/`).
- [ ] `ARTICLE.md` is at least 500 words (run `npm run words` to count).
- [ ] Demo video recorded from `DEMO_SCRIPT.md`, under 3 minutes, uploaded **unlisted** to YouTube.
- [ ] Two test accounts exist on the live app for judges (write the sign-in details in the private submission form only, never in the repo).
- [ ] No secrets in the repo: `git log -p | grep -i -E "secret|aws_access|password"` returns nothing.

## The submission form

- [ ] Project name: **AlongXide Web**
- [ ] Category tag: **#commercial-potential** (exactly one tag).
- [ ] Live URL: the `https://main.<app-id>.amplifyapp.com` address from the Amplify console.
- [ ] Repository URL: `https://github.com/<your-user>/alongxide-web`
- [ ] Video URL: the unlisted YouTube link.
- [ ] Article: paste `ARTICLE.md` (Builder Center article) and link it.
- [ ] Amplify features used: Auth (Cognito), Data (AppSync + DynamoDB, real-time subscriptions), Storage (S3), Functions (Lambda), Amazon Bedrock (Amazon Nova Lite, called from a second Lambda function), Hosting.
- [ ] Agent Toolkit: state that the `aws-amplify` skill from `aws/agent-toolkit-for-aws` was used, link the proof section.

## After results

- [ ] Only then: link from alongxide.com, announce, or make the video public.
- [ ] Decide whether to keep the Amplify app running or `npx ampx sandbox delete` / delete the app to stop any cost.
