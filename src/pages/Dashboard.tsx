import { useEffect, useState } from 'react';
import { client, type Errand } from '../lib/client';
import type { Me } from '../lib/actions';
import { ACTIVE_STATUSES } from '../lib/format';
import { ErrandList } from '../components/ErrandList';
import { Docket } from '../components/Docket';

export function Dashboard({ me, selectedId, onSelect }: { me: Me; selectedId: string | null; onSelect: (id: string) => void }) {
  const [errands, setErrands] = useState<Errand[]>([]);
  const [synced, setSynced] = useState(false);

  useEffect(() => {
    const sub = client.models.Errand.observeQuery().subscribe({
      next: ({ items, isSynced }) => {
        const mine = items
          .filter((e) => (e.owner ?? '').startsWith(me.userId))
          .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
        setErrands(mine);
        setSynced(isSynced);
      },
      error: (err) => console.error('errands subscription', err),
    });
    return () => sub.unsubscribe();
  }, [me.userId]);

  const active = errands.filter((e) => ACTIVE_STATUSES.includes(e.status));
  const past = errands.filter((e) => !ACTIVE_STATUSES.includes(e.status));
  const selected = errands.find((e) => e.id === selectedId) ?? active[0] ?? errands[0] ?? null;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Your errands</h1>
          <p>Post what you need done in Nigeria, pay into escrow, and follow every step as it happens.</p>
        </div>
        <a className="btn btn-primary" href="#/new">
          New errand
        </a>
      </div>
      <div className="split">
        <ErrandList
          groups={[
            { label: 'In progress', errands: active },
            { label: 'Finished', errands: past },
          ]}
          selectedId={selected?.id ?? null}
          onSelect={onSelect}
          empty={
            synced
              ? {
                  title: 'Send your first errand home',
                  body: 'Describe what you need bought or done, who receives it, and what you will pay the runner. You fund escrow only when you are ready.',
                  action: { label: 'Post an errand', href: '#/new' },
                }
              : { title: 'Loading your errands', body: 'Connecting to the live feed.' }
          }
        />
        {selected && <Docket errand={selected} role="requester" me={me} />}
      </div>
    </div>
  );
}
