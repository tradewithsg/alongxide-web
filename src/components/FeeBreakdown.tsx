import { naira } from '../lib/format';

/** Receipt-style money lines, shared by the fee quote and the errand docket. */
export function FeeBreakdown({
  itemBudgetNgn,
  runnerRewardNgn,
  requesterFeeNgn,
  runnerFeeNgn,
  escrowTotalNgn,
  requesterFeePct = 1.5,
  runnerFeePct = 2,
  totalLabel = 'Total into escrow',
}: {
  itemBudgetNgn: number;
  runnerRewardNgn: number;
  requesterFeeNgn: number;
  runnerFeeNgn: number;
  escrowTotalNgn: number;
  requesterFeePct?: number;
  runnerFeePct?: number;
  totalLabel?: string;
}) {
  return (
    <div className="receipt">
      <div className="receipt-line">
        <span>Items budget</span>
        <span>{naira(itemBudgetNgn)}</span>
      </div>
      <div className="receipt-line">
        <span>Runner reward</span>
        <span>{naira(runnerRewardNgn)}</span>
      </div>
      <div className="receipt-line">
        <span>AlongXide fee ({requesterFeePct}%)</span>
        <span>{naira(requesterFeeNgn)}</span>
      </div>
      <div className="receipt-line total">
        <span>{totalLabel}</span>
        <span>{naira(escrowTotalNgn)}</span>
      </div>
      <p className="receipt-note">
        The runner receives {naira(runnerRewardNgn - runnerFeeNgn)} after the {runnerFeePct}% runner fee. Unspent budget is returned to you.
      </p>
    </div>
  );
}
