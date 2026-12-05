'use client';

import React, { useEffect, useState } from 'react';
import { X, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import {
  apiFetch,
  CUSTOMER_SOURCE_LABEL,
  CUSTOMER_STATUS_LABEL,
  CustomerItem,
  CustomerSource,
  CustomerStatus,
  formatDate,
  formatVND,
  INSURANCE_TYPE_LABEL,
  InsurancePolicy,
  InsuranceType,
  PAYMENT_STATUS_LABEL,
  PaymentStatus,
  PLATE_TYPE_LABEL,
  PlateType,
  VEHICLE_USAGE_LABEL,
  Vehicle,
  VehicleUsage,
} from '@/lib/api';
import { StatusBadge } from './StatusBadge';
import { useToast } from './Toast';

function formatThousands(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function parseThousands(formatted: string): number {
  const digits = formatted.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

function toInputDate(d?: string): string {
  if (!d) return '';
  return new Date(d).toISOString().slice(0, 10);
}

export function CustomerDetailDrawer({
  customer,
  onClose,
  onUpdated,
}: {
  customer: CustomerItem | null;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const { showToast } = useToast();
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Phần 1: Khách hàng
  const [custForm, setCustForm] = useState({
    fullName: '',
    phone: '',
    status: 'NEW_INQUIRY' as CustomerStatus,
    source: 'OTHER' as CustomerSource,
    receivedDate: '',
    notes: '',
  });

  // Phần 2: Xe (chỉnh sửa từng xe hoặc thêm xe mới)
  const [vehicleForms, setVehicleForms] = useState<
    Array<{
      _id: string;
      licensePlate: string;
      plateType: PlateType;
      brand: string;
      model: string;
      manufactureYear: string;
      usageType: VehicleUsage;
    }>
  >([]);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    licensePlate: '',
    plateType: 'WHITE' as PlateType,
    brand: '',
    model: '',
    manufactureYear: '',
    usageType: 'NON_COMMERCIAL' as VehicleUsage,
  });

  // Phần 3: Hợp đồng (chỉnh sửa, thêm mới, tái tục)
  const [policyForms, setPolicyForms] = useState<
    Array<{
      _id: string;
      insuranceType: InsuranceType;
      insurerName: string;
      closedDate: string;
      startDate: string;
      endDate: string;
      premiumInput: string;
      commissionRate: string;
      commissionInput: string;
      paymentStatus: PaymentStatus;
      isRenewed: boolean;
    }>
  >([]);
  const [showAddPolicy, setShowAddPolicy] = useState(false);
  const [renewingPolicyId, setRenewingPolicyId] = useState<string | null>(null);
  const todayStr = new Date().toISOString().slice(0, 10);
  const nextYearStr = (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
  })();

  const [newPolicy, setNewPolicy] = useState({
    vehicleId: '',
    insuranceType: 'TNDS' as InsuranceType,
    insurerName: '',
    closedDate: todayStr,
    startDate: todayStr,
    endDate: nextYearStr,
    premiumInput: '',
    commissionRate: '',
    commissionInput: '',
    paymentStatus: 'UNPAID' as PaymentStatus,
  });

  useEffect(() => {
    if (!customer) return;
    setEditMode(false);
    setShowAddVehicle(false);
    setShowAddPolicy(false);
    setRenewingPolicyId(null);
    setConfirmDeleteOpen(false);

    setCustForm({
      fullName: customer.fullName,
      phone: customer.phone,
      status: customer.status,
      source: customer.source ?? 'OTHER',
      receivedDate: toInputDate(customer.receivedDate || customer.createdAt),
      notes: customer.notes ?? '',
    });

    setVehicleForms(
      (customer.vehicles ?? []).map((v: Vehicle) => ({
        _id: v._id,
        licensePlate: v.licensePlate ?? '',
        plateType: v.plateType ?? 'WHITE',
        brand: v.brand ?? '',
        model: v.model ?? '',
        manufactureYear: v.manufactureYear ? String(v.manufactureYear) : '',
        usageType: v.usageType ?? 'NON_COMMERCIAL',
      })),
    );

    setPolicyForms(
      (customer.policies ?? []).map((p: InsurancePolicy) => ({
        _id: p._id,
        insuranceType: p.insuranceType,
        insurerName: p.insurerName,
        closedDate: toInputDate(p.closedDate || p.startDate),
        startDate: toInputDate(p.startDate),
        endDate: toInputDate(p.endDate),
        premiumInput: formatThousands(String(p.premiumAmount ?? 0)),
        commissionRate: p.commissionRate ? String(p.commissionRate) : '',
        commissionInput: formatThousands(String(p.commissionAmount ?? 0)),
        paymentStatus: p.paymentStatus ?? 'UNPAID',
        isRenewed: p.isRenewed,
      })),
    );

    setNewPolicy((prev) => ({
      ...prev,
      vehicleId: customer.vehicles?.[0]?._id ?? '',
    }));
  }, [customer]);

  if (!customer) return null;

  const inputClass =
    'w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border outline-none';
  const inputStyle = {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  const handleSaveChanges = async () => {
    setSaving(true);
    try {
      await apiFetch(`/customers/${customer._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: custForm.fullName,
          phone: custForm.phone,
          status: custForm.status,
          source: custForm.source,
          receivedDate: custForm.receivedDate || undefined,
          notes: custForm.notes || undefined,
        }),
      });

      await Promise.all(
        vehicleForms.map((vf) =>
          apiFetch(`/customers/vehicles/${vf._id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              licensePlate: vf.licensePlate || undefined,
              plateType: vf.plateType,
              brand: vf.brand || undefined,
              model: vf.model || undefined,
              manufactureYear: vf.manufactureYear
                ? Number(vf.manufactureYear)
                : undefined,
              usageType: vf.usageType,
            }),
          }),
        ),
      );

      await Promise.all(
        policyForms.map((pf) =>
          apiFetch(`/policies/${pf._id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              insuranceType: pf.insuranceType,
              insurerName: pf.insurerName,
              closedDate: pf.closedDate || undefined,
              startDate: pf.startDate,
              endDate: pf.endDate,
              premiumAmount: parseThousands(pf.premiumInput),
              commissionRate: pf.commissionRate
                ? Number(pf.commissionRate)
                : 0,
              commissionAmount: parseThousands(pf.commissionInput),
              paymentStatus: pf.paymentStatus,
            }),
          }),
        ),
      );

      showToast('Đã lưu thay đổi hồ sơ khách hàng');
      setEditMode(false);
      onUpdated();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Lưu thay đổi thất bại',
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/customers/${customer._id}/vehicles`, {
        method: 'POST',
        body: JSON.stringify({
          licensePlate: newVehicle.licensePlate || undefined,
          plateType: newVehicle.plateType,
          brand: newVehicle.brand || undefined,
          model: newVehicle.model || undefined,
          manufactureYear: newVehicle.manufactureYear
            ? Number(newVehicle.manufactureYear)
            : undefined,
          usageType: newVehicle.usageType,
        }),
      });
      showToast('Đã thêm phương tiện mới');
      setShowAddVehicle(false);
      setNewVehicle({
        licensePlate: '',
        plateType: 'WHITE',
        brand: '',
        model: '',
        manufactureYear: '',
        usageType: 'NON_COMMERCIAL',
      });
      onUpdated();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể thêm phương tiện',
        'error',
      );
    }
  };

  const handleAddOrRenewPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const policyPayload = {
        vehicleId: newPolicy.vehicleId || undefined,
        insuranceType: newPolicy.insuranceType,
        insurerName: newPolicy.insurerName,
        closedDate: newPolicy.closedDate || undefined,
        startDate: newPolicy.startDate,
        endDate: newPolicy.endDate,
        premiumAmount: parseThousands(newPolicy.premiumInput),
        commissionRate: newPolicy.commissionRate
          ? Number(newPolicy.commissionRate)
          : 0,
        commissionAmount: parseThousands(newPolicy.commissionInput),
        paymentStatus: newPolicy.paymentStatus,
      };

      if (renewingPolicyId) {
        await apiFetch(`/policies/${renewingPolicyId}/care`, {
          method: 'PATCH',
          body: JSON.stringify({
            careStatus: 'RENEWED',
            newPolicy: policyPayload,
          }),
        });
        showToast('Đã tái tục hợp đồng và lưu lịch sử hợp đồng cũ');
      } else {
        await apiFetch(`/customers/${customer._id}/policies`, {
          method: 'POST',
          body: JSON.stringify(policyPayload),
        });
        showToast('Đã thêm hợp đồng bảo hiểm mới');
      }

      setShowAddPolicy(false);
      setRenewingPolicyId(null);
      onUpdated();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể lưu hợp đồng',
        'error',
      );
    }
  };

  const handleDeleteCustomer = async () => {
    try {
      await apiFetch(`/customers/${customer._id}`, { method: 'DELETE' });
      showToast('Đã xóa khách hàng');
      setConfirmDeleteOpen(false);
      onClose();
      onUpdated();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa thất bại', 'error');
    }
  };

  const openRenewForm = (p: InsurancePolicy) => {
    setRenewingPolicyId(p._id);
    setShowAddPolicy(true);
    setNewPolicy({
      vehicleId: p.vehicleId ?? customer.vehicles?.[0]?._id ?? '',
      insuranceType: p.insuranceType,
      insurerName: p.insurerName,
      closedDate: todayStr,
      startDate: toInputDate(p.endDate) || todayStr,
      endDate: (() => {
        const d = new Date(p.endDate || todayStr);
        d.setFullYear(d.getFullYear() + 1);
        return d.toISOString().slice(0, 10);
      })(),
      premiumInput: formatThousands(String(p.premiumAmount ?? 0)),
      commissionRate: p.commissionRate ? String(p.commissionRate) : '',
      commissionInput: formatThousands(String(p.commissionAmount ?? 0)),
      paymentStatus: 'UNPAID',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
      <div
        className="w-full max-w-2xl h-full overflow-y-auto border-l p-6 flex flex-col gap-6"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{customer.fullName}</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {customer.phone}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!editMode && (
              <button
                type="button"
                onClick={() => setEditMode(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <Pencil className="w-3.5 h-3.5" />
                Chỉnh sửa
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-[var(--radius-sm)] hover:opacity-80"
              title="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PHẦN 1. THÔNG TIN KHÁCH HÀNG */}
        <section className="flex flex-col gap-3">
          <h3
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-secondary)' }}
          >
            Phần 1. Thông tin khách hàng
          </h3>

          {editMode ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs mb-1">Họ và tên *</label>
                <input
                  required
                  value={custForm.fullName}
                  onChange={(e) =>
                    setCustForm({ ...custForm, fullName: e.target.value })
                  }
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Số điện thoại / Zalo *</label>
                <input
                  required
                  value={custForm.phone}
                  onChange={(e) =>
                    setCustForm({ ...custForm, phone: e.target.value })
                  }
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Trạng thái khách hàng</label>
                <select
                  value={custForm.status}
                  onChange={(e) =>
                    setCustForm({
                      ...custForm,
                      status: e.target.value as CustomerStatus,
                    })
                  }
                  className={inputClass}
                  style={inputStyle}
                >
                  <option value="NEW_INQUIRY">Mới hỏi giá</option>
                  <option value="CONSULTING">Đang tư vấn</option>
                  <option value="QUOTED">Đã gửi báo giá</option>
                  <option value="CLOSED">Đã chốt</option>
                  <option value="FAILED">Không thành công</option>
                </select>
              </div>
              <div>
                <label className="block text-xs mb-1">Nguồn khách hàng</label>
                <select
                  value={custForm.source}
                  onChange={(e) =>
                    setCustForm({
                      ...custForm,
                      source: e.target.value as CustomerSource,
                    })
                  }
                  className={inputClass}
                  style={inputStyle}
                >
                  {(Object.keys(CUSTOMER_SOURCE_LABEL) as CustomerSource[]).map(
                    (s) => (
                      <option key={s} value={s}>
                        {CUSTOMER_SOURCE_LABEL[s]}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs mb-1">Ngày tiếp nhận khách hàng</label>
                <input
                  type="date"
                  value={custForm.receivedDate}
                  onChange={(e) =>
                    setCustForm({ ...custForm, receivedDate: e.target.value })
                  }
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Ghi chú</label>
                <input
                  value={custForm.notes}
                  onChange={(e) =>
                    setCustForm({ ...custForm, notes: e.target.value })
                  }
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
            </div>
          ) : (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-[var(--radius-md)] border text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Họ và tên
                </div>
                <div className="font-medium">{customer.fullName}</div>
              </div>
              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Số điện thoại / Zalo
                </div>
                <div className="font-medium tabular-nums">{customer.phone}</div>
              </div>
              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Trạng thái khách hàng
                </div>
                <div className="mt-0.5">
                  <StatusBadge status={customer.status} />
                </div>
              </div>
              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Nguồn khách hàng
                </div>
                <div>
                  {customer.source
                    ? CUSTOMER_SOURCE_LABEL[customer.source]
                    : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Ngày tiếp nhận khách hàng
                </div>
                <div className="tabular-nums">
                  {formatDate(customer.receivedDate || customer.createdAt)}
                </div>
              </div>
              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Ghi chú
                </div>
                <div>{customer.notes || '—'}</div>
              </div>
            </div>
          )}
        </section>

        {/* PHẦN 2. THÔNG TIN XE Ô TÔ */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Phần 2. Thông tin xe ô tô ({customer.vehicles?.length ?? 0})
            </h3>
            <button
              type="button"
              onClick={() => setShowAddVehicle((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium"
              style={{ color: 'var(--accent-primary)' }}
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm phương tiện
            </button>
          </div>

          {showAddVehicle && (
            <form
              onSubmit={handleAddVehicle}
              className="p-4 rounded-[var(--radius-md)] border grid grid-cols-1 sm:grid-cols-2 gap-3"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div>
                <label className="block text-xs mb-1">Biển số xe</label>
                <input
                  value={newVehicle.licensePlate}
                  onChange={(e) =>
                    setNewVehicle({ ...newVehicle, licensePlate: e.target.value })
                  }
                  placeholder="30A-123.45"
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Loại biển số</label>
                <select
                  value={newVehicle.plateType}
                  onChange={(e) =>
                    setNewVehicle({
                      ...newVehicle,
                      plateType: e.target.value as PlateType,
                    })
                  }
                  className={inputClass}
                  style={inputStyle}
                >
                  {(Object.keys(PLATE_TYPE_LABEL) as PlateType[]).map((pt) => (
                    <option key={pt} value={pt}>
                      {PLATE_TYPE_LABEL[pt]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs mb-1">Hãng xe</label>
                <input
                  value={newVehicle.brand}
                  onChange={(e) =>
                    setNewVehicle({ ...newVehicle, brand: e.target.value })
                  }
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Dòng xe</label>
                <input
                  value={newVehicle.model}
                  onChange={(e) =>
                    setNewVehicle({ ...newVehicle, model: e.target.value })
                  }
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Năm sản xuất</label>
                <input
                  type="number"
                  value={newVehicle.manufactureYear}
                  onChange={(e) =>
                    setNewVehicle({
                      ...newVehicle,
                      manufactureYear: e.target.value,
                    })
                  }
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Mục đích sử dụng</label>
                <select
                  value={newVehicle.usageType}
                  onChange={(e) =>
                    setNewVehicle({
                      ...newVehicle,
                      usageType: e.target.value as VehicleUsage,
                    })
                  }
                  className={inputClass}
                  style={inputStyle}
                >
                  {(Object.keys(VEHICLE_USAGE_LABEL) as VehicleUsage[]).map(
                    (u) => (
                      <option key={u} value={u}>
                        {VEHICLE_USAGE_LABEL[u]}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddVehicle(false)}
                  className="px-3 py-1.5 text-xs rounded border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs text-white rounded"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Lưu xe
                </button>
              </div>
            </form>
          )}

          {vehicleForms.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Khách hàng chưa có thông tin xe.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {vehicleForms.map((vf, idx) => (
                <div
                  key={vf._id}
                  className="p-4 rounded-[var(--radius-md)] border grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {editMode ? (
                    <>
                      <div>
                        <label className="block text-xs mb-1">Biển số xe</label>
                        <input
                          value={vf.licensePlate}
                          onChange={(e) =>
                            setVehicleForms((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, licensePlate: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          className={inputClass}
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label className="block text-xs mb-1">Loại biển số</label>
                        <select
                          value={vf.plateType}
                          onChange={(e) =>
                            setVehicleForms((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      plateType: e.target.value as PlateType,
                                    }
                                  : item,
                              ),
                            )
                          }
                          className={inputClass}
                          style={inputStyle}
                        >
                          {(Object.keys(PLATE_TYPE_LABEL) as PlateType[]).map(
                            (pt) => (
                              <option key={pt} value={pt}>
                                {PLATE_TYPE_LABEL[pt]}
                              </option>
                            ),
                          )}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs mb-1">Hãng xe</label>
                        <input
                          value={vf.brand}
                          onChange={(e) =>
                            setVehicleForms((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, brand: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          className={inputClass}
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label className="block text-xs mb-1">Dòng xe</label>
                        <input
                          value={vf.model}
                          onChange={(e) =>
                            setVehicleForms((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, model: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          className={inputClass}
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label className="block text-xs mb-1">Năm sản xuất</label>
                        <input
                          type="number"
                          value={vf.manufactureYear}
                          onChange={(e) =>
                            setVehicleForms((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, manufactureYear: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          className={inputClass}
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label className="block text-xs mb-1">
                          Mục đích sử dụng
                        </label>
                        <select
                          value={vf.usageType}
                          onChange={(e) =>
                            setVehicleForms((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      usageType: e.target.value as VehicleUsage,
                                    }
                                  : item,
                              ),
                            )
                          }
                          className={inputClass}
                          style={inputStyle}
                        >
                          {(
                            Object.keys(VEHICLE_USAGE_LABEL) as VehicleUsage[]
                          ).map((u) => (
                            <option key={u} value={u}>
                              {VEHICLE_USAGE_LABEL[u]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          Biển số xe
                        </div>
                        <div className="font-semibold tabular-nums">
                          {vf.licensePlate || '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          Loại biển số
                        </div>
                        <div>{PLATE_TYPE_LABEL[vf.plateType]}</div>
                      </div>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          Hãng xe &amp; Dòng xe
                        </div>
                        <div>
                          {[vf.brand, vf.model].filter(Boolean).join(' ') || '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          Năm sản xuất · Mục đích
                        </div>
                        <div>
                          {vf.manufactureYear || '—'} ·{' '}
                          {VEHICLE_USAGE_LABEL[vf.usageType]}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* PHẦN 3. HỢP ĐỒNG BẢO HIỂM */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Phần 3. Hợp đồng bảo hiểm ({customer.policies?.length ?? 0})
            </h3>
            <button
              type="button"
              onClick={() => {
                setRenewingPolicyId(null);
                setShowAddPolicy((v) => !v);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium"
              style={{ color: 'var(--accent-primary)' }}
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm hợp đồng
            </button>
          </div>

          {showAddPolicy && (
            <form
              onSubmit={handleAddOrRenewPolicy}
              className="p-4 rounded-[var(--radius-md)] border grid grid-cols-1 sm:grid-cols-2 gap-3"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="sm:col-span-2 text-xs font-semibold">
                {renewingPolicyId
                  ? 'Tái tục hợp đồng bảo hiểm (tạo hợp đồng mới & giữ lịch sử cũ)'
                  : 'Thêm hợp đồng bảo hiểm mới'}
              </div>
              <div>
                <label className="block text-xs mb-1">Loại bảo hiểm *</label>
                <select
                  value={newPolicy.insuranceType}
                  onChange={(e) =>
                    setNewPolicy({
                      ...newPolicy,
                      insuranceType: e.target.value as InsuranceType,
                    })
                  }
                  className={inputClass}
                  style={inputStyle}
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
                  value={newPolicy.insurerName}
                  onChange={(e) =>
                    setNewPolicy({ ...newPolicy, insurerName: e.target.value })
                  }
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Ngày chốt hợp đồng</label>
                <input
                  type="date"
                  value={newPolicy.closedDate}
                  onChange={(e) =>
                    setNewPolicy({ ...newPolicy, closedDate: e.target.value })
                  }
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Ngày hiệu lực *</label>
                <input
                  type="date"
                  required
                  value={newPolicy.startDate}
                  onChange={(e) =>
                    setNewPolicy({ ...newPolicy, startDate: e.target.value })
                  }
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Ngày hết hạn *</label>
                <input
                  type="date"
                  required
                  value={newPolicy.endDate}
                  onChange={(e) =>
                    setNewPolicy({ ...newPolicy, endDate: e.target.value })
                  }
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Phí bảo hiểm (VNĐ) *</label>
                <input
                  required
                  value={newPolicy.premiumInput}
                  onChange={(e) =>
                    setNewPolicy({
                      ...newPolicy,
                      premiumInput: formatThousands(e.target.value),
                    })
                  }
                  className={`${inputClass} tabular-nums`}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Tỷ lệ hoa hồng (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={newPolicy.commissionRate}
                  onChange={(e) => {
                    const rate = Number(e.target.value);
                    const prem = parseThousands(newPolicy.premiumInput);
                    const calc =
                      prem > 0 && rate >= 0 ? Math.round((prem * rate) / 100) : 0;
                    setNewPolicy({
                      ...newPolicy,
                      commissionRate: e.target.value,
                      commissionInput: calc
                        ? formatThousands(String(calc))
                        : newPolicy.commissionInput,
                    });
                  }}
                  className={`${inputClass} tabular-nums`}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Hoa hồng (VNĐ)</label>
                <input
                  value={newPolicy.commissionInput}
                  onChange={(e) =>
                    setNewPolicy({
                      ...newPolicy,
                      commissionInput: formatThousands(e.target.value),
                    })
                  }
                  className={`${inputClass} tabular-nums`}
                  style={inputStyle}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs mb-1">Trạng thái thanh toán</label>
                <select
                  value={newPolicy.paymentStatus}
                  onChange={(e) =>
                    setNewPolicy({
                      ...newPolicy,
                      paymentStatus: e.target.value as PaymentStatus,
                    })
                  }
                  className={inputClass}
                  style={inputStyle}
                >
                  {(Object.keys(PAYMENT_STATUS_LABEL) as PaymentStatus[]).map(
                    (ps) => (
                      <option key={ps} value={ps}>
                        {PAYMENT_STATUS_LABEL[ps]}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddPolicy(false);
                    setRenewingPolicyId(null);
                  }}
                  className="px-3 py-1.5 text-xs rounded border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs text-white rounded"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  {renewingPolicyId ? 'Xác nhận tái tục' : 'Lưu hợp đồng'}
                </button>
              </div>
            </form>
          )}

          {policyForms.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Khách hàng chưa có hợp đồng bảo hiểm.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {policyForms.map((pf, idx) => {
                const rawPolicy = customer.policies[idx];
                return (
                  <div
                    key={pf._id}
                    className="p-4 rounded-[var(--radius-md)] border flex flex-col gap-3 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        {INSURANCE_TYPE_LABEL[pf.insuranceType]} ·{' '}
                        {pf.insurerName}
                      </span>
                      <div className="flex items-center gap-2">
                        {pf.isRenewed && (
                          <span
                            className="text-[11px] px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: 'rgba(148, 163, 184, 0.16)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            Đã tái tục
                          </span>
                        )}
                        {!pf.isRenewed && rawPolicy && (
                          <button
                            type="button"
                            onClick={() => openRenewForm(rawPolicy)}
                            className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded border"
                            style={{
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--accent-primary)',
                            }}
                          >
                            <RefreshCw className="w-3 h-3" />
                            Tái tục
                          </button>
                        )}
                      </div>
                    </div>

                    {editMode ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs mb-1">Loại bảo hiểm</label>
                          <select
                            value={pf.insuranceType}
                            onChange={(e) =>
                              setPolicyForms((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        insuranceType: e.target
                                          .value as InsuranceType,
                                      }
                                    : item,
                                ),
                              )
                            }
                            className={inputClass}
                            style={inputStyle}
                          >
                            <option value="TNDS">TNDS bắt buộc</option>
                            <option value="VAT_CHAT">Bảo hiểm thân vỏ</option>
                            <option value="COMBO">Cả hai</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs mb-1">Hãng bảo hiểm</label>
                          <input
                            value={pf.insurerName}
                            onChange={(e) =>
                              setPolicyForms((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, insurerName: e.target.value }
                                    : item,
                                ),
                              )
                            }
                            className={inputClass}
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label className="block text-xs mb-1">Ngày chốt HĐ</label>
                          <input
                            type="date"
                            value={pf.closedDate}
                            onChange={(e) =>
                              setPolicyForms((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, closedDate: e.target.value }
                                    : item,
                                ),
                              )
                            }
                            className={inputClass}
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label className="block text-xs mb-1">Ngày hiệu lực</label>
                          <input
                            type="date"
                            value={pf.startDate}
                            onChange={(e) =>
                              setPolicyForms((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, startDate: e.target.value }
                                    : item,
                                ),
                              )
                            }
                            className={inputClass}
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label className="block text-xs mb-1">Ngày hết hạn</label>
                          <input
                            type="date"
                            value={pf.endDate}
                            onChange={(e) =>
                              setPolicyForms((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, endDate: e.target.value }
                                    : item,
                                ),
                              )
                            }
                            className={inputClass}
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label className="block text-xs mb-1">
                            Phí bảo hiểm (VNĐ)
                          </label>
                          <input
                            value={pf.premiumInput}
                            onChange={(e) =>
                              setPolicyForms((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        premiumInput: formatThousands(
                                          e.target.value,
                                        ),
                                      }
                                    : item,
                                ),
                              )
                            }
                            className={`${inputClass} tabular-nums`}
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label className="block text-xs mb-1">
                            Tỷ lệ hoa hồng (%)
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            value={pf.commissionRate}
                            onChange={(e) =>
                              setPolicyForms((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        commissionRate: e.target.value,
                                      }
                                    : item,
                                ),
                              )
                            }
                            className={`${inputClass} tabular-nums`}
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label className="block text-xs mb-1">Hoa hồng (VNĐ)</label>
                          <input
                            value={pf.commissionInput}
                            onChange={(e) =>
                              setPolicyForms((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        commissionInput: formatThousands(
                                          e.target.value,
                                        ),
                                      }
                                    : item,
                                ),
                              )
                            }
                            className={`${inputClass} tabular-nums`}
                            style={inputStyle}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs mb-1">
                            Trạng thái thanh toán
                          </label>
                          <select
                            value={pf.paymentStatus}
                            onChange={(e) =>
                              setPolicyForms((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        paymentStatus: e.target
                                          .value as PaymentStatus,
                                      }
                                    : item,
                                ),
                              )
                            }
                            className={inputClass}
                            style={inputStyle}
                          >
                            {(
                              Object.keys(
                                PAYMENT_STATUS_LABEL,
                              ) as PaymentStatus[]
                            ).map((ps) => (
                              <option key={ps} value={ps}>
                                {PAYMENT_STATUS_LABEL[ps]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>
                            Ngày chốt:{' '}
                          </span>
                          <span className="tabular-nums">
                            {formatDate(pf.closedDate)}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>
                            Hiệu lực:{' '}
                          </span>
                          <span className="tabular-nums">
                            {formatDate(pf.startDate)}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>
                            Hết hạn:{' '}
                          </span>
                          <span className="tabular-nums font-medium">
                            {formatDate(pf.endDate)}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>
                            Phí BH:{' '}
                          </span>
                          <span className="tabular-nums font-semibold">
                            {formatVND(parseThousands(pf.premiumInput))}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>
                            Hoa hồng:{' '}
                          </span>
                          <span className="tabular-nums">
                            {formatVND(parseThousands(pf.commissionInput))} (
                            {pf.commissionRate || 0}%)
                          </span>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>
                            Thanh toán:{' '}
                          </span>
                          <span>{PAYMENT_STATUS_LABEL[pf.paymentStatus]}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Footer Actions */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--status-danger)',
            }}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Xóa khách hàng
          </button>

          <div className="flex items-center gap-2">
            {editMode && (
              <>
                <button
                  type="button"
                  onClick={() => setEditMode(false)}
                  className="px-4 py-2 text-sm rounded-[var(--radius-sm)] border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Hủy chỉnh sửa
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveChanges}
                  className="px-4 py-2 text-sm font-medium text-white rounded-[var(--radius-sm)] disabled:opacity-60"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-[var(--radius-sm)] border"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              Đóng
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Delete Dialog */}
      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50">
          <div
            className="w-full max-w-sm rounded-[var(--radius-md)] border p-5 flex flex-col gap-4"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <h4 className="text-sm font-semibold">Xác nhận xóa khách hàng</h4>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Bạn có chắc chắn muốn xóa khách hàng{' '}
              <strong>{customer.fullName}</strong> cùng toàn bộ phương tiện và
              hợp đồng bảo hiểm liên quan?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="px-3 py-1.5 text-xs rounded-[var(--radius-sm)] border"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleDeleteCustomer}
                className="px-3 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)]"
                style={{ backgroundColor: 'var(--status-danger)' }}
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
