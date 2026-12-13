import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { feeQuote } from '../functions/fee-quote/resource';
import { parseErrand } from '../functions/parse-errand/resource';

/**
 * AlongXide Web data model (AWS AppSync + Amazon DynamoDB).
 *
 * Errand       one request from a diaspora/remote requester
 * StatusEvent  one entry on the errand's live timeline; the requester subscribes
 *              to these in real time with observeQuery()
 * quoteFees    custom query backed by the fee-quote Lambda function
 * draftErrand  custom query backed by the parse-errand Lambda function, which calls
 *              Amazon Bedrock to turn free text into a structured errand
 *
 * Authorization: the owner (requester) has full access to their own rows; any
 * signed-in user may read errands and update them (runners accept and progress
 * jobs) and may append timeline events. A production build would narrow this to
 * a Runner group and per-field rules; this is a hackathon prototype.
 */
const schema = a.schema({
  ErrandStatus: a.enum([
    'POSTED',      // created, escrow not yet funded
    'FUNDED',      // requester paid into (simulated) escrow; visible to runners
    'ACCEPTED',    // a runner took the job
    'SHOPPING',    // runner is at the market
    'IN_TRANSIT',  // items bought, on the way to the recipient
    'DELIVERED',   // runner marked delivered; waiting for requester confirmation
    'COMPLETED',   // requester confirmed; escrow released
    'CANCELLED',
  ]),

  Actor: a.enum(['REQUESTER', 'RUNNER', 'SYSTEM']),

  Errand: a
    .model({
      title: a.string().required(),
      details: a.string(),
      /** JSON string: array of { name, quantity, note } */
      itemsJson: a.json(),
      city: a.string().required(),
      area: a.string(),
      isCampus: a.boolean().required(),
      campusName: a.string(),
      recipientName: a.string().required(),
      recipientPhone: a.string().required(),
      deliveryAddress: a.string().required(),
      neededBy: a.date(),
      itemBudgetNgn: a.integer().required(),
      runnerRewardNgn: a.integer().required(),
      requesterFeeNgn: a.integer().required(),
      runnerFeeNgn: a.integer().required(),
      escrowTotalNgn: a.integer().required(),
      status: a.ref('ErrandStatus').required(),
      requesterName: a.string(),
      runnerId: a.string(),
      runnerName: a.string(),
      fundedAt: a.datetime(),
      completedAt: a.datetime(),
      events: a.hasMany('StatusEvent', 'errandId'),
    })
    .authorization((allow) => [allow.owner(), allow.authenticated().to(['read', 'update'])]),

  StatusEvent: a
    .model({
      errandId: a.id().required(),
      errand: a.belongsTo('Errand', 'errandId'),
      status: a.ref('ErrandStatus').required(),
      actor: a.ref('Actor').required(),
      actorName: a.string(),
      note: a.string(),
      /** S3 path of a receipt photo, e.g. receipts/<errandId>/<file> */
      photoPath: a.string(),
    })
    .authorization((allow) => [allow.owner(), allow.authenticated().to(['read', 'create'])]),

  FeeQuote: a.customType({
    valid: a.boolean().required(),
    message: a.string().required(),
    isCampus: a.boolean().required(),
    minRunnerRewardNgn: a.integer().required(),
    itemBudgetNgn: a.integer().required(),
    runnerRewardNgn: a.integer().required(),
    requesterFeePct: a.float().required(),
    runnerFeePct: a.float().required(),
    requesterFeeNgn: a.integer().required(),
    runnerFeeNgn: a.integer().required(),
    runnerPayoutNgn: a.integer().required(),
    escrowTotalNgn: a.integer().required(),
  }),

  /** Fee quote computed by the fee-quote Lambda function. */
  quoteFees: a
    .query()
    .arguments({
      itemBudgetNgn: a.integer().required(),
      runnerRewardNgn: a.integer().required(),
      isCampus: a.boolean().required(),
    })
    .returns(a.ref('FeeQuote'))
    .handler(a.handler.function(feeQuote))
    .authorization((allow) => [allow.authenticated()]),

  /** Structured draft returned by the parse-errand Lambda function. */
  ParsedErrand: a.customType({
    title: a.string(),
    city: a.string(),
    area: a.string(),
    isCampus: a.boolean(),
    items: a.string().array(),
    estimatedBudgetNgn: a.integer(),
    /** Set instead of the fields above when the model call failed. */
    error: a.string(),
  }),

  /**
   * Optional AI step: free text -> structured errand, via Amazon Bedrock.
   * A Lambda-backed query rather than a.generation(): the built-in generation
   * route only accepts Anthropic models, which this account cannot invoke.
   */
  draftErrand: a
    .query()
    .arguments({ text: a.string().required() })
    .returns(a.ref('ParsedErrand'))
    .handler(a.handler.function(parseErrand))
    .authorization((allow) => [allow.authenticated()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
