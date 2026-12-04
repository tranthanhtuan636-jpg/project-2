import { CustomerStatus } from '@/lib/api';

const STATUS_CONFIG: Record<
  CustomerStatus,
  { label: string; color: string; bg: string }
> = {
  NEW_INQUIRY: {
    label: 'Mới hỏi giá',
    color: 'var(--accent-primary)',
    bg: 'rgba(37, 99, 235, 0.12)',
  },
  CLOSED: {
    label: 'Đã chốt',
    color: 'var(--status-success)',
    bg: 'rgba(22, 163, 74, 0.12)',
  },
  EXPIRING_SOON: {
    label: 'Sắp hết hạn',
    color: 'var(--status-warning)',
    bg: 'rgba(217, 119, 6, 0.14)',
  },
  RENEWED: {
    label: 'Đã gia hạn',
    color: 'var(--text-secondary)',
    bg: 'rgba(148, 163, 184, 0.16)',
  },
};

export function StatusBadge({ status }: { status: CustomerStatus }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.NEW_INQUIRY;
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap"
      style={{ color: cfg.color, backgroundColor: cfg.bg }}
    >
      {cfg.label}
    </span>
  );
}
