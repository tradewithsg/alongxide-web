import { useEffect, useState } from 'react';
import { client, type FeeQuote } from '../lib/client';
import { addEvent, type Me } from '../lib/actions';
import { naira } from '../lib/format';
import { CAMPUSES, CITIES, MARKETS } from '../lib/places';
import { FeeBreakdown } from '../components/FeeBreakdown';

type Draft = {
  text: string;
  title: string;
  city: string;
  area: string;
  isCampus: boolean;
  campusName: string;
  items: string[];
  details: string;
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string;
  neededBy: string;
  itemBudgetNgn: string;
  runnerRewardNgn: string;
};

const EMPTY: Draft = {
  text: '',
  title: '',
  city: 'Benin City',
  area: '',
  isCampus: false,
  campusName: '',
  items: [''],
  details: '',
  recipientName: '',
  recipientPhone: '',
  deliveryAddress: '',
  neededBy: '',
  itemBudgetNgn: '15000',
  runnerRewardNgn: '2000',
};

const toInt = (s: string) => {
  const n = Number(String(s).replace(/[^\d]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

export function NewErrand({ me, onCreated }: { me: Me; onCreated: (id: string) => void }) {
  const [d, setD] = useState<Draft>(EMPTY);
  const [quote, setQuote] = useState<FeeQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [ai, setAi] = useState<{ busy: boolean; message: string | null; ok: boolean }>({ busy: false, message: null, ok: false });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setD((prev) => ({ ...prev, [key]: value }));

  const budget = toInt(d.itemBudgetNgn);
  const reward = toInt(d.runnerRewardNgn);
  const minReward = d.isCampus ? 300 : 500;

  // Ask the fee-quote Lambda (through AppSync) whenever the money inputs change.
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      setQuoting(true);
      try {
        const { data, errors } = await client.queries.quoteFees({ itemBudgetNgn: budget, runnerRewardNgn: reward, isCampus: d.isCampus });
        if (cancelled) return;
        if (errors?.length || !data) {
          setQuote(null);
          setQuoteError(errors?.[0]?.message ?? 'No quote returned.');
        } else {
          setQuote(data);
          setQuoteError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setQuote(null);
          setQuoteError(e instanceof Error ? e.message : String(e));
        }
      } finally {
        if (!cancelled) setQuoting(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [budget, reward, d.isCampus]);

  async function draftWithAi() {
    if (!d.text.trim()) {
      setAi({ busy: false, message: 'Write a sentence or two first.', ok: false });
      return;
    }
    setAi({ busy: true, message: null, ok: false });
    try {
      const { data, errors } = await client.queries.draftErrand({ text: d.text });
      if (errors?.length || !data) throw new Error(errors?.[0]?.message ?? 'Empty response');
      if (data.error) throw new Error(data.error);
      const items = (data.items ?? []).filter((x): x is string => Boolean(x && x.trim()));
      setD((prev) => ({
        ...prev,
        title: data.title?.trim() || prev.title,
        city: data.city?.trim() || prev.city,
        area: data.area?.trim() || prev.area,
        isCampus: data.isCampus ?? prev.isCampus,
        items: items.length ? items : prev.items,
        itemBudgetNgn: data.estimatedBudgetNgn && data.estimatedBudgetNgn > 0 ? String(data.estimatedBudgetNgn) : prev.itemBudgetNgn,
        details: prev.details || prev.text,
      }));
      setAi({ busy: false, message: 'Drafted. Check the list and the budget before you post.', ok: true });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setAi({
        busy: false,
        ok: false,
        message: `AI drafting is not available right now (${msg}). Fill the form by hand; everything else still works.`,
      });
    }
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setFormError(null);
    const items = d.items.map((s) => s.trim()).filter(Boolean);
    if (!d.title.trim()) return setFormError('Give the errand a short title.');
    if (!d.city.trim()) return setFormError('Which city is this in?');
    if (d.isCampus && !d.campusName.trim()) return setFormError('Which campus?');
    if (!d.recipientName.trim() || !d.deliveryAddress.trim()) return setFormError('Who receives it, and where?');
    if (!/^\+?[\d\s-]{10,16}$/.test(d.recipientPhone.trim())) return setFormError('Enter the recipient\'s phone number, e.g. +234 811 520 3371.');
    if (!quote || !quote.valid) return setFormError(quote?.message ?? 'Waiting for the fee quote.');

    setSubmitting(true);
    try {
      const { data, errors } = await client.models.Errand.create({
        title: d.title.trim(),
        details: d.details.trim() || undefined,
        itemsJson: JSON.stringify(items),
        city: d.city.trim(),
        area: d.area.trim() || undefined,
        isCampus: d.isCampus,
        campusName: d.isCampus ? d.campusName.trim() : undefined,
        recipientName: d.recipientName.trim(),
        recipientPhone: d.recipientPhone.trim(),
        deliveryAddress: d.deliveryAddress.trim(),
        neededBy: d.neededBy || undefined,
        itemBudgetNgn: quote.itemBudgetNgn,
        runnerRewardNgn: quote.runnerRewardNgn,
        requesterFeeNgn: quote.requesterFeeNgn,
        runnerFeeNgn: quote.runnerFeeNgn,
        escrowTotalNgn: quote.escrowTotalNgn,
        status: 'POSTED',
        requesterName: me.name,
      });
      if (errors?.length || !data) throw new Error(errors?.[0]?.message ?? 'Could not create the errand.');
      await addEvent({
        errandId: data.id,
        status: 'POSTED',
        actor: 'REQUESTER',
        actorName: me.name,
        note: `Posted for ${d.recipientName.trim()} in ${d.city.trim()}. Fund escrow to open it to runners.`,
      });
      onCreated(data.id);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  }

  const markets = MARKETS[d.city] ?? [];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>New errand</h1>
          <p>Say what you need, who gets it, and what you will pay the runner. You see the full cost before anything is charged.</p>
        </div>
        <a className="btn" href="#/">
          Back to your errands
        </a>
      </div>

      <form className="split" onSubmit={submit}>
        <div className="form">
          <div className="ai-box">
            <label className="field">
              <span>Describe it in your own words</span>
              <textarea
                value={d.text}
                onChange={(e) => set('text', e.target.value)}
                placeholder="Buy a bag of garri, 5 tubers of yam, palm oil and crayfish at New Benin market and deliver to my mum at Ugbowo before Sunday."
              />
            </label>
            <div className="actions">
              <button type="button" className="btn btn-ink" onClick={draftWithAi} disabled={ai.busy}>
                {ai.busy ? 'Drafting' : 'Draft the form from this'}
              </button>
              <p>Optional. Uses Amazon Bedrock to fill the title, city and shopping list. You can edit everything.</p>
            </div>
            {ai.message && <p className={ai.ok ? 'ok' : 'error'}>{ai.message}</p>}
          </div>

          <h3>The errand</h3>
          <label className="field">
            <span>Title</span>
            <input value={d.title} onChange={(e) => set('title', e.target.value)} placeholder="Market run for Mum" maxLength={80} required />
          </label>
          <div className="field-row">
            <label className="field">
              <span>City</span>
              <input list="cities" value={d.city} onChange={(e) => set('city', e.target.value)} required />
              <datalist id="cities">
                {CITIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <label className="field">
              <span>Market or area</span>
              <input list="markets" value={d.area} onChange={(e) => set('area', e.target.value)} placeholder="New Benin Market" />
              <datalist id="markets">
                {markets.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </label>
          </div>
          <label className="toggle">
            <input type="checkbox" checked={d.isCampus} onChange={(e) => set('isCampus', e.target.checked)} />
            <span>Delivery is inside a university campus (minimum reward {naira(300)} instead of {naira(500)})</span>
          </label>
          {d.isCampus && (
            <label className="field">
              <span>Campus</span>
              <input list="campuses" value={d.campusName} onChange={(e) => set('campusName', e.target.value)} placeholder="University of Benin (UNIBEN)" />
              <datalist id="campuses">
                {CAMPUSES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.city}
                  </option>
                ))}
              </datalist>
            </label>
          )}

          <div className="field">
            <span>Shopping list</span>
            <div className="item-editor">
              {d.items.map((it, i) => (
                <div className="item-line" key={i}>
                  <input
                    value={it}
                    onChange={(e) => set('items', d.items.map((x, j) => (j === i ? e.target.value : x)))}
                    placeholder={i === 0 ? '1 x Garri, big bag' : 'Next item'}
                  />
                  <button type="button" className="btn btn-small" onClick={() => set('items', d.items.filter((_, j) => j !== i))} disabled={d.items.length === 1}>
                    Remove
                  </button>
                </div>
              ))}
              <button type="button" className="btn btn-small" onClick={() => set('items', [...d.items, ''])}>
                Add an item
              </button>
            </div>
          </div>

          <label className="field">
            <span>Anything else the runner should know</span>
            <textarea value={d.details} onChange={(e) => set('details', e.target.value)} placeholder="She prefers the yellow garri. Call before you arrive." />
          </label>

          <h3>Who receives it</h3>
          <div className="field-row">
            <label className="field">
              <span>Name</span>
              <input value={d.recipientName} onChange={(e) => set('recipientName', e.target.value)} placeholder="Mrs Osagie" required />
            </label>
            <label className="field">
              <span>Phone</span>
              <input value={d.recipientPhone} onChange={(e) => set('recipientPhone', e.target.value)} placeholder="+234 811 520 3371" inputMode="tel" required />
            </label>
          </div>
          <label className="field">
            <span>Delivery address</span>
            <input value={d.deliveryAddress} onChange={(e) => set('deliveryAddress', e.target.value)} placeholder="12 Osazuwa Street, Ugbowo" required />
          </label>
          <label className="field">
            <span>Needed by</span>
            <input type="date" value={d.neededBy} onChange={(e) => set('neededBy', e.target.value)} />
            <span className="hint">Leave empty for as soon as possible. Up to 30 days ahead.</span>
          </label>

          <h3>Money</h3>
          <div className="field-row">
            <label className="field">
              <span>Items budget</span>
              <div className="money-input">
                <input value={d.itemBudgetNgn} onChange={(e) => set('itemBudgetNgn', e.target.value)} inputMode="numeric" required />
              </div>
              <span className="hint">What the runner may spend at the market. Unspent budget comes back to you.</span>
            </label>
            <label className="field">
              <span>Runner reward</span>
              <div className="money-input">
                <input value={d.runnerRewardNgn} onChange={(e) => set('runnerRewardNgn', e.target.value)} inputMode="numeric" required />
              </div>
              <span className="hint">Minimum {naira(minReward)}. A fair reward gets accepted faster.</span>
            </label>
          </div>

          {formError && <p className="error">{formError}</p>}
          <button className="btn btn-primary btn-block" type="submit" disabled={submitting || !quote?.valid}>
            {submitting ? 'Posting' : quote?.valid ? `Post errand, then fund ${naira(quote.escrowTotalNgn)}` : 'Post errand'}
          </button>
          <p className="hint">Posting is free. Nothing is charged until you fund escrow on the next screen (simulated in this prototype).</p>
        </div>

        <aside className="quote">
          <div className="docket">
            <header className="docket-head">
              <div>
                <h2>Your quote</h2>
                <p className="docket-place">{d.isCampus ? 'Campus delivery' : 'City delivery'}, computed by the fee-quote Lambda</p>
              </div>
              <span className="live">
                <i aria-hidden="true" /> {quoting ? 'updating' : 'live'}
              </span>
            </header>
            {quote?.valid ? (
              <FeeBreakdown
                itemBudgetNgn={quote.itemBudgetNgn}
                runnerRewardNgn={quote.runnerRewardNgn}
                requesterFeeNgn={quote.requesterFeeNgn}
                runnerFeeNgn={quote.runnerFeeNgn}
                escrowTotalNgn={quote.escrowTotalNgn}
                requesterFeePct={quote.requesterFeePct}
                runnerFeePct={quote.runnerFeePct}
              />
            ) : (
              <p className="error" style={{ marginTop: '1rem' }}>
                {quoteError ? `Could not get a quote: ${quoteError}` : quote?.message ?? 'Enter the budget and reward.'}
              </p>
            )}
            <p className="quote-rules">
              AlongXide's published rules: 1.5% requester fee on budget plus reward, 2% runner fee on the reward, minimum reward {naira(500)} in town and {naira(300)} on campus.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
