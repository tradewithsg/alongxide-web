import { useState } from 'react';
import type { Errand } from '../lib/client';
import { advance, uploadReceipt, type Me } from '../lib/actions';
import { formatDate, naira, parseItems } from '../lib/format';
import { FeeBreakdown } from './FeeBreakdown';
import { StatusChip } from './StatusChip';
import { Timeline } from './Timeline';

export type Role = 'requester' | 'runner';

/**
 * The docket: one errand as a market receipt. Summary, money lines, the actions
 * the current role can take right now, and the live timeline underneath.
 */
export function Docket({ errand, role, me }: { errand: Errand; role: Role; me: Me }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const items = parseItems(errand.itemsJson);
  const mine = errand.runnerId === me.userId;
  const payout = errand.runnerRewardNgn - errand.runnerFeeNgn;
  const runner = errand.runnerName || 'the runner';
  const requester = errand.requesterName || 'the requester';

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setNote('');
      setFile(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const cancelButton = (
    <button
      className="btn btn-danger"
      disabled={busy}
      onClick={() =>
        run(() => advance(errand, 'CANCELLED', 'REQUESTER', me, errand.status === 'FUNDED' ? 'Cancelled before a runner accepted. Escrow returned (simulated).' : 'Cancelled.'))
      }
    >
      Cancel errand
    </button>
  );

  const noteInput = (placeholder: string) => (
    <input className="note-input" placeholder={placeholder} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
  );

  function requesterActions() {
    switch (errand.status) {
      case 'POSTED':
        return (
          <>
            <button
              className="btn btn-primary btn-block"
              disabled={busy}
              onClick={() =>
                run(() =>
                  advance(
                    errand,
                    'FUNDED',
                    'REQUESTER',
                    me,
                    `Escrow funded (simulated). ${naira(errand.escrowTotalNgn)} is held by AlongXide until you confirm delivery.`,
                    { fundedAt: new Date().toISOString() },
                  ),
                )
              }
            >
              Fund escrow {naira(errand.escrowTotalNgn)} (simulated)
            </button>
            {cancelButton}
          </>
        );
      case 'FUNDED':
        return (
          <>
            <p className="hint">Runners in {errand.city} can see this job now. Each step will stamp the timeline below as it happens.</p>
            {cancelButton}
          </>
        );
      case 'ACCEPTED':
      case 'SHOPPING':
      case 'IN_TRANSIT':
        return <p className="hint">{runner} is on it. Every update appears below without refreshing.</p>;
      case 'DELIVERED':
        return (
          <button
            className="btn btn-primary btn-block"
            disabled={busy}
            onClick={() =>
              run(() =>
                advance(
                  errand,
                  'COMPLETED',
                  'REQUESTER',
                  me,
                  `Delivery confirmed. ${naira(payout)} released to ${runner}.`,
                  { completedAt: new Date().toISOString() },
                ),
              )
            }
          >
            Confirm delivery and release {naira(errand.runnerRewardNgn)}
          </button>
        );
      case 'COMPLETED':
        return <p className="ok">Done. {runner} received {naira(payout)}.</p>;
      case 'CANCELLED':
        return <p className="hint">This errand was cancelled.</p>;
    }
  }

  function runnerActions() {
    switch (errand.status) {
      case 'POSTED':
        return <p className="hint">Not funded yet. Jobs appear here once escrow is paid.</p>;
      case 'FUNDED':
        return (
          <button
            className="btn btn-primary btn-block"
            disabled={busy}
            onClick={() =>
              run(() => advance(errand, 'ACCEPTED', 'RUNNER', me, `${me.name} accepted the job.`, { runnerId: me.userId, runnerName: me.name }))
            }
          >
            Accept this job and earn {naira(payout)}
          </button>
        );
      case 'ACCEPTED':
        if (!mine) return <p className="hint">Another runner has this job.</p>;
        return (
          <>
            {noteInput('Optional note, e.g. heading to New Benin now')}
            <button
              className="btn btn-primary btn-block"
              disabled={busy}
              onClick={() => run(() => advance(errand, 'SHOPPING', 'RUNNER', me, note || 'At the market, shopping the list.'))}
            >
              I'm at the market
            </button>
          </>
        );
      case 'SHOPPING':
        if (!mine) return <p className="hint">Another runner has this job.</p>;
        return (
          <>
            <label className="field">
              <span>Receipt photo (optional, stored in S3)</span>
              <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
            {noteInput('Optional note, e.g. tomatoes were ₦500 more, used the buffer')}
            <button
              className="btn btn-primary btn-block"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const photoPath = file ? await uploadReceipt(errand.id, file) : undefined;
                  await advance(errand, 'IN_TRANSIT', 'RUNNER', me, note || 'Everything bought. On the way to the recipient.', {}, photoPath);
                })
              }
            >
              {busy ? 'Uploading' : 'Items bought, on my way'}
            </button>
          </>
        );
      case 'IN_TRANSIT':
        if (!mine) return <p className="hint">Another runner has this job.</p>;
        return (
          <>
            {noteInput('Optional note, e.g. handed to her at the gate')}
            <button
              className="btn btn-primary btn-block"
              disabled={busy}
              onClick={() => run(() => advance(errand, 'DELIVERED', 'RUNNER', me, note || `Delivered to ${errand.recipientName}.`))}
            >
              Delivered to {errand.recipientName}
            </button>
          </>
        );
      case 'DELIVERED':
        return <p className="hint">Waiting for {requester} to confirm. {naira(payout)} is released on confirmation.</p>;
      case 'COMPLETED':
        return <p className="ok">Paid out {naira(payout)}.</p>;
      case 'CANCELLED':
        return <p className="hint">This errand was cancelled.</p>;
    }
  }

  return (
    <article className="docket" aria-label={`Errand: ${errand.title}`}>
      <header className="docket-head">
        <div>
          <h2>{errand.title}</h2>
          <p className="docket-place">
            {errand.isCampus && errand.campusName ? `${errand.campusName}, ` : errand.area ? `${errand.area}, ` : ''}
            {errand.city}
          </p>
        </div>
        <StatusChip status={errand.status} />
      </header>

      <dl className="docket-grid">
        <div className="kv">
          <dt>Deliver to</dt>
          <dd>
            {errand.recipientName}
            <br />
            {errand.deliveryAddress}
            <br />
            {errand.recipientPhone}
          </dd>
        </div>
        <div className="kv">
          <dt>Needed by</dt>
          <dd>{errand.neededBy ? formatDate(errand.neededBy) : 'As soon as possible'}</dd>
          <dt style={{ marginTop: '0.6rem' }}>Requested by</dt>
          <dd>{errand.requesterName || 'a requester'}</dd>
        </div>
        <div className="kv">
          <dt>Shopping list</dt>
          <dd>
            {items.length ? (
              <ul className="items">
                {items.map((it, i) => (
                  <li key={i}>{it}</li>
                ))}
              </ul>
            ) : (
              'No list, see details'
            )}
          </dd>
        </div>
        {errand.details && (
          <div className="kv">
            <dt>Details</dt>
            <dd>{errand.details}</dd>
          </div>
        )}
      </dl>

      <FeeBreakdown
        itemBudgetNgn={errand.itemBudgetNgn}
        runnerRewardNgn={errand.runnerRewardNgn}
        requesterFeeNgn={errand.requesterFeeNgn}
        runnerFeeNgn={errand.runnerFeeNgn}
        escrowTotalNgn={errand.escrowTotalNgn}
        totalLabel={errand.status === 'POSTED' ? 'Total to pay into escrow' : 'Held in escrow'}
      />

      <div className="docket-actions">
        {role === 'requester' ? requesterActions() : runnerActions()}
        {error && <p className="error">{error}</p>}
      </div>

      <Timeline key={errand.id} errandId={errand.id} />
    </article>
  );
}
