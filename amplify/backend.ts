import { defineBackend } from '@aws-amplify/backend';
import { Stack } from 'aws-cdk-lib';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { feeQuote } from './functions/fee-quote/resource';
import { parseErrand } from './functions/parse-errand/resource';

/**
 * AlongXide Web backend (AWS Amplify Gen 2).
 *
 *  auth     Amazon Cognito user pool (email sign-in)
 *  data     AWS AppSync GraphQL API + Amazon DynamoDB, with real-time
 *           subscriptions that drive the live status timeline
 *  storage  Amazon S3 bucket for receipt photos
 *  feeQuote AWS Lambda function that applies the published AlongXide fee rules
 *  parseErrand AWS Lambda function that calls Amazon Bedrock (Amazon Nova Lite)
 *           to draft an errand from free text
 *
 * Every resource must be passed to defineBackend(), or it never deploys.
 */
const backend = defineBackend({
  auth,
  data,
  storage,
  feeQuote,
  parseErrand,
});

// No guest access: every call to the API needs a signed-in user.
const { cfnIdentityPool } = backend.auth.resources.cfnResources;
cfnIdentityPool.allowUnauthenticatedIdentities = false;

// The parse-errand function may invoke Amazon Nova models on Bedrock, in this
// region directly or through a cross-region inference profile. Nothing else.
const parseErrandFn = backend.parseErrand.resources.lambda;
const { region, account } = Stack.of(parseErrandFn);
parseErrandFn.addToRolePolicy(
  new PolicyStatement({
    actions: ['bedrock:InvokeModel'],
    resources: [
      'arn:aws:bedrock:*::foundation-model/amazon.nova-*',
      `arn:aws:bedrock:${region}:${account}:inference-profile/*.amazon.nova-*`,
    ],
  }),
);
