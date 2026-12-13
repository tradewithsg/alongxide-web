# AlongXide Web: demo video script (target 2 min 40 s, hard limit 3 min)

Record at 1920x1080, browser zoomed to 110%, two windows side by side for the live
part. Use two accounts: **Efe** (requester, "in London") and **Osas** (runner, "in
Benin City"). Mute notifications. Speak slowly; the cuts carry the pace.

| # | Time | On screen | Say (voice-over) |
|---|------|-----------|------------------|
| 1 | 0:00 | Title card: "AlongXide Web" over the sign-in page. | Nigerians abroad send over twenty billion dollars home every year. Most of it becomes an errand: buy this at the market, deliver it to Mum. AlongXide Web lets you post that errand, pay into escrow, and watch it happen live. It is built on AWS Amplify Gen 2. |
| 2 | 0:20 | Sign in as Efe. Empty dashboard with "Send your first errand home". Click **New errand**. | I'm Efe, in London. My mother is in Benin City. |
| 3 | 0:30 | Type the free-text description: "Buy a bag of garri, 5 tubers of yam, palm oil and crayfish at New Benin market and deliver to my mum at Ugbowo before Sunday." Click **Draft the form from this**. Fields fill in. | I describe it the way I'd text a cousin. One click, and Amazon Bedrock turns that into a title, a city, and a shopping list. |
| 4 | 0:50 | Fill recipient name, phone, address. Change the reward from 2,000 to 2,500; the quote on the right updates. Hover the fee lines. | The quote on the right is not a guess. A Lambda function applies AlongXide's published rules: one and a half percent for the platform, two percent runner fee, minimum reward five hundred naira, three hundred on campus. Same numbers as the live product. |
| 5 | 1:10 | Click **Post errand**. Land on the docket. Click **Fund escrow (simulated)**. Status flips to "Looking for a runner"; the timeline stamps. | I post it and fund escrow. In this prototype the payment is simulated; the money is held until I confirm delivery. |
| 6 | 1:25 | Split screen. Right window: sign in as Osas, switch to **I'm running**. The job is already in **Open jobs**. Click **Accept this job**. Left window updates instantly, no reload. | Here is Osas, a runner in Benin City. The job is already on his screen, because every status change is an AppSync subscription. He accepts. Watch Efe's screen on the left: it updates without a refresh. |
| 7 | 1:45 | Osas: **I'm at the market**. Then choose a receipt photo, **Items bought, on my way**. Left: photo appears in the timeline. | At the market, he shops, snaps the receipt, and uploads it straight to S3. Efe sees the receipt the moment it lands. |
| 8 | 2:05 | Osas: **Delivered to Mrs Osagie**. Efe: **Confirm delivery and release ₦2,500**. Status "Completed"; timeline shows the payout line. | Delivered. Efe confirms, and escrow releases the reward to Osas, minus the two percent runner fee. |
| 9 | 2:20 | Quick cut to the repo: `amplify/backend.ts`, then the README's Agent Toolkit proof section, then the Amplify console build. | The whole backend is four files: Cognito auth, AppSync and DynamoDB data with real-time subscriptions, S3 storage, and one Lambda for fees. It was built with the Amplify skill from the Agent Toolkit for AWS and deploys from GitHub with Amplify Hosting. |
| 10 | 2:35 | End card: app URL, repo URL, "#commercial-potential". | AlongXide already runs in Nigeria. This is the front door for the diaspora. Thanks for watching. |

## Shot list and prep

1. Two browser profiles (Chrome: Person 1 "Efe", Person 2 "Osas") so both sessions stay signed in.
2. Pre-create both accounts and verify the emails before recording.
3. Have a receipt photo ready on the desktop (any market receipt; blur phone numbers).
4. Set the reward field default before recording so the fee change in shot 4 is visible.
5. For shot 9, open the three tabs in advance: GitHub `amplify/backend.ts`, README proof section, Amplify console build log.
6. Record with OBS or Windows Game Bar (Win+G). Trim with CapCut or Clipchamp; export 1080p MP4 under 3 minutes.
7. Upload unlisted to YouTube (not public: the app must stay unpublished until judging).
