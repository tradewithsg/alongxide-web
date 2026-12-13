# Proof: end-to-end test against the sandbox backend

13 December 2026, local Vite dev server pointed at the sandbox `amplify_outputs.json`,
driven from the Claude Code browser pane. Two accounts created through the app's own
Authenticator sign-up (email verification codes typed by the user).

| Step | Actor | Result |
|---|---|---|
| Sign up + confirm | Efe (London) | Cognito user pool, `preferred_username` captured as the display name |
| Dashboard | Efe | `observeQuery()` connected; empty state shown |
| Fee quote while typing | Efe | `quoteFees` Lambda via AppSync: budget ₦15,000 + reward ₦2,000 → fee ₦255, escrow ₦17,255, runner payout ₦1,960 |
| AI draft | Efe | Failed with the generic AppSync mapping-template error. Real cause found afterwards in the Bedrock console as admin: Anthropic models are blocked for this account's country. Fixed by moving to Amazon Nova Lite, see `06-bedrock-model-swap.md`. Form worked by hand. |
| Post errand | Efe | `Errand` + first `StatusEvent` created; redirected to the docket |
| Fund escrow (simulated) | Efe | status `FUNDED`; second stamp appeared on the timeline through the subscription within ~4 s |
| Sign up + confirm | Osas (Benin City) | second account, auto-signed-in after confirmation |
| Runner console | Osas | funded job listed under "Open jobs" |
| Accept job | Osas | cross-owner update allowed by `allow.authenticated().to(['read','update'])`; job moved to "My jobs" |
| At the market | Osas | status `SHOPPING` |
| Receipt photo + on my way | Osas | `uploadData` PUT to the S3 bucket returned 200; `StatusEvent.photoPath` set; `getUrl()` presigned image rendered (320×200) |
| Delivered | Osas | status `DELIVERED`; requester-side message "Waiting for Efe (London) to confirm" |
| Confirm delivery | Efe | status `COMPLETED`; final stamp "₦1,960 released to Osas (Benin City)"; errand moved to "Finished" |

Fix found by the test: timeline photos used `loading="lazy"` and never requested while below
the fold; switched to eager loading (commit e2426e6).
