'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Wallet,
  TrendingUp,
  Car,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  apiFetch,
  ExpiringPolicyItem,
  formatDate,
  formatVND,
  INSURANCE_TYPE_LABEL,
  InsuranceStats,
} from '@/lib/api';

export default function DashboardPage() {
  const [stats, setStats] = useState<InsuranceStats | null>(null);
  const [expiring, setExpiring] = useState<ExpiringPolicyItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, expiringRes] = await Promise.all([
        apiFetch<InsuranceStats>('/stats'),
        apiFetch<ExpiringPolicyItem[]>('/policies/expiring?window=7_days'),
      ]);
      setStats(statsRes);
      setExpiring(expiringRes);
    } catch {
      // Handled by apiFetch redirect/auth
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const maxMonthlyRevenue = Math.max(
    1,
    ...(stats?.monthlyTrend.map((m) => m.revenue) ?? [1]),
  );

  return (
    <AppShell title="Tổng quan" onRefresh={loadData}>
      <div className="flex flex-col gap-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              label: 'Tổng doanh thu năm',
              value: stats ? formatVND(stats.totalRevenue) : '—',
              sub: `${stats?.totalPolicies ?? 0} hợp đồng`,
              icon: Wallet,
              color: 'var(--accent-primary)',
            },
            {
              label: 'Tổng hoa hồng',
              value: stats ? formatVND(stats.totalCommission) : '—',
              sub: 'Thu nhập thực tế',
              icon: TrendingUp,
              color: 'var(--status-success)',
            },
            {
              label: 'Số xe đang quản lý',
              value: stats ? String(stats.totalVehicles) : '—',
              sub: 'Xe ô tô đã lưu',
              icon: Car,
              color: 'var(--accent-primary)',
            },
            {
              label: 'Sắp hết hạn (7 ngày)',
              value: String(expiring.length),
              sub: 'Cần nhắc gia hạn ngay',
              icon: AlertTriangle,
              color: 'var(--status-warning)',
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="rounded-[var(--radius-md)] border p-5"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {loading ? (
                  <div className="animate-pulse space-y-3">
                    <div className="h-4 w-28 rounded bg-slate-200 dark:bg-zinc-800" />
                    <div className="h-7 w-36 rounded bg-slate-200 dark:bg-zinc-800" />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className="text-xs font-medium"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {kpi.label}
                      </span>
                      <Icon className="w-4 h-4" style={{ color: kpi.color }} />
                    </div>
                    <div className="text-2xl font-bold tabular-nums">
                      {kpi.value}
                    </div>
                    <div
                      className="text-xs mt-1"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {kpi.sub}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 12-Month Bar Chart */}
          <div
            className="lg:col-span-2 rounded-[var(--radius-md)] border p-5"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">
                Doanh thu 12 tháng ({stats?.year ?? new Date().getFullYear()})
              </h2>
              <span
                className="text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                Đơn vị: VNĐ
              </span>
            </div>

            <div className="h-48 flex items-end gap-2 pt-4">
              {(stats?.monthlyTrend ?? []).map((m) => {
                const heightPct = Math.max(
                  4,
                  Math.round((m.revenue / maxMonthlyRevenue) * 100),
                );
                return (
                  <div
                    key={m.month}
                    className="flex-1 flex flex-col items-center gap-1.5 group"
                  >
                    <div
                      title={`Tháng ${m.month}: ${formatVND(m.revenue)} (${m.policies} HĐ)`}
                      className="w-full rounded-t-[var(--radius-sm)] transition-opacity group-hover:opacity-80"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor:
                          m.revenue > 0
                            ? 'var(--accent-primary)'
                            : 'var(--border-subtle)',
                      }}
                    />
                    <span
                      className="text-[11px] tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      T{m.month}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* By Insurance Type */}
          <div
            className="rounded-[var(--radius-md)] border p-5 flex flex-col justify-between"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div>
              <h2 className="text-sm font-semibold mb-4">
                Phân bổ loại bảo hiểm
              </h2>
              <div className="flex flex-col gap-3">
                {(['TNDS', 'VAT_CHAT', 'COMBO'] as const).map((type) => {
                  const bucket = stats?.byInsuranceType?.[type] ?? {
                    count: 0,
                    revenue: 0,
                    commission: 0,
                  };
                  return (
                    <div
                      key={type}
                      className="p-3 rounded-[var(--radius-sm)] border"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex justify-between text-xs font-medium">
                        <span>{INSURANCE_TYPE_LABEL[type]}</span>
                        <span className="tabular-nums">{bucket.count} HĐ</span>
                      </div>
                      <div
                        className="flex justify-between text-xs mt-1 tabular-nums"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <span>Phí: {formatVND(bucket.revenue)}</span>
                        <span>HH: {formatVND(bucket.commission)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Expiring Soon Alert List */}
        <div
          className="rounded-[var(--radius-md)] border p-5"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">
              Hợp đồng sắp hết hạn trong 7 ngày tới
            </h2>
            <Link
              href="/renewals"
              className="text-xs font-medium flex items-center gap-1"
              style={{ color: 'var(--accent-primary)' }}
            >
              Xem tất cả <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {expiring.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Không có hợp đồng nào sắp hết hạn trong 7 ngày tới.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr
                    className="border-b text-xs"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <th className="py-2 pr-4">Khách hàng</th>
                    <th className="py-2 pr-4">Biển số</th>
                    <th className="py-2 pr-4">Loại BH</th>
                    <th className="py-2 pr-4">Ngày hết hạn</th>
                    <th className="py-2 text-right">Phí năm cũ</th>
                  </tr>
                </thead>
                <tbody>
                  {expiring.slice(0, 5).map((item) => (
                    <tr
                      key={item._id}
                      className="border-b last:border-b-0"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <td className="py-2.5 pr-4 font-medium">
                        {item.customer?.fullName ?? '—'}
                        <div
                          className="text-xs font-normal"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {item.customer?.phone}
                        </div>
                      </td>
                      <td className="py-2.5 pr-4 tabular-nums">
                        {item.vehicle?.licensePlate ?? '—'}
                      </td>
                      <td className="py-2.5 pr-4">
                        {INSURANCE_TYPE_LABEL[item.insuranceType]}
                      </td>
                      <td
                        className="py-2.5 pr-4 tabular-nums font-medium"
                        style={{ color: 'var(--status-warning)' }}
                      >
                        {formatDate(item.endDate)} ({item.daysRemaining} ngày)
                      </td>
                      <td className="py-2.5 text-right tabular-nums">
                        {formatVND(item.premiumAmount)}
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
