import { defineFunction } from '@aws-amplify/backend';

/**
 * parse-errand: AWS Lambda function behind the `draftErrand` GraphQL query.
 * It calls Amazon Bedrock (Converse API, tool use) to turn a requester's free
 * text into a structured errand draft.
 *
 * The model is Amazon Nova Lite. Amplify's built-in `a.generation()` route only
 * accepts Anthropic models, and Anthropic models cannot be invoked from this
 * AWS account's country, so the AI step is a plain function instead. Change
 * BEDROCK_MODEL_ID to try another Converse-compatible model; the IAM grant in
 * backend.ts covers the Amazon Nova family.
 */
export const parseErrand = defineFunction({
  name: 'parse-errand',
  entry: './handler.ts',
  runtime: 22,
  timeoutSeconds: 30,
  memoryMB: 512,
  environment: {
    BEDROCK_MODEL_ID: 'us.amazon.nova-lite-v1:0',
    // Optional: BEDROCK_REGION: 'us-west-2' sends the call to another region (the handler
    // defaults to the function's own region). Tried against this account's zero quotas in
    // us-east-1; the throttle turned out to be account-wide, so it is left unset.
  },
});
