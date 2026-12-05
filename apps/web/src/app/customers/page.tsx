'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, Trash2, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { useToast } from '@/components/Toast';
import {
  apiFetch,
  CustomerItem,
  CustomerStatus,
  formatDate,
  formatVND,
  PLATE_TYPE_LABEL,
} from '@/lib/api';

function CustomersContent() {
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const [query, setQuery] = useState(searchParams.get('query') ?? '');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('query', query.trim());
      if (statusFilter) params.set('status', statusFilter);
      params.set('limit', '50');
      const data = await apiFetch<CustomerItem[]>(
        `/customers?${params.toString()}`,
      );
      setCustomers(data);
    } catch {
      // Handled by apiFetch
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleStatusChange = async (id: string, status: CustomerStatus) => {
    try {
      await apiFetch(`/customers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setCustomers((prev) =>
        prev.map((c) => (c._id === id ? { ...c, status } : c)),
      );
      showToast('Đã cập nhật trạng thái khách hàng');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Cập nhật thất bại',
        'error',
      );
    }
  };

  const handleCareDateChange = async (id: string, nextCareDate: string) => {
    try {
      await apiFetch(`/customers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ nextCareDate: nextCareDate || null }),
      });
      setCustomers((prev) =>
        prev.map((c) =>
          c._id === id ? { ...c, nextCareDate: nextCareDate || undefined } : c,
        ),
      );
      showToast('Đã cập nhật lịch hẹn chăm sóc');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Cập nhật lịch hẹn thất bại',
        'error',
      );
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Xóa khách hàng "${name}" và toàn bộ xe/hợp đồng liên quan?`)) {
      return;
    }
    try {
      await apiFetch(`/customers/${id}`, { method: 'DELETE' });
      setCustomers((prev) => prev.filter((c) => c._id !== id));
      showToast('Đã xóa khách hàng');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa thất bại', 'error');
    }
  };

  return (
    <AppShell title="Khách hàng & Xe" onRefresh={loadCustomers}>
      <div className="flex flex-col gap-4">
        {/* Filter Bar */}
        <div
          className="rounded-[var(--radius-md)] border p-4 flex flex-wrap items-center gap-3"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên, SĐT, TikTok ID, biển số xe..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-[var(--radius-sm)] border outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-subtle)',
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm rounded-[var(--radius-sm)] border outline-none"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="NEW_INQUIRY">Mới hỏi giá</option>
            <option value="CONSULTING">Đang tư vấn</option>
            <option value="QUOTED">Đã gửi báo giá</option>
            <option value="CLOSED">Đã chốt</option>
            <option value="FAILED">Không thành công</option>
          </select>
        </div>

        {/* Data Table */}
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
          ) : customers.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center gap-2">
              <Users
                className="w-8 h-8"
                style={{ color: 'var(--text-muted)' }}
              />
              <p className="text-sm font-medium">Chưa có khách hàng nào</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Bấm nút &quot;+ Thêm khách hàng&quot; ở góc trên bên phải để tạo hồ sơ mới.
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
                    <th className="py-3 px-4">Biển số & Xe</th>
                    <th className="py-3 px-4">Hợp đồng gần nhất</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4">Hẹn chăm sóc</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => {
                    const latestPolicy = c.policies?.[0];
                    return (
                      <tr
                        key={c._id}
                        className="border-b last:border-b-0"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <td className="py-3 px-4">
                          <div className="font-medium">{c.fullName}</div>
                          <div
                            className="text-xs"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {c.phone}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {c.vehicles?.length ? (
                            c.vehicles.map((v) => (
                              <div key={v._id} className="text-xs flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold tabular-nums">
                                  {v.licensePlate}
                                </span>
                                {v.plateType && (
                                  <span
                                    className="px-1.5 py-0.5 rounded text-[10px] font-medium border"
                                    style={{
                                      backgroundColor:
                                        v.plateType === 'YELLOW'
                                          ? 'rgba(234, 179, 8, 0.16)'
                                          : 'var(--bg-surface)',
                                      borderColor:
                                        v.plateType === 'YELLOW'
                                          ? 'rgba(202, 138, 4, 0.4)'
                                          : 'var(--border-subtle)',
                                      color:
                                        v.plateType === 'YELLOW'
                                          ? '#a16207'
                                          : 'var(--text-secondary)',
                                    }}
                                  >
                                    {PLATE_TYPE_LABEL[v.plateType]}
                                  </span>
                                )}
                                <span style={{ color: 'var(--text-muted)' }}>
                                  {[v.brand, v.model, v.manufactureYear]
                                    .filter(Boolean)
                                    .join(' ')}
                                </span>
                              </div>
                            ))
                          ) : (
                            <span
                              className="text-xs"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              Chưa có xe
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {latestPolicy ? (
                            <div className="text-xs">
                              <div className="font-medium tabular-nums">
                                {latestPolicy.insurerName} ·{' '}
                                {formatVND(latestPolicy.premiumAmount)}
                              </div>
                              <div style={{ color: 'var(--text-muted)' }}>
                                Hết hạn: {formatDate(latestPolicy.endDate)}
                              </div>
                            </div>
                          ) : (
                            <span
                              className="text-xs"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              Chưa có HĐ
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <StatusBadge status={c.status} />
                            <select
                              value={c.status}
                              onChange={(e) =>
                                handleStatusChange(
                                  c._id,
                                  e.target.value as CustomerStatus,
                                )
                              }
                              className="text-xs px-1.5 py-1 rounded border"
                              style={{
                                backgroundColor: 'var(--bg-canvas)',
                                borderColor: 'var(--border-subtle)',
                              }}
                            >
                              <option value="NEW_INQUIRY">Mới hỏi giá</option>
                              <option value="CONSULTING">Đang tư vấn</option>
                              <option value="QUOTED">Đã gửi báo giá</option>
                              <option value="CLOSED">Đã chốt</option>
                              <option value="FAILED">Không thành công</option>
                            </select>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="date"
                            value={
                              c.nextCareDate
                                ? new Date(c.nextCareDate)
                                    .toISOString()
                                    .slice(0, 10)
                                : ''
                            }
                            onChange={(e) =>
                              handleCareDateChange(c._id, e.target.value)
                            }
                            className="text-xs px-2 py-1 rounded border tabular-nums"
                            style={{
                              backgroundColor: 'var(--bg-canvas)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          />
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(c._id, c.fullName)}
                            className="p-1.5 rounded hover:opacity-80"
                            style={{ color: 'var(--status-danger)' }}
                            title="Xóa khách hàng"
                          >
                            <Trash2 className="w-4 h-4" />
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
