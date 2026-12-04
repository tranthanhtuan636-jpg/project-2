'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  apiFetch,
  CustomerStatus,
  InsuranceType,
} from '@/lib/api';
import { useToast } from './Toast';

interface CustomerDrawerProps {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

export function CustomerDrawer({
  open,
  onClose,
  onCreated,
}: CustomerDrawerProps) {
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [zaloName, setZaloName] = useState('');
  const [tiktokHandle, setTiktokHandle] = useState('');
  const [status, setStatus] = useState<CustomerStatus>('NEW_INQUIRY');
  const [notes, setNotes] = useState('');

  const [includeVehicle, setIncludeVehicle] = useState(true);
  const [licensePlate, setLicensePlate] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [manufactureYear, setManufactureYear] = useState('');
  const [chassisNumber, setChassisNumber] = useState('');
  const [engineNumber, setEngineNumber] = useState('');

  const [includePolicy, setIncludePolicy] = useState(true);
  const [insuranceType, setInsuranceType] = useState<InsuranceType>('TNDS');
  const [insurerName, setInsurerName] = useState('PVI');
  const [policyNumber, setPolicyNumber] = useState('');
  const [startDate, setStartDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [premiumAmount, setPremiumAmount] = useState('');
  const [commissionAmount, setCommissionAmount] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        customer: {
          fullName,
          phone,
          zaloName: zaloName || undefined,
          tiktokHandle: tiktokHandle || undefined,
          status,
          notes: notes || undefined,
        },
      };

      if (includeVehicle && licensePlate.trim()) {
        payload.vehicle = {
          licensePlate,
          brand: brand || undefined,
          model: model || undefined,
          manufactureYear: manufactureYear
            ? Number(manufactureYear)
            : undefined,
          chassisNumber: chassisNumber || undefined,
          engineNumber: engineNumber || undefined,
        };
      }

      if (includeVehicle && includePolicy && licensePlate.trim() && premiumAmount) {
        payload.policy = {
          insuranceType,
          insurerName,
          policyNumber: policyNumber || undefined,
          startDate,
          endDate,
          premiumAmount: Number(premiumAmount),
          commissionAmount: commissionAmount ? Number(commissionAmount) : 0,
        };
      }

      await apiFetch('/customers', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      showToast('Đã lưu khách hàng mới thành công');
      setFullName('');
      setPhone('');
      setZaloName('');
      setTiktokHandle('');
      setNotes('');
      setLicensePlate('');
      setBrand('');
      setModel('');
      setManufactureYear('');
      setChassisNumber('');
      setEngineNumber('');
      setPolicyNumber('');
      setPremiumAmount('');
      setCommissionAmount('');
      onCreated?.();
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể tạo khách hàng',
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border outline-none focus:ring-2 focus:ring-blue-500/30';
  const inputStyle = {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
      <div
        className="w-full max-w-xl h-full overflow-y-auto border-l p-6 flex flex-col gap-6"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Thêm Khách hàng & Hợp đồng</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Nhập thông tin từ TikTok / Zalo @_baohiemototoanquoc
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[var(--radius-sm)] hover:opacity-80"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* Section 1: Customer */}
          <section className="flex flex-col gap-3">
            <h3
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              1. Thông tin khách hàng
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs mb-1">Họ và tên *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Số điện thoại / Zalo *</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912345678"
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Tên Zalo</label>
                <input
                  value={zaloName}
                  onChange={(e) => setZaloName(e.target.value)}
                  placeholder="Zalo khách"
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">TikTok Handle / Link</label>
                <input
                  value={tiktokHandle}
                  onChange={(e) => setTiktokHandle(e.target.value)}
                  placeholder="@khach_tiktok"
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Trạng thái</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as CustomerStatus)}
                  className={inputClass}
                  style={inputStyle}
                >
                  <option value="NEW_INQUIRY">Mới hỏi giá</option>
                  <option value="CLOSED">Đã chốt</option>
                  <option value="EXPIRING_SOON">Sắp hết hạn</option>
                  <option value="RENEWED">Đã gia hạn</option>
                </select>
              </div>
              <div>
                <label className="block text-xs mb-1">Ghi chú</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Nhu cầu tư vấn..."
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
            </div>
          </section>

          {/* Section 2: Vehicle */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                2. Thông tin xe ô tô
              </h3>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeVehicle}
                  onChange={(e) => setIncludeVehicle(e.target.checked)}
                />
                Có thông tin xe
              </label>
            </div>
            {includeVehicle && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs mb-1">Biển số xe *</label>
                  <input
                    required={includeVehicle}
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value)}
                    placeholder="30A-123.45"
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Hãng xe</label>
                  <input
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Toyota, VinFast..."
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Dòng xe</label>
                  <input
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Vios, VF8..."
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Năm sản xuất</label>
                  <input
                    type="number"
                    value={manufactureYear}
                    onChange={(e) => setManufactureYear(e.target.value)}
                    placeholder="2022"
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Số khung (VIN)</label>
                  <input
                    value={chassisNumber}
                    onChange={(e) => setChassisNumber(e.target.value)}
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Số máy</label>
                  <input
                    value={engineNumber}
                    onChange={(e) => setEngineNumber(e.target.value)}
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
              </div>
            )}
          </section>

          {/* Section 3: Policy */}
          {includeVehicle && (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  3. Hợp đồng bảo hiểm
                </h3>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includePolicy}
                    onChange={(e) => setIncludePolicy(e.target.checked)}
                  />
                  Tạo hợp đồng luôn
                </label>
              </div>
              {includePolicy && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs mb-1">Loại bảo hiểm *</label>
                    <select
                      value={insuranceType}
                      onChange={(e) =>
                        setInsuranceType(e.target.value as InsuranceType)
                      }
                      className={inputClass}
                      style={inputStyle}
                    >
                      <option value="TNDS">TNDS Bắt buộc</option>
                      <option value="VAT_CHAT">Vật chất xe</option>
                      <option value="COMBO">Combo TNDS + Vật chất</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs mb-1">Công ty bảo hiểm *</label>
                    <input
                      required={includePolicy}
                      value={insurerName}
                      onChange={(e) => setInsurerName(e.target.value)}
                      placeholder="PVI, Bảo Việt, MIC..."
                      className={inputClass}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-xs mb-1">Ngày hiệu lực *</label>
                    <input
                      type="date"
                      required={includePolicy}
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className={inputClass}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-xs mb-1">Ngày hết hạn *</label>
                    <input
                      type="date"
                      required={includePolicy}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className={inputClass}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-xs mb-1">Phí bảo hiểm (VNĐ) *</label>
                    <input
                      type="number"
                      min={0}
                      required={includePolicy}
                      value={premiumAmount}
                      onChange={(e) => setPremiumAmount(e.target.value)}
                      placeholder="480700"
                      className={inputClass}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-xs mb-1">Hoa hồng (VNĐ)</label>
                    <input
                      type="number"
                      min={0}
                      value={commissionAmount}
                      onChange={(e) => setCommissionAmount(e.target.value)}
                      placeholder="150000"
                      className={inputClass}
                      style={inputStyle}
                    />
                  </div>
                </div>
              )}
            </section>
          )}

          <div
            className="flex justify-end gap-3 pt-4 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-[var(--radius-sm)] border"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white rounded-[var(--radius-sm)] disabled:opacity-60"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {submitting ? 'Đang lưu...' : 'Lưu hồ sơ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
