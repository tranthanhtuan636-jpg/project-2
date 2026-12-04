'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock, CheckCircle } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useToast } from '@/components/Toast';
import {
  apiFetch,
  ExpiringPolicyItem,
  formatDate,
  formatVND,
  INSURANCE_TYPE_LABEL,
} from '@/lib/api';

type WindowTab = 'today' | '7_days' | '30_days' | 'overdue';

const TABS: Array<{ key: WindowTab; label: string }> = [
  { key: 'today', label: 'Hôm nay' },
  { key: '7_days', label: '7 ngày tới' },
  { key: '30_days', label: '30 ngày tới' },
  { key: 'overdue', label: 'Quá hạn' },
];

export default function RenewalsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<WindowTab>('7_days');
  const [items, setItems] = useState<ExpiringPolicyItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRenewals = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<ExpiringPolicyItem[]>(
        `/policies/expiring?window=${tab}`,
      );
      setItems(data);
    } catch {
      // Handled by apiFetch
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    loadRenewals();
  }, [loadRenewals]);

  const markRenewed = async (policyId: string) => {
    try {
      await apiFetch(`/policies/${policyId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isRenewed: true }),
      });
      setItems((prev) => prev.filter((item) => item._id !== policyId));
      showToast('Đã đánh dấu hợp đồng đã gia hạn');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Cập nhật thất bại',
        'error',
      );
    }
  };

  return (
    <AppShell title="Lịch gia hạn bảo hiểm" onRefresh={loadRenewals}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className="px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] border"
                style={{
                  backgroundColor: active
                    ? 'var(--accent-primary)'
                    : 'var(--bg-elevated)',
                  borderColor: active
                    ? 'var(--accent-primary)'
                    : 'var(--border-subtle)',
                  color: active ? '#ffffff' : 'var(--text-secondary)',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div
          className="rounded-[var(--radius-md)] border overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {loading ? (
            <div className="p-6 space-y-3 animate-pulse">
              <div className="h-10 rounded bg-slate-200 dark:bg-zinc-800" />
              <div className="h-10 rounded bg-slate-200 dark:bg-zinc-800" />
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center gap-2">
              <CalendarClock
                className="w-8 h-8"
                style={{ color: 'var(--text-muted)' }}
              />
              <p className="text-sm font-medium">
                Không có hợp đồng nào trong mục này
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr
                    className="border-b text-xs"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <th className="py-3 px-4">Khách hàng</th>
                    <th className="py-3 px-4">Xe & Biển số</th>
                    <th className="py-3 px-4">Loại BH & Hãng</th>
                    <th className="py-3 px-4">Hết hạn</th>
                    <th className="py-3 px-4 text-right">Phí năm cũ</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((p) => (
                    <tr
                      key={p._id}
                      className="border-b last:border-b-0"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium">
                          {p.customer?.fullName ?? '—'}
                        </div>
                        <div
                          className="text-xs"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {p.customer?.phone}
                          {p.customer?.tiktokHandle
                            ? ` · ${p.customer.tiktokHandle}`
                            : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold tabular-nums">
                          {p.vehicle?.licensePlate ?? '—'}
                        </div>
                        <div
                          className="text-xs"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {[p.vehicle?.brand, p.vehicle?.model]
                            .filter(Boolean)
                            .join(' ')}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div>{INSURANCE_TYPE_LABEL[p.insuranceType]}</div>
                        <div style={{ color: 'var(--text-muted)' }}>
                          {p.insurerName}
                        </div>
                      </td>
                      <td
                        className="py-3 px-4 tabular-nums font-medium"
                        style={{
                          color:
                            p.daysRemaining < 0
                              ? 'var(--status-danger)'
                              : 'var(--status-warning)',
                        }}
                      >
                        {formatDate(p.endDate)}
                        <div className="text-xs">
                          {p.daysRemaining < 0
                            ? `Quá hạn ${Math.abs(p.daysRemaining)} ngày`
                            : `Còn ${p.daysRemaining} ngày`}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {formatVND(p.premiumAmount)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => markRenewed(p._id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)]"
                          style={{ backgroundColor: 'var(--status-success)' }}
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          Đã gia hạn
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
