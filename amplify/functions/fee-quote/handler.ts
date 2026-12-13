import type { Schema } from '../../data/resource';
import { quoteFees } from '../../shared/fee-rules';

/**
 * AppSync invokes this Lambda for the `quoteFees` query.
 * It applies AlongXide's published fee rules and returns a structured quote.
 * Errors are returned as data (valid: false, message) rather than thrown, so the
 * client gets a usable object instead of a bare GraphQL error string.
 */
export const handler: Schema['quoteFees']['functionHandler'] = async (event) => {
  const { itemBudgetNgn, runnerRewardNgn, isCampus } = event.arguments;
  return quoteFees({ itemBudgetNgn, runnerRewardNgn, isCampus });
};
