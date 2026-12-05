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
  CONSULTING: {
    label: 'Đang tư vấn',
    color: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.12)',
  },
  QUOTED: {
    label: 'Đã gửi báo giá',
    color: '#7c3aed',
    bg: 'rgba(124, 58, 237, 0.12)',
  },
  CLOSED: {
    label: 'Đã chốt',
    color: 'var(--status-success)',
    bg: 'rgba(22, 163, 74, 0.12)',
  },
  FAILED: {
    label: 'Không thành công',
    color: 'var(--status-danger)',
    bg: 'rgba(220, 38, 38, 0.12)',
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
