import { defineFunction } from '@aws-amplify/backend';

/**
 * fee-quote: a small AWS Lambda function behind the `quoteFees` GraphQL query.
 * It is pure computation (no AWS resource access), so it needs no grants.
 */
export const feeQuote = defineFunction({
  name: 'fee-quote',
  entry: './handler.ts',
  runtime: 22,
  timeoutSeconds: 10,
  memoryMB: 256,
});
