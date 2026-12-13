/**
 * AlongXide fee rules, shared by the fee-quote Lambda function and the UI.
 *
 * These numbers are AlongXide's published product rules, read (read-only) from
 * the public endpoint https://api.sparrko.com/api/config and snapshotted in
 * docs/alongxide-public-config.json. `npm run check:config` compares this file
 * with the live endpoint and warns when they drift. Nothing here writes to that API.
 */
export const FEE_RULES = {
  /** Platform (requester) fee: a percentage of item budget + runner reward. */
  requesterFeePct: 1.5,
  /** Runner fee: a percentage of the runner reward, deducted from the payout. */
  runnerFeePct: 2,
  /** Lowest reward a requester may offer for a city errand, in naira. */
  minRunnerRewardNgn: 500,
  /** Lowest reward for an errand delivered inside a university campus. */
  campusMinRunnerRewardNgn: 300,
  /** Floor for the platform fee (currently zero in production). */
  minFeeNgn: 0,
  campusMinFeeNgn: 0,
  currency: 'NGN',
  source: 'https://api.sparrko.com/api/config',
  snapshotDate: '2026-12-13',
} as const;

export type FeeQuoteInput = {
  /** Whole naira the runner may spend on the items. */
  itemBudgetNgn: number;
  /** Whole naira the requester offers the runner. */
  runnerRewardNgn: number;
  /** True when delivery happens inside a university campus. */
  isCampus: boolean;
};

export type FeeQuote = {
  valid: boolean;
  message: string;
  isCampus: boolean;
  minRunnerRewardNgn: number;
  itemBudgetNgn: number;
  runnerRewardNgn: number;
  requesterFeePct: number;
  runnerFeePct: number;
  /** Platform fee paid by the requester on top of budget + reward. */
  requesterFeeNgn: number;
  /** Fee deducted from the runner's reward. */
  runnerFeeNgn: number;
  /** What the runner receives after the runner fee. */
  runnerPayoutNgn: number;
  /** Everything the requester pays into escrow: budget + reward + requester fee. */
  escrowTotalNgn: number;
};

const wholeNaira = (n: unknown) => Number.isSafeInteger(n) && (n as number) >= 0;

/** Pure function: same maths as the production AlongXide server, in whole naira. */
export function quoteFees(input: FeeQuoteInput): FeeQuote {
  const itemBudgetNgn = Number(input.itemBudgetNgn);
  const runnerRewardNgn = Number(input.runnerRewardNgn);
  const isCampus = Boolean(input.isCampus);
  const minRunnerRewardNgn = isCampus ? FEE_RULES.campusMinRunnerRewardNgn : FEE_RULES.minRunnerRewardNgn;
  const minFee = isCampus ? FEE_RULES.campusMinFeeNgn : FEE_RULES.minFeeNgn;

  const base: FeeQuote = {
    valid: false,
    message: '',
    isCampus,
    minRunnerRewardNgn,
    itemBudgetNgn: wholeNaira(itemBudgetNgn) ? itemBudgetNgn : 0,
    runnerRewardNgn: wholeNaira(runnerRewardNgn) ? runnerRewardNgn : 0,
    requesterFeePct: FEE_RULES.requesterFeePct,
    runnerFeePct: FEE_RULES.runnerFeePct,
    requesterFeeNgn: 0,
    runnerFeeNgn: 0,
    runnerPayoutNgn: 0,
    escrowTotalNgn: 0,
  };

  if (!wholeNaira(itemBudgetNgn) || !wholeNaira(runnerRewardNgn)) {
    return { ...base, message: 'Amounts must be whole naira and not negative.' };
  }
  if (runnerRewardNgn < minRunnerRewardNgn) {
    return {
      ...base,
      message: `The minimum runner reward is ₦${minRunnerRewardNgn.toLocaleString('en-NG')}${isCampus ? ' on campus' : ''}.`,
    };
  }

  const requesterFeeNgn = Math.max(Math.round(((itemBudgetNgn + runnerRewardNgn) * FEE_RULES.requesterFeePct) / 100), minFee);
  const runnerFeeNgn = Math.round((runnerRewardNgn * FEE_RULES.runnerFeePct) / 100);

  return {
    ...base,
    valid: true,
    message: 'OK',
    requesterFeeNgn,
    runnerFeeNgn,
    runnerPayoutNgn: runnerRewardNgn - runnerFeeNgn,
    escrowTotalNgn: itemBudgetNgn + runnerRewardNgn + requesterFeeNgn,
  };
}
