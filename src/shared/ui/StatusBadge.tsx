import type { WithdrawalStatus } from '@/shared/api/schemas';
import { statusColor, statusLabel } from '@/shared/lib/withdrawal';

export function StatusBadge({ status }: { status: WithdrawalStatus }) {
  return <span className={`rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold ${statusColor[status]}`}>{statusLabel[status]}</span>;
}
