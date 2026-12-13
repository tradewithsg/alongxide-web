import type { ErrandStatus } from './client';

const ngn = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 });

/** Whole naira for people: ₦20,000 */
export const naira = (amount: number | null | undefined) => `₦${ngn.format(Math.round(Number(amount ?? 0)))}`;

export const STATUS_LABEL: Record<ErrandStatus, string> = {
  POSTED: 'Waiting for escrow',
  FUNDED: 'Looking for a runner',
  ACCEPTED: 'Runner on the job',
  SHOPPING: 'At the market',
  IN_TRANSIT: 'On the way',
  DELIVERED: 'Delivered',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export type Tone = 'waiting' | 'funded' | 'moving' | 'done' | 'off';

export const STATUS_TONE: Record<ErrandStatus, Tone> = {
  POSTED: 'waiting',
  FUNDED: 'funded',
  ACCEPTED: 'moving',
  SHOPPING: 'moving',
  IN_TRANSIT: 'moving',
  DELIVERED: 'done',
  COMPLETED: 'done',
  CANCELLED: 'off',
};

export const ACTIVE_STATUSES: ErrandStatus[] = ['POSTED', 'FUNDED', 'ACCEPTED', 'SHOPPING', 'IN_TRANSIT', 'DELIVERED'];

export function formatWhen(iso: string | null | undefined) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function formatDate(iso: string | null | undefined) {
  if (!iso) return '';
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'long' });
}

export type Item = { name: string };

export function parseItems(json: unknown): string[] {
  if (!json) return [];
  try {
    const raw = typeof json === 'string' ? JSON.parse(json) : json;
    if (Array.isArray(raw)) return raw.map((x) => (typeof x === 'string' ? x : x?.name ?? '')).filter(Boolean);
  } catch {
    /* fall through */
  }
  return [];
}

/** Display name from the signed-in user's attributes or email. */
export function displayName(attrs: { preferred_username?: string; email?: string } | undefined, fallback: string) {
  if (attrs?.preferred_username) return attrs.preferred_username;
  if (attrs?.email) return attrs.email.split('@')[0];
  return fallback;
}
