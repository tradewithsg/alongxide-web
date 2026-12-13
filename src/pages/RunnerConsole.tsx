import { useEffect, useState } from 'react';
import { client, type Errand, type ErrandStatus } from '../lib/client';
import type { Me } from '../lib/actions';
import { ErrandList } from '../components/ErrandList';
import { Docket } from '../components/Docket';

const WORKING: ErrandStatus[] = ['ACCEPTED', 'SHOPPING', 'IN_TRANSIT', 'DELIVERED'];

export function RunnerConsole({ me, selectedId, onSelect }: { me: Me; selectedId: string | null; onSelect: (id: string) => void }) {
  const [errands, setErrands] = useState<Errand[]>([]);
  const [synced, setSynced] = useState(false);

  useEffect(() => {
    const sub = client.models.Errand.observeQuery().subscribe({
      next: ({ items, isSynced }) => {
        setErrands([...items].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')));
        setSynced(isSynced);
      },
      error: (err) => console.error('runner subscription', err),
    });
    return () => sub.unsubscribe();
  }, []);

  const open = errands.filter((e) => e.status === 'FUNDED');
  const mine = errands.filter((e) => e.runnerId === me.userId && WORKING.includes(e.status));
  const paid = errands.filter((e) => e.runnerId === me.userId && e.status === 'COMPLETED');
  const selected = errands.find((e) => e.id === selectedId) ?? mine[0] ?? open[0] ?? paid[0] ?? null;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Runner console</h1>
          <p>Jobs already funded into escrow. Accept one, shop, deliver, and the reward is released when the requester confirms.</p>
        </div>
      </div>
      <div className="split">
        <ErrandList
          groups={[
            { label: 'My jobs', errands: mine },
            { label: 'Open jobs', errands: open },
            { label: 'Paid out', errands: paid },
          ]}
          selectedId={selected?.id ?? null}
          onSelect={onSelect}
          empty={
            synced
              ? { title: 'No open jobs right now', body: 'New jobs appear here the moment a requester funds escrow. Keep this page open.' }
              : { title: 'Loading jobs', body: 'Connecting to the live feed.' }
          }
        />
        {selected && <Docket errand={selected} role="runner" me={me} />}
      </div>
    </div>
  );
}
