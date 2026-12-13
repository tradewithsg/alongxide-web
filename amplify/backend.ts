import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { feeQuote } from './functions/fee-quote/resource';

/**
 * AlongXide Web backend (AWS Amplify Gen 2).
 *
 *  auth     Amazon Cognito user pool (email sign-in)
 *  data     AWS AppSync GraphQL API + Amazon DynamoDB, with real-time
 *           subscriptions that drive the live status timeline
 *  storage  Amazon S3 bucket for receipt photos
 *  feeQuote AWS Lambda function that applies the published AlongXide fee rules
 *
 * Every resource must be passed to defineBackend(), or it never deploys.
 */
const backend = defineBackend({
  auth,
  data,
  storage,
  feeQuote,
});

// No guest access: every call to the API needs a signed-in user.
const { cfnIdentityPool } = backend.auth.resources.cfnResources;
cfnIdentityPool.allowUnauthenticatedIdentities = false;
