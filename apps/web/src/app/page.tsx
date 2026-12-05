'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Wallet,
  TrendingUp,
  Users,
  UserCheck,
  CalendarClock,
  AlertTriangle,
  Clock,
  AlertOctagon,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  CustomerSourceDonutChart,
  InsurerBarChart,
  RevenueCommissionLineChart,
} from '@/components/DashboardCharts';
import { StatusBadge } from '@/components/StatusBadge';
import { useToast } from '@/components/Toast';
import {
  apiFetch,
  CUSTOMER_STATUS_LABEL,
  CustomerItem,
  CustomerStatus,
  DashboardReminders,
  formatDate,
  formatVND,
  INSURANCE_TYPE_LABEL,
  InsuranceStats,
  InsuranceType,
  PaymentStatus,
  ReminderItem,
  RENEWAL_CARE_LABEL,
  RenewalCareStatus,
} from '@/lib/api';

type ReminderTab = 'today' | 'within25Days' | 'within7Days' | 'overdue';
type KpiDetailType = 'revenue' | 'commission' | 'customers' | 'closed_customers';

const STATUS_BAR_ORDER: Array<{
  status: CustomerStatus;
  label: string;
  color: string;
}> = [
  { status: 'NEW_INQUIRY', label: 'Mới hỏi giá', color: '#2563eb' },
  { status: 'CONSULTING', label: 'Đang tư vấn', color: '#0284c7' },
  { status: 'QUOTED', label: 'Đã gửi báo giá', color: '#7c3aed' },
  { status: 'CLOSED', label: 'Đã chốt', color: '#16a34a' },
  { status: 'FAILED', label: 'Không thành công', color: '#dc2626' },
];

export default function DashboardPage() {
  const { showToast } = useToast();
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  // 1. Bộ lọc thời gian (mặc định tháng & năm hiện tại)
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<string>(
    String(currentMonth),
  );

  const [stats, setStats] = useState<InsuranceStats | null>(null);
  const [reminders, setReminders] = useState<DashboardReminders | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingReminders, setLoadingReminders] = useState(true);

  const [activeReminderTab, setActiveReminderTab] =
    useState<ReminderTab>('today');

  // Drill-down modal state (KPI cards or Customer Status bars)
  const [detailModal, setDetailModal] = useState<{
    title: string;
    mode: 'policies' | 'customers';
    items: Array<Record<string, unknown>>;
  } | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Callback date modal when choosing "Hẹn liên hệ lại"
  const [callbackTarget, setCallbackTarget] = useState<ReminderItem | null>(
    null,
  );
  const [callbackDateInput, setCallbackDateInput] = useState(
    now.toISOString().slice(0, 10),
  );

  // Renewed policy modal when choosing "Đã tái tục"
  const [renewTarget, setRenewTarget] = useState<ReminderItem | null>(null);
  const [renewForm, setRenewForm] = useState({
    insuranceType: 'TNDS' as InsuranceType,
    insurerName: '',
    startDate: now.toISOString().slice(0, 10),
    endDate: (() => {
      const d = new Date();
      d.setFullYear(d.getFullYear() + 1);
      return d.toISOString().slice(0, 10);
    })(),
    premiumAmount: '',
    commissionAmount: '',
    paymentStatus: 'PAID' as PaymentStatus,
  });

  const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const qs = new URLSearchParams({
        year: String(selectedYear),
        month: selectedMonth,
      });
      const res = await apiFetch<InsuranceStats>(`/stats?${qs.toString()}`);
      setStats(res);
    } catch {
      // Handled by apiFetch
    } finally {
      setLoadingStats(false);
    }
  }, [selectedYear, selectedMonth]);

  const loadReminders = useCallback(async () => {
    setLoadingReminders(true);
    try {
      const res = await apiFetch<DashboardReminders>('/policies/reminders');
      setReminders(res);
    } catch {
      // Handled by apiFetch
    } finally {
      setLoadingReminders(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  const refreshAll = () => {
    loadStats();
    loadReminders();
  };

  const openKpiDetail = async (type: KpiDetailType, title: string) => {
    setLoadingDetail(true);
    setDetailModal({
      title,
      mode:
        type === 'revenue' || type === 'commission' ? 'policies' : 'customers',
      items: [],
    });
    try {
      const qs = new URLSearchParams({
        type,
        year: String(selectedYear),
        month: selectedMonth,
      });
      const items = await apiFetch<Array<Record<string, unknown>>>(
        `/stats/details?${qs.toString()}`,
      );
      setDetailModal({
        title,
        mode:
          type === 'revenue' || type === 'commission'
            ? 'policies'
            : 'customers',
        items,
      });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không tải được chi tiết',
        'error',
      );
    } finally {
      setLoadingDetail(false);
    }
  };

  const openStatusDetail = async (status: CustomerStatus, label: string) => {
    setLoadingDetail(true);
    setDetailModal({
      title: `Khách hàng: ${label}`,
      mode: 'customers',
      items: [],
    });
    try {
      const items = await apiFetch<CustomerItem[]>(
        `/customers?status=${status}&limit=100`,
      );
      setDetailModal({
        title: `Khách hàng: ${label}`,
        mode: 'customers',
        items: items as unknown as Array<Record<string, unknown>>,
      });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không tải được danh sách',
        'error',
      );
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCareStatusChange = async (
    item: ReminderItem,
    newStatus: RenewalCareStatus,
  ) => {
    if (item.kind === 'customer_care') {
      if (newStatus === 'CALLBACK_SCHEDULED') {
        setCallbackTarget(item);
        return;
      }
      try {
        await apiFetch(`/customers/${item._id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            nextCareDate: null,
            ...(newStatus === 'RENEWED' ? { status: 'CLOSED' } : {}),
            ...(newStatus === 'NOT_RENEWING' ? { status: 'FAILED' } : {}),
          }),
        });
        showToast('Đã cập nhật lịch chăm sóc khách hàng');
        loadReminders();
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Cập nhật thất bại',
          'error',
        );
      }
      return;
    }

    if (newStatus === 'CALLBACK_SCHEDULED') {
      setCallbackTarget(item);
      return;
    }

    if (newStatus === 'RENEWED') {
      setRenewTarget(item);
      setRenewForm((prev) => ({
        ...prev,
        insuranceType: item.insuranceType ?? 'TNDS',
        insurerName: item.insurerName || '',
        premiumAmount: item.premiumAmount ? String(item.premiumAmount) : '',
      }));
      return;
    }

    try {
      await apiFetch(`/policies/${item._id}/care`, {
        method: 'PATCH',
        body: JSON.stringify({ careStatus: newStatus }),
      });
      showToast('Đã cập nhật trạng thái chăm sóc tái tục');
      loadReminders();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Cập nhật thất bại',
        'error',
      );
    }
  };

  const submitCallbackDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!callbackTarget) return;
    try {
      if (callbackTarget.kind === 'customer_care') {
        await apiFetch(`/customers/${callbackTarget._id}`, {
          method: 'PATCH',
          body: JSON.stringify({ nextCareDate: callbackDateInput }),
        });
      } else {
        await apiFetch(`/policies/${callbackTarget._id}/care`, {
          method: 'PATCH',
          body: JSON.stringify({
            careStatus: 'CALLBACK_SCHEDULED',
            callbackDate: callbackDateInput,
          }),
        });
      }
      showToast(`Đã hẹn liên hệ lại vào ${formatDate(callbackDateInput)}`);
      setCallbackTarget(null);
      loadReminders();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể lưu lịch hẹn',
        'error',
      );
    }
  };

  const submitRenewPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewTarget) return;
    try {
      await apiFetch(`/policies/${renewTarget._id}/care`, {
        method: 'PATCH',
        body: JSON.stringify({
          careStatus: 'RENEWED',
          newPolicy: {
            insuranceType: renewForm.insuranceType,
            insurerName: renewForm.insurerName,
            closedDate: new Date().toISOString().slice(0, 10),
            startDate: renewForm.startDate,
            endDate: renewForm.endDate,
            premiumAmount: Number(renewForm.premiumAmount || 0),
            commissionAmount: Number(renewForm.commissionAmount || 0),
            paymentStatus: renewForm.paymentStatus,
          },
        }),
      });
      showToast('Đã liên kết hợp đồng tái tục mới và dừng nhắc hợp đồng cũ');
      setRenewTarget(null);
      refreshAll();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể lưu tái tục',
        'error',
      );
    }
  };

  const activeReminderList: ReminderItem[] =
    activeReminderTab === 'today'
      ? reminders?.todayItems ?? []
      : activeReminderTab === 'within25Days'
        ? reminders?.within25DaysItems ?? []
        : activeReminderTab === 'within7Days'
          ? reminders?.within7DaysItems ?? []
          : reminders?.overdueItems ?? [];

  const totalCustomersAllTime = Math.max(
    1,
    STATUS_BAR_ORDER.reduce(
      (sum, s) => sum + (stats?.byCustomerStatus?.[s.status] ?? 0),
      0,
    ),
  );

  return (
    <AppShell title="Dashboard" onRefresh={refreshAll}>
      <div className="flex flex-col gap-6">
        {/* 1. Tiêu đề Dashboard & Dropdown chọn năm, tháng */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Tổng quan kinh doanh</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Số liệu doanh số &amp; hoa hồng tính theo ngày chốt hợp đồng
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              aria-label="Năm thống kê"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-3 py-2 text-sm rounded-[var(--radius-sm)] border outline-none"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  Năm {y}
                </option>
              ))}
            </select>

            <select
              aria-label="Tháng thống kê"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 text-sm rounded-[var(--radius-sm)] border outline-none"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <option value="all">Tổng cả năm</option>
              {Array.from({ length: 12 }, (_, idx) => (
                <option key={idx + 1} value={String(idx + 1)}>
                  Tháng {idx + 1}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* 2. Bốn thẻ chỉ số tổng quan kinh doanh */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              key: 'revenue' as KpiDetailType,
              label: 'Tổng doanh số',
              value: stats ? formatVND(stats.totalRevenue) : '—',
              icon: Wallet,
              color: 'var(--accent-primary)',
            },
            {
              key: 'commission' as KpiDetailType,
              label: 'Tổng hoa hồng',
              value: stats ? formatVND(stats.totalCommission) : '—',
              icon: TrendingUp,
              color: 'var(--status-success)',
            },
            {
              key: 'customers' as KpiDetailType,
              label: 'Tổng khách hàng',
              value: stats ? String(stats.totalCustomers) : '—',
              icon: Users,
              color: 'var(--accent-primary)',
            },
            {
              key: 'closed_customers' as KpiDetailType,
              label: 'Khách hàng đã chốt',
              value: stats ? String(stats.closedCustomers) : '—',
              icon: UserCheck,
              color: 'var(--status-success)',
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <button
                key={kpi.key}
                type="button"
                onClick={() => openKpiDetail(kpi.key, kpi.label)}
                className="text-left rounded-[var(--radius-md)] border p-5 transition-shadow hover:shadow-sm"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {loadingStats ? (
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
                  </>
                )}
              </button>
            );
          })}
        </section>

        {/* 3. Biểu đồ đường doanh số và hoa hồng */}
        <section
          className="rounded-[var(--radius-md)] border p-5"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <h3 className="text-sm font-semibold mb-3">
            Biểu đồ Doanh số &amp; Hoa hồng theo tháng (Năm {selectedYear})
          </h3>
          <RevenueCommissionLineChart
            data={
              stats?.monthlyTrend ??
              Array.from({ length: 12 }, (_, i) => ({
                month: i + 1,
                revenue: 0,
                commission: 0,
              }))
            }
            selectedMonth={
              selectedMonth === 'all' ? null : Number(selectedMonth)
            }
          />
        </section>

        {/* 4. Nhắc lịch chăm sóc và tái tục */}
        <section
          className="rounded-[var(--radius-md)] border p-5 flex flex-col gap-4"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div>
            <h3 className="text-sm font-semibold">
              Nhắc lịch chăm sóc và tái tục
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Tự động nhắc theo ngày hết hạn thực tế hôm nay ({formatDate(now.toISOString())})
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                key: 'today' as ReminderTab,
                label: 'Lịch chăm sóc hôm nay',
                count: reminders?.counts.today ?? 0,
                icon: CalendarClock,
                color: 'var(--accent-primary)',
              },
              {
                key: 'within25Days' as ReminderTab,
                label: 'Sắp hết hạn trong 25 ngày',
                count: reminders?.counts.within25Days ?? 0,
                icon: Clock,
                color: '#0284c7',
              },
              {
                key: 'within7Days' as ReminderTab,
                label: 'Sắp hết hạn trong 7 ngày',
                count: reminders?.counts.within7Days ?? 0,
                icon: AlertTriangle,
                color: 'var(--status-warning)',
              },
              {
                key: 'overdue' as ReminderTab,
                label: 'Đã hết hạn chưa xử lý',
                count: reminders?.counts.overdue ?? 0,
                icon: AlertOctagon,
                color: 'var(--status-danger)',
              },
            ].map((card) => {
              const Icon = card.icon;
              const active = activeReminderTab === card.key;
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => setActiveReminderTab(card.key)}
                  className="text-left p-4 rounded-[var(--radius-sm)] border transition-colors"
                  style={{
                    backgroundColor: active
                      ? 'rgba(37, 99, 235, 0.08)'
                      : 'var(--bg-surface)',
                    borderColor: active
                      ? 'var(--accent-primary)'
                      : 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium">{card.label}</span>
                    <Icon className="w-4 h-4" style={{ color: card.color }} />
                  </div>
                  <div className="text-xl font-bold tabular-nums">
                    {loadingReminders ? '—' : card.count}
                  </div>
                </button>
              );
            })}
          </div>

          {activeReminderList.length === 0 ? (
            <p
              className="text-sm py-6 text-center"
              style={{ color: 'var(--text-muted)' }}
            >
              Không có khách hàng nào cần xử lý trong mục này.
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
                    <th className="py-2.5 pr-3">Họ và tên</th>
                    <th className="py-2.5 pr-3">Số điện thoại</th>
                    <th className="py-2.5 pr-3">Dòng xe</th>
                    <th className="py-2.5 pr-3">Biển số xe</th>
                    <th className="py-2.5 pr-3">Loại bảo hiểm</th>
                    <th className="py-2.5 pr-3">Hãng bảo hiểm</th>
                    <th className="py-2.5 pr-3">Ngày hết hạn</th>
                    <th className="py-2.5 pr-3">Số ngày còn hiệu lực</th>
                    <th className="py-2.5">Trạng thái chăm sóc tái tục</th>
                  </tr>
                </thead>
                <tbody>
                  {activeReminderList.map((item) => (
                    <tr
                      key={`${item.kind}-${item._id}`}
                      className="border-b last:border-b-0"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <td className="py-2.5 pr-3 font-medium">
                        {item.customer?.fullName ?? '—'}
                        <div
                          className="text-[11px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {item.milestoneLabel}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">
                        {item.customer?.phone ?? '—'}
                      </td>
                      <td className="py-2.5 pr-3">
                        {[item.vehicle?.brand, item.vehicle?.model]
                          .filter(Boolean)
                          .join(' ') || '—'}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums font-medium">
                        {item.vehicle?.licensePlate || '—'}
                      </td>
                      <td className="py-2.5 pr-3">
                        {item.insuranceType
                          ? INSURANCE_TYPE_LABEL[item.insuranceType]
                          : 'Tư vấn mới'}
                      </td>
                      <td className="py-2.5 pr-3">{item.insurerName || '—'}</td>
                      <td className="py-2.5 pr-3 tabular-nums">
                        {formatDate(item.endDate)}
                      </td>
                      <td
                        className="py-2.5 pr-3 tabular-nums font-medium"
                        style={{
                          color:
                            item.daysRemaining < 0
                              ? 'var(--status-danger)'
                              : item.daysRemaining <= 7
                                ? 'var(--status-warning)'
                                : 'var(--text-primary)',
                        }}
                      >
                        {item.kind === 'customer_care'
                          ? 'Hôm nay'
                          : item.daysRemaining < 0
                            ? `Quá hạn ${Math.abs(item.daysRemaining)} ngày`
                            : `${item.daysRemaining} ngày`}
                      </td>
                      <td className="py-2.5">
                        <select
                          value={item.careStatus}
                          onChange={(e) =>
                            handleCareStatusChange(
                              item,
                              e.target.value as RenewalCareStatus,
                            )
                          }
                          className="text-xs px-2 py-1.5 rounded-[var(--radius-sm)] border outline-none"
                          style={{
                            backgroundColor: 'var(--bg-canvas)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          {(
                            Object.keys(
                              RENEWAL_CARE_LABEL,
                            ) as RenewalCareStatus[]
                          ).map((st) => (
                            <option key={st} value={st}>
                              {RENEWAL_CARE_LABEL[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 5. Tình trạng khách hàng (toàn hệ thống, không theo bộ lọc tháng/năm) */}
        <section
          className="rounded-[var(--radius-md)] border p-5"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="mb-4">
            <h3 className="text-sm font-semibold">Tình trạng khách hàng</h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Thống kê toàn bộ khách hàng trong hệ thống (bấm vào từng trạng thái để xem danh sách)
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {STATUS_BAR_ORDER.map((row) => {
              const count = stats?.byCustomerStatus?.[row.status] ?? 0;
              const pct = Math.round((count / totalCustomersAllTime) * 100);
              return (
                <button
                  key={row.status}
                  type="button"
                  onClick={() => openStatusDetail(row.status, row.label)}
                  className="text-left group"
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium group-hover:underline">
                      {row.label}
                    </span>
                    <span className="tabular-nums font-semibold">
                      {count} khách ({pct}%)
                    </span>
                  </div>
                  <div
                    className="h-3 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-surface)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${count > 0 ? Math.max(3, pct) : 0}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 6. Biểu đồ doanh số theo hãng bảo hiểm & Nguồn khách hàng */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div
            className="rounded-[var(--radius-md)] border p-5"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <h3 className="text-sm font-semibold mb-4">
              Doanh số theo hãng bảo hiểm
            </h3>
            <InsurerBarChart data={stats?.byInsurer ?? []} />
          </div>

          <div
            className="rounded-[var(--radius-md)] border p-5"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <h3 className="text-sm font-semibold mb-4">Nguồn khách hàng</h3>
            <CustomerSourceDonutChart data={stats?.bySource ?? []} />
          </div>
        </section>
      </div>

      {/* Detail Drill-down Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div
            className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-[var(--radius-lg)] border p-6"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold">{detailModal.title}</h3>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="p-1 rounded hover:opacity-80"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingDetail ? (
              <p className="text-sm py-8 text-center">Đang tải dữ liệu...</p>
            ) : detailModal.items.length === 0 ? (
              <p
                className="text-sm py-8 text-center"
                style={{ color: 'var(--text-muted)' }}
              >
                Không có dữ liệu phù hợp.
              </p>
            ) : detailModal.mode === 'policies' ? (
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
                      <th className="py-2 pr-3">Khách hàng</th>
                      <th className="py-2 pr-3">Biển số</th>
                      <th className="py-2 pr-3">Hãng BH</th>
                      <th className="py-2 pr-3">Ngày chốt</th>
                      <th className="py-2 pr-3 text-right">Doanh số</th>
                      <th className="py-2 text-right">Hoa hồng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailModal.items.map((row) => {
                      const cust = row.customer as CustomerItem | null;
                      const veh = row.vehicle as { licensePlate?: string } | null;
                      return (
                        <tr
                          key={String(row._id)}
                          className="border-b last:border-b-0"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          <td className="py-2.5 pr-3">
                            <div className="font-medium">
                              {cust?.fullName ?? '—'}
                            </div>
                            <div
                              className="text-xs"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {cust?.phone}
                            </div>
                          </td>
                          <td className="py-2.5 pr-3 tabular-nums">
                            {veh?.licensePlate || '—'}
                          </td>
                          <td className="py-2.5 pr-3">
                            {String(row.insurerName || '—')}
                          </td>
                          <td className="py-2.5 pr-3 tabular-nums">
                            {formatDate(String(row.closedDate || ''))}
                          </td>
                          <td className="py-2.5 pr-3 text-right tabular-nums">
                            {formatVND(Number(row.premiumAmount || 0))}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-green-600 font-medium">
                            {formatVND(Number(row.commissionAmount || 0))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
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
                      <th className="py-2 pr-3">Họ và tên</th>
                      <th className="py-2 pr-3">Số điện thoại</th>
                      <th className="py-2 pr-3">Biển số</th>
                      <th className="py-2 pr-3">Trạng thái</th>
                      <th className="py-2">Ngày tiếp nhận</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailModal.items.map((row) => {
                      const c = row as unknown as CustomerItem;
                      return (
                        <tr
                          key={c._id}
                          className="border-b last:border-b-0"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          <td className="py-2.5 pr-3 font-medium">
                            {c.fullName}
                          </td>
                          <td className="py-2.5 pr-3 tabular-nums">{c.phone}</td>
                          <td className="py-2.5 pr-3 tabular-nums">
                            {c.vehicles?.map((v) => v.licensePlate).filter(Boolean).join(', ') || '—'}
                          </td>
                          <td className="py-2.5 pr-3">
                            <StatusBadge status={c.status} />
                          </td>
                          <td className="py-2.5 tabular-nums">
                            {formatDate(c.receivedDate || c.createdAt)}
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
      )}

      {/* Callback Date Modal */}
      {callbackTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <form
            onSubmit={submitCallbackDate}
            className="w-full max-w-sm rounded-[var(--radius-md)] border p-5 flex flex-col gap-4"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <h3 className="text-sm font-semibold">
              Chọn ngày hẹn liên hệ lại
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Khách hàng: {callbackTarget.customer?.fullName}
            </p>
            <input
              type="date"
              required
              value={callbackDateInput}
              onChange={(e) => setCallbackDateInput(e.target.value)}
              className="px-3 py-2 text-sm rounded-[var(--radius-sm)] border"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-subtle)',
              }}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCallbackTarget(null)}
                className="px-3 py-1.5 text-sm rounded-[var(--radius-sm)] border"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 text-sm text-white rounded-[var(--radius-sm)]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Lưu lịch hẹn
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Renew Policy Modal */}
      {renewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <form
            onSubmit={submitRenewPolicy}
            className="w-full max-w-md rounded-[var(--radius-md)] border p-5 flex flex-col gap-3"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <h3 className="text-sm font-semibold">
              Liên kết hợp đồng tái tục mới
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Khách hàng: {renewTarget.customer?.fullName} ·{' '}
              {renewTarget.vehicle?.licensePlate || 'Chưa có biển số'}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs mb-1">Loại bảo hiểm</label>
                <select
                  value={renewForm.insuranceType}
                  onChange={(e) =>
                    setRenewForm({
                      ...renewForm,
                      insuranceType: e.target.value as InsuranceType,
                    })
                  }
                  className="w-full px-2.5 py-2 text-sm rounded-[var(--radius-sm)] border"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <option value="TNDS">TNDS bắt buộc</option>
                  <option value="VAT_CHAT">Bảo hiểm thân vỏ</option>
                  <option value="COMBO">Cả hai</option>
                </select>
              </div>
              <div>
                <label className="block text-xs mb-1">Hãng bảo hiểm *</label>
                <input
                  required
                  value={renewForm.insurerName}
                  onChange={(e) =>
                    setRenewForm({ ...renewForm, insurerName: e.target.value })
                  }
                  className="w-full px-2.5 py-2 text-sm rounded-[var(--radius-sm)] border"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Ngày hiệu lực *</label>
                <input
                  type="date"
                  required
                  value={renewForm.startDate}
                  onChange={(e) =>
                    setRenewForm({ ...renewForm, startDate: e.target.value })
                  }
                  className="w-full px-2.5 py-2 text-sm rounded-[var(--radius-sm)] border"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Ngày hết hạn *</label>
                <input
                  type="date"
                  required
                  value={renewForm.endDate}
                  onChange={(e) =>
                    setRenewForm({ ...renewForm, endDate: e.target.value })
                  }
                  className="w-full px-2.5 py-2 text-sm rounded-[var(--radius-sm)] border"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Phí bảo hiểm (VNĐ) *</label>
                <input
                  type="number"
                  required
                  value={renewForm.premiumAmount}
                  onChange={(e) =>
                    setRenewForm({
                      ...renewForm,
                      premiumAmount: e.target.value,
                    })
                  }
                  className="w-full px-2.5 py-2 text-sm rounded-[var(--radius-sm)] border"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Hoa hồng (VNĐ)</label>
                <input
                  type="number"
                  value={renewForm.commissionAmount}
                  onChange={(e) =>
                    setRenewForm({
                      ...renewForm,
                      commissionAmount: e.target.value,
                    })
                  }
                  className="w-full px-2.5 py-2 text-sm rounded-[var(--radius-sm)] border"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-2">
              <button
                type="button"
                onClick={() => setRenewTarget(null)}
                className="px-3 py-1.5 text-sm rounded-[var(--radius-sm)] border"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 text-sm text-white rounded-[var(--radius-sm)]"
                style={{ backgroundColor: 'var(--status-success)' }}
              >
                Xác nhận tái tục
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
