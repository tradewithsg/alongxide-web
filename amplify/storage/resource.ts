import { defineStorage } from '@aws-amplify/backend';

/**
 * Amazon S3 bucket for receipt photos.
 * Runners upload a photo of the market receipt under receipts/<errandId>/...
 * and the requester views it from the live timeline. Access is per prefix,
 * so the frontend enforces which errand a runner may write to.
 */
export const storage = defineStorage({
  name: 'alongxideWebReceipts',
  access: (allow) => ({
    'receipts/*': [allow.authenticated.to(['read', 'write'])],
  }),
});
