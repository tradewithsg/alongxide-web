import { useEffect, useRef, useState } from 'react';
import { getUrl } from 'aws-amplify/storage';
import { client, type StatusEvent } from '../lib/client';
import { STATUS_LABEL, STATUS_TONE, formatWhen } from '../lib/format';

function ReceiptPhoto({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    getUrl({ path, options: { expiresIn: 3600 } })
      .then((r) => {
        if (!cancelled) setUrl(r.url.toString());
      })
      .catch(() => setUrl(null));
    return () => {
      cancelled = true;
    };
  }, [path]);
  if (!url) return null;
  return <img className="event-photo" src={url} alt="Receipt photo uploaded by the runner" loading="lazy" />;
}

/**
 * Live status timeline. observeQuery() opens an AppSync subscription, so a
 * requester in London sees the runner's update from Benin City without reloading.
 */
export function Timeline({ errandId }: { errandId: string }) {
  const [events, setEvents] = useState<StatusEvent[]>([]);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [synced, setSynced] = useState(false);
  const seen = useRef<Set<string>>(new Set());

  // The parent keys this component on the errand id, so state resets on change.
  useEffect(() => {
    const sub = client.models.StatusEvent.observeQuery({ filter: { errandId: { eq: errandId } } }).subscribe({
      next: ({ items, isSynced }) => {
        const sorted = [...items].sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''));
        const unseen = sorted.filter((e) => !seen.current.has(e.id));
        if (seen.current.size > 0 && unseen.length) setFreshId(unseen[unseen.length - 1].id);
        for (const e of sorted) seen.current.add(e.id);
        setEvents(sorted);
        setSynced(isSynced);
      },
      error: (err) => console.error('timeline subscription', err),
    });
    return () => sub.unsubscribe();
  }, [errandId]);

  return (
    <section className="timeline" aria-live="polite">
      <h3>
        Timeline
        <span className="live">
          <i aria-hidden="true" /> {synced ? 'live' : 'connecting'}
        </span>
      </h3>
      {events.length === 0 ? (
        <p className="timeline-empty">{synced ? 'Nothing yet. The first stamp lands when the errand is posted.' : 'Loading the timeline.'}</p>
      ) : (
        <ol>
          {events.map((e) => (
            <li key={e.id} className={`event${e.id === freshId ? ' fresh' : ''}`} data-tone={STATUS_TONE[e.status]}>
              <div className="event-head">
                <strong>{STATUS_LABEL[e.status]}</strong>
                <span className="event-time">
                  {formatWhen(e.createdAt)} by {e.actorName || e.actor.toLowerCase()}
                </span>
              </div>
              {e.note && <p className="event-note">{e.note}</p>}
              {e.photoPath && <ReceiptPhoto path={e.photoPath} />}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
