'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, Download, Eye, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CustomerDetailDrawer } from '@/components/CustomerDetailDrawer';
import { StatusBadge } from '@/components/StatusBadge';
import {
  apiFetch,
  CUSTOMER_SOURCE_LABEL,
  CUSTOMER_STATUS_LABEL,
  CustomerItem,
  CustomerSource,
  formatDate,
  InsurancePolicy,
} from '@/lib/api';

type ExpiryFilter = '' | 'valid' | 'expiring_25' | 'expired';
type SortOption = 'newest' | 'oldest' | 'expiring_soon';

function getNearestTrackedPolicy(
  policies: InsurancePolicy[] = [],
): InsurancePolicy | null {
  if (!policies.length) return null;
  const activeOrPending = policies.filter((p) => !p.isRenewed);
  const pool = activeOrPending.length ? activeOrPending : policies;
  return [...pool].sort(
    (a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime(),
  )[0];
}

function getDaysRemaining(endDateStr: string): number {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const end = new Date(endDateStr);
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round(
    (endDay.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24),
  );
}

function getExpiryColor(days: number): string {
  if (days < 0) return 'var(--status-danger)';
  if (days <= 7) return '#ea580c';
  if (days <= 25) return '#ca8a04';
  return 'var(--text-primary)';
}

function CustomersContent() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('query') ?? '');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [sourceFilter, setSourceFilter] = useState<string>('');
  const [insurerFilter, setInsurerFilter] = useState<string>('');
  const [expiryFilter, setExpiryFilter] = useState<ExpiryFilter>('');
  const [yearFilter, setYearFilter] = useState<string>('');
  const [monthFilter, setMonthFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null,
  );

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<CustomerItem[]>('/customers?limit=100');
      setCustomers(data);
    } catch {
      // Handled by apiFetch
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const insurerOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of customers) {
      for (const p of c.policies ?? []) {
        if (p.insurerName?.trim()) set.add(p.insurerName.trim());
      }
    }
    return Array.from(set).sort();
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qPlate = q.replace(/[\s.-]+/g, '');

    const list = customers.filter((c) => {
      if (q) {
        const matchName = c.fullName.toLowerCase().includes(q);
        const matchPhone = c.phone.toLowerCase().includes(q);
        const matchPlate = (c.vehicles ?? []).some((v) =>
          (v.licensePlate ?? '').toLowerCase().includes(qPlate),
        );
        if (!matchName && !matchPhone && !matchPlate) return false;
      }

      if (statusFilter && c.status !== statusFilter) return false;
      if (sourceFilter && c.source !== sourceFilter) return false;

      if (
        insurerFilter &&
        !(c.policies ?? []).some(
          (p) => p.insurerName?.trim() === insurerFilter,
        )
      ) {
        return false;
      }

      if (expiryFilter) {
        const nearest = getNearestTrackedPolicy(c.policies);
        if (!nearest) return false;
        const days = getDaysRemaining(nearest.endDate);
        if (expiryFilter === 'valid' && days < 0) return false;
        if (expiryFilter === 'expiring_25' && (days < 0 || days > 25)) {
          return false;
        }
        if (expiryFilter === 'expired' && days >= 0) return false;
      }

      if (yearFilter || monthFilter) {
        const matchDate = (dateStr?: string) => {
          if (!dateStr) return false;
          const d = new Date(dateStr);
          if (Number.isNaN(d.getTime())) return false;
          if (yearFilter && d.getFullYear() !== Number(yearFilter)) return false;
          if (monthFilter && d.getMonth() + 1 !== Number(monthFilter)) {
            return false;
          }
          return true;
        };

        const baseDateMatch = matchDate(c.receivedDate || c.createdAt);
        const closedPolicyMatch = (c.policies ?? []).some((p) =>
          matchDate(p.closedDate || p.startDate),
        );
        if (!baseDateMatch && !closedPolicyMatch) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      }
      if (sortBy === 'expiring_soon') {
        const pa = getNearestTrackedPolicy(a.policies);
        const pb = getNearestTrackedPolicy(b.policies);
        if (!pa && !pb) return 0;
        if (!pa) return 1;
        if (!pb) return -1;
        return new Date(pa.endDate).getTime() - new Date(pb.endDate).getTime();
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    customers,
    query,
    statusFilter,
    sourceFilter,
    insurerFilter,
    expiryFilter,
    yearFilter,
    monthFilter,
    sortBy,
  ]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c._id === selectedCustomerId) ?? null,
    [customers, selectedCustomerId],
  );

  const exportExcelCsv = () => {
    const headers = [
      'Họ và tên',
      'Số điện thoại',
      'Trạng thái',
      'Nguồn',
      'Xe & Biển số',
      'Hết hạn bảo hiểm',
    ];
    const rows = filteredCustomers.map((c) => {
      const vehiclesText = (c.vehicles ?? [])
        .map((v) =>
          [v.brand, v.model, v.licensePlate].filter(Boolean).join(' '),
        )
        .join(' | ');
      const nearest = getNearestTrackedPolicy(c.policies);
      return [
        c.fullName,
        c.phone,
        CUSTOMER_STATUS_LABEL[c.status] ?? c.status,
        c.source ? CUSTOMER_SOURCE_LABEL[c.source] : '',
        vehiclesText,
        nearest ? formatDate(nearest.endDate) : '',
      ];
    });

    const escapeCsv = (val: string) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const csv =
      '\uFEFF' +
      [headers, ...rows]
        .map((r) => r.map(escapeCsv).join(','))
        .join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `khach-hang-bao-hiem-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectClass =
    'px-3 py-2 text-sm rounded-[var(--radius-sm)] border outline-none';
  const selectStyle = {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-subtle)',
  };

  return (
    <AppShell title="Khách hàng & Xe" onRefresh={loadCustomers}>
      <div className="flex flex-col gap-4">
        {/* Tìm kiếm và bộ lọc */}
        <div
          className="rounded-[var(--radius-md)] border p-4 flex flex-col gap-3"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo họ tên, số điện thoại, biển số xe..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-[var(--radius-sm)] border outline-none"
                style={selectStyle}
              />
            </div>

            <button
              type="button"
              onClick={exportExcelCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-[var(--radius-sm)] border hover:opacity-80"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Download className="w-4 h-4" />
              Xuất Excel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className={selectClass}
              style={selectStyle}
            >
              <option value="">Tất cả năm</option>
              {yearOptions.map((y) => (
                <option key={y} value={String(y)}>
                  Năm {y}
                </option>
              ))}
            </select>

            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className={selectClass}
              style={selectStyle}
            >
              <option value="">Tất cả tháng</option>
              {Array.from({ length: 12 }, (_, idx) => (
                <option key={idx + 1} value={String(idx + 1)}>
                  Tháng {idx + 1}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={selectClass}
              style={selectStyle}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="NEW_INQUIRY">Mới hỏi giá</option>
              <option value="CONSULTING">Đang tư vấn</option>
              <option value="QUOTED">Đã gửi báo giá</option>
              <option value="CLOSED">Đã chốt</option>
              <option value="FAILED">Không thành công</option>
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className={selectClass}
              style={selectStyle}
            >
              <option value="">Tất cả nguồn</option>
              {(Object.keys(CUSTOMER_SOURCE_LABEL) as CustomerSource[]).map(
                (s) => (
                  <option key={s} value={s}>
                    {CUSTOMER_SOURCE_LABEL[s]}
                  </option>
                ),
              )}
            </select>

            <select
              value={insurerFilter}
              onChange={(e) => setInsurerFilter(e.target.value)}
              className={selectClass}
              style={selectStyle}
            >
              <option value="">Tất cả hãng bảo hiểm</option>
              {insurerOptions.map((ins) => (
                <option key={ins} value={ins}>
                  {ins}
                </option>
              ))}
            </select>

            <select
              value={expiryFilter}
              onChange={(e) => setExpiryFilter(e.target.value as ExpiryFilter)}
              className={selectClass}
              style={selectStyle}
            >
              <option value="">Tất cả thời hạn BH</option>
              <option value="valid">Còn hiệu lực</option>
              <option value="expiring_25">Sắp hết hạn trong 25 ngày</option>
              <option value="expired">Đã hết hạn</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className={selectClass}
              style={selectStyle}
            >
              <option value="newest">Sắp xếp: Mới nhất</option>
              <option value="oldest">Sắp xếp: Cũ nhất</option>
              <option value="expiring_soon">Sắp xếp: Sắp hết hạn</option>
            </select>
          </div>
        </div>

        {/* Bảng danh sách 5 cột */}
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
              <div className="h-10 rounded bg-slate-200 dark:bg-zinc-800" />
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center gap-2">
              <Users
                className="w-8 h-8"
                style={{ color: 'var(--text-muted)' }}
              />
              <p className="text-sm font-medium">Không tìm thấy khách hàng nào</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Thử thay đổi điều kiện tìm kiếm hoặc bấm &quot;+ Thêm khách hàng&quot;.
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
                    <th className="py-3 px-4">Xe &amp; Biển số</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4">Hết hạn bảo hiểm</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((c) => {
                    const firstVehicle = c.vehicles?.[0];
                    const extraVehiclesCount = Math.max(
                      0,
                      (c.vehicles?.length ?? 0) - 1,
                    );
                    const nearestPolicy = getNearestTrackedPolicy(c.policies);
                    const days = nearestPolicy
                      ? getDaysRemaining(nearestPolicy.endDate)
                      : null;

                    return (
                      <tr
                        key={c._id}
                        className="border-b last:border-b-0"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <td className="py-3 px-4">
                          <div className="font-medium">{c.fullName}</div>
                          <div
                            className="text-xs tabular-nums"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {c.phone}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {firstVehicle ? (
                            <div className="text-xs">
                              <span>
                                {[firstVehicle.brand, firstVehicle.model]
                                  .filter(Boolean)
                                  .join(' ') || 'Xe ô tô'}
                              </span>
                              {firstVehicle.licensePlate && (
                                <span className="font-semibold tabular-nums ml-1.5">
                                  · {firstVehicle.licensePlate}
                                </span>
                              )}
                              {extraVehiclesCount > 0 && (
                                <span
                                  className="ml-1.5"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  (+{extraVehiclesCount} xe)
                                </span>
                              )}
                            </div>
                          ) : (
                            <span
                              className="text-xs"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              —
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="py-3 px-4 tabular-nums font-medium text-xs">
                          {nearestPolicy && days !== null ? (
                            <span style={{ color: getExpiryColor(days) }}>
                              {formatDate(nearestPolicy.endDate)}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedCustomerId(c._id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border hover:opacity-80"
                            style={{
                              backgroundColor: 'var(--bg-canvas)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Xem chi tiết
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <CustomerDetailDrawer
        customer={selectedCustomer}
        onClose={() => setSelectedCustomerId(null)}
        onUpdated={loadCustomers}
      />
    </AppShell>
  );
}

export default function CustomersPage() {
  return (
    <Suspense fallback={null}>
      <CustomersContent />
    </Suspense>
  );
}
