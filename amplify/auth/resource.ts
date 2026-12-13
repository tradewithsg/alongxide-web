import { defineAuth } from '@aws-amplify/backend';

/**
 * Amazon Cognito user pool for AlongXide Web.
 * Requesters (diaspora / remote senders) and runners both sign in with email.
 * Guest (unauthenticated) identities are switched off in backend.ts, as the
 * Agent Toolkit aws-amplify skill recommends when an app has no guest use.
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
  userAttributes: {
    preferredUsername: { required: false, mutable: true },
  },
});
