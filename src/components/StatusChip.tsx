import type { ErrandStatus } from '../lib/client';
import { STATUS_LABEL, STATUS_TONE } from '../lib/format';

export function StatusChip({ status }: { status: ErrandStatus }) {
  return (
    <span className="chip" data-tone={STATUS_TONE[status]}>
      {STATUS_LABEL[status]}
    </span>
  );
}
