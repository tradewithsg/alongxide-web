import type { Errand } from '../lib/client';
import { naira } from '../lib/format';
import { StatusChip } from './StatusChip';

type Group = { label?: string; errands: Errand[] };

export function ErrandList({
  groups,
  selectedId,
  onSelect,
  empty,
}: {
  groups: Group[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  empty: { title: string; body: string; action?: { label: string; href: string } };
}) {
  const total = groups.reduce((n, g) => n + g.errands.length, 0);
  if (total === 0) {
    return (
      <div className="list">
        <div className="list-empty">
          <h3>{empty.title}</h3>
          <p>{empty.body}</p>
          {empty.action && (
            <p style={{ marginTop: '1rem' }}>
              <a className="btn btn-primary" href={empty.action.href}>
                {empty.action.label}
              </a>
            </p>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="list">
      {groups.map((g, i) => (
        <div key={g.label ?? i}>
          {g.label && g.errands.length > 0 && <div className="list-section">{g.label}</div>}
          {g.errands.map((e) => (
            <button key={e.id} className="row" aria-current={e.id === selectedId} onClick={() => onSelect(e.id)}>
              <span className="row-title">{e.title}</span>
              <span className="row-money">{naira(e.escrowTotalNgn)}</span>
              <span className="row-sub">
                <StatusChip status={e.status} /> {e.area ? `${e.area}, ` : ''}
                {e.city}, for {e.recipientName}
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
