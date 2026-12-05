'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  apiFetch,
  CustomerSource,
  CustomerStatus,
  InsuranceType,
  PaymentStatus,
  PlateType,
  VehicleUsage,
} from '@/lib/api';
import { useToast } from './Toast';

interface CustomerDrawerProps {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

function formatThousands(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function parseThousands(formatted: string): number {
  const digits = formatted.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

export function CustomerDrawer({
  open,
  onClose,
  onCreated,
}: CustomerDrawerProps) {
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);
  const nextYearStr = (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
  })();

  // 1. THÔNG TIN KHÁCH HÀNG
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<CustomerStatus>('NEW_INQUIRY');
  const [source, setSource] = useState<CustomerSource>('TIKTOK');
  const [receivedDate, setReceivedDate] = useState(todayStr);
  const [notes, setNotes] = useState('');

  // 2. THÔNG TIN XE Ô TÔ
  const [licensePlate, setLicensePlate] = useState('');
  const [plateType, setPlateType] = useState<PlateType>('WHITE');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [manufactureYear, setManufactureYear] = useState('');
  const [usageType, setUsageType] = useState<VehicleUsage>('NON_COMMERCIAL');

  // 3. HỢP ĐỒNG BẢO HIỂM
  const [includePolicy, setIncludePolicy] = useState(true);
  const [insuranceType, setInsuranceType] = useState<InsuranceType>('TNDS');
  const [insurerName, setInsurerName] = useState('');
  const [closedDate, setClosedDate] = useState(todayStr);
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(nextYearStr);
  const [premiumInput, setPremiumInput] = useState('');
  const [commissionRate, setCommissionRate] = useState('');
  const [commissionInput, setCommissionInput] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('UNPAID');

  if (!open) return null;

  const handlePremiumChange = (value: string) => {
    const formatted = formatThousands(value);
    setPremiumInput(formatted);
    const rate = Number(commissionRate);
    if (rate > 0 && formatted) {
      const calc = Math.round((parseThousands(formatted) * rate) / 100);
      setCommissionInput(formatThousands(String(calc)));
    }
  };

  const handleCommissionRateChange = (value: string) => {
    setCommissionRate(value);
    const rate = Number(value);
    const premium = parseThousands(premiumInput);
    if (premium > 0 && !Number.isNaN(rate) && rate >= 0) {
      const calc = Math.round((premium * rate) / 100);
      setCommissionInput(calc > 0 ? formatThousands(String(calc)) : '');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        customer: {
          fullName,
          phone,
          status,
          source,
          receivedDate: receivedDate || undefined,
          notes: notes || undefined,
        },
      };

      const hasAnyVehicle =
        licensePlate.trim() ||
        brand.trim() ||
        model.trim() ||
        manufactureYear.trim();

      if (hasAnyVehicle) {
        payload.vehicle = {
          licensePlate: licensePlate.trim() || undefined,
          plateType,
          brand: brand.trim() || undefined,
          model: model.trim() || undefined,
          manufactureYear: manufactureYear
            ? Number(manufactureYear)
            : undefined,
          usageType,
        };
      }

      if (includePolicy) {
        payload.policy = {
          insuranceType,
          insurerName,
          closedDate: closedDate || undefined,
          startDate,
          endDate,
          premiumAmount: parseThousands(premiumInput),
          commissionRate: commissionRate ? Number(commissionRate) : 0,
          commissionAmount: parseThousands(commissionInput),
          paymentStatus,
        };
      }

      await apiFetch('/customers', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      showToast('Đã lưu thông tin thành công');
      setFullName('');
      setPhone('');
      setStatus('NEW_INQUIRY');
      setSource('TIKTOK');
      setReceivedDate(todayStr);
      setNotes('');
      setLicensePlate('');
      setPlateType('WHITE');
      setBrand('');
      setModel('');
      setManufactureYear('');
      setUsageType('NON_COMMERCIAL');
      setInsurerName('');
      setClosedDate(todayStr);
      setStartDate(todayStr);
      setEndDate(nextYearStr);
      setPremiumInput('');
      setCommissionRate('');
      setCommissionInput('');
      setPaymentStatus('UNPAID');
      onCreated?.();
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể lưu thông tin',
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
          <h2 className="text-lg font-semibold">Thêm khách hàng &amp; hợp đồng</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[var(--radius-sm)] hover:opacity-80"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* 1. THÔNG TIN KHÁCH HÀNG */}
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
                <label className="block text-xs mb-1">Trạng thái khách hàng</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as CustomerStatus)}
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
                  value={source}
                  onChange={(e) => setSource(e.target.value as CustomerSource)}
                  className={inputClass}
                  style={inputStyle}
                >
                  <option value="FACEBOOK">Facebook</option>
                  <option value="TIKTOK">TikTok</option>
                  <option value="ZALO">Zalo</option>
                  <option value="REFERRAL">Khách giới thiệu</option>
                  <option value="COLLABORATOR">Cộng tác viên</option>
                  <option value="RETURNING">Khách cũ</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>
              <div>
                <label className="block text-xs mb-1">Ngày tiếp nhận khách hàng</label>
                <input
                  type="date"
                  value={receivedDate}
                  onChange={(e) => setReceivedDate(e.target.value)}
                  className={inputClass}
                  style={inputStyle}
                />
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

          {/* 2. THÔNG TIN XE Ô TÔ */}
          <section className="flex flex-col gap-3">
            <h3
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              2. Thông tin xe ô tô
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs mb-1">Biển số xe</label>
                <input
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  placeholder="30A-123.45"
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Loại biển số</label>
                <select
                  value={plateType}
                  onChange={(e) => setPlateType(e.target.value as PlateType)}
                  className={inputClass}
                  style={inputStyle}
                >
                  <option value="WHITE">Biển trắng</option>
                  <option value="YELLOW">Biển vàng</option>
                  <option value="NO_PLATE">Chưa có biển số</option>
                  <option value="OTHER">Khác</option>
                </select>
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
                <label className="block text-xs mb-1">Mục đích sử dụng</label>
                <select
                  value={usageType}
                  onChange={(e) => setUsageType(e.target.value as VehicleUsage)}
                  className={inputClass}
                  style={inputStyle}
                >
                  <option value="NON_COMMERCIAL">Không kinh doanh</option>
                  <option value="COMMERCIAL_TRANSPORT">Kinh doanh vận tải</option>
                </select>
              </div>
            </div>
          </section>

          {/* 3. HỢP ĐỒNG BẢO HIỂM */}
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
                    <option value="TNDS">TNDS bắt buộc</option>
                    <option value="VAT_CHAT">Bảo hiểm thân vỏ</option>
                    <option value="COMBO">Cả hai</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs mb-1">Hãng bảo hiểm *</label>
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
                  <label className="block text-xs mb-1">Ngày chốt hợp đồng</label>
                  <input
                    type="date"
                    value={closedDate}
                    onChange={(e) => setClosedDate(e.target.value)}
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
                    type="text"
                    inputMode="numeric"
                    required={includePolicy}
                    value={premiumInput}
                    onChange={(e) => handlePremiumChange(e.target.value)}
                    placeholder="480.700"
                    className={`${inputClass} tabular-nums`}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Tỷ lệ hoa hồng (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    value={commissionRate}
                    onChange={(e) => handleCommissionRateChange(e.target.value)}
                    placeholder="25"
                    className={`${inputClass} tabular-nums`}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Hoa hồng (VNĐ)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={commissionInput}
                    onChange={(e) =>
                      setCommissionInput(formatThousands(e.target.value))
                    }
                    placeholder="150.000"
                    className={`${inputClass} tabular-nums`}
                    style={inputStyle}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs mb-1">Trạng thái thanh toán</label>
                  <select
                    value={paymentStatus}
                    onChange={(e) =>
                      setPaymentStatus(e.target.value as PaymentStatus)
                    }
                    className={inputClass}
                    style={inputStyle}
                  >
                    <option value="UNPAID">Chưa thanh toán</option>
                    <option value="PARTIAL">Thanh toán một phần</option>
                    <option value="PAID">Đã thanh toán</option>
                  </select>
                </div>
              </div>
            )}
          </section>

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
              {submitting ? 'Đang lưu...' : 'Lưu thông tin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
