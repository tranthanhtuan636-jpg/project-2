'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Calculator,
  Copy,
  ShieldCheck,
  Car,
  FileText,
  Settings,
} from 'lucide-react';
import { apiFetch, formatVND, getToken } from '@/lib/api';
import {
  buildCustomerQuoteMessage,
  calculateHullQuotes,
  calculateTndsQuotes,
  EngineCategory,
  getAgeGroupLabel,
  getDefaultQuoteConfig,
  getVehicleAge,
  PlateColor,
  QuoteConfigState,
  SeatAddonType,
  VehicleCategory,
} from '@/lib/quoteCalculator';
import { QuoteSettingsPanel } from '@/components/QuoteSettingsPanel';
import { useToast } from '@/components/Toast';

function formatThousands(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function parseThousands(formatted: string): number {
  const digits = formatted.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

export default function QuotesPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'hull' | 'tnds' | 'settings'>('hull');
  const [config, setConfig] = useState<QuoteConfigState>(() =>
    getDefaultQuoteConfig(),
  );
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    apiFetch<QuoteConfigState | null>('/quotes/config')
      .then((res) => {
        if (res && Array.isArray(res.rates) && res.rates.length > 0) {
          setConfig(res);
        }
      })
      .catch(() => undefined);
  }, [router]);

  const handleSaveConfig = async (next: QuoteConfigState) => {
    setSavingConfig(true);
    try {
      const saved = await apiFetch<QuoteConfigState>('/quotes/config', {
        method: 'PUT',
        body: JSON.stringify(next),
      });
      setConfig(saved ?? next);
      showToast('Đã lưu cài đặt biểu phí & hoa hồng');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Lưu cài đặt thất bại',
        'error',
      );
    } finally {
      setSavingConfig(false);
    }
  };

  const handleResetConfig = async () => {
    try {
      await apiFetch('/quotes/config/reset', { method: 'POST' });
      const def = getDefaultQuoteConfig();
      setConfig(def);
      showToast('Đã khôi phục biểu phí mặc định từ Excel');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Khôi phục thất bại',
        'error',
      );
    }
  };

  // Catalog dropdowns
  const brands = useMemo(
    () => Array.from(new Set(config.vehicles.map((v) => v.brand))).sort(),
    [config.vehicles],
  );

  const [brand, setBrand] = useState('Hyundai');
  const modelsForBrand = useMemo(
    () =>
      Array.from(
        new Set(
          config.vehicles.filter((v) => v.brand === brand).map((v) => v.model),
        ),
      ),
    [config.vehicles, brand],
  );

  const [model, setModel] = useState('Accent');
  const versionsForModel = useMemo(
    () =>
      config.vehicles
        .filter((v) => v.brand === brand && v.model === model)
        .map((v) => v.version),
    [config.vehicles, brand, model],
  );
  const [version, setVersion] = useState('1.4 AT Tiêu chuẩn');

  // Hull inputs
  const [vehicleValueInput, setVehicleValueInput] = useState('300.000.000');
  const [firstRegYear, setFirstRegYear] = useState(2020);
  const [plate, setPlate] = useState<PlateColor>('Trắng');
  const [insurerFilter, setInsurerFilter] = useState<string>('Tất cả');
  const [baoVietCustomerType, setBaoVietCustomerType] = useState<
    'Cá nhân' | 'Tổ chức'
  >('Cá nhân');
  const [pviStatus, setPviStatus] = useState<
    'Tổn thất ≤55%' | 'Tham gia lần đầu / tổn thất >55%'
  >('Tổn thất ≤55%');
  const [vehicleCategory, setVehicleCategory] = useState<VehicleCategory>(
    'Xe chở người dưới 9 chỗ',
  );
  const [engineCategory, setEngineCategory] =
    useState<EngineCategory>('Xe xăng');
  const [isTechCar, setIsTechCar] = useState(false);
  const [enableHullShip, setEnableHullShip] = useState(true);
  const [hullShipInput, setHullShipInput] = useState('50.000');
  const [desiredProfitInput, setDesiredProfitInput] = useState('600.000');
  const [seatType, setSeatType] = useState<SeatAddonType>('4c');

  // TNDS inputs
  const tndsPurposes = useMemo(
    () => Array.from(new Set(config.tndsVehicles.map((v) => v.purpose))),
    [config.tndsVehicles],
  );
  const [tndsPurpose, setTndsPurpose] = useState('Không kinh doanh vận tải');
  const tndsVehicleOptions = useMemo(
    () => config.tndsVehicles.filter((v) => v.purpose === tndsPurpose),
    [config.tndsVehicles, tndsPurpose],
  );
  const [tndsVehicleType, setTndsVehicleType] = useState(
    'Loại xe dưới 6 chỗ ngồi',
  );
  const [enableTndsShip, setEnableTndsShip] = useState(true);
  const [tndsShipInput, setTndsShipInput] = useState('30.000');

  const handleBrandChange = (newBrand: string) => {
    setBrand(newBrand);
    const firstModel =
      config.vehicles.find((v) => v.brand === newBrand)?.model ?? '';
    setModel(firstModel);
    const firstVer =
      config.vehicles.find(
        (v) => v.brand === newBrand && v.model === firstModel,
      )?.version ?? '';
    setVersion(firstVer);
  };

  const handleModelChange = (newModel: string) => {
    setModel(newModel);
    const firstVer =
      config.vehicles.find(
        (v) => v.brand === brand && v.model === newModel,
      )?.version ?? '';
    setVersion(firstVer);
  };

  const handleTndsPurposeChange = (newPurpose: string) => {
    setTndsPurpose(newPurpose);
    const firstType =
      config.tndsVehicles.find((v) => v.purpose === newPurpose)?.vehicleType ??
      '';
    setTndsVehicleType(firstType);
  };

  const vehicleAge = getVehicleAge(firstRegYear);
  const ageGroup = getAgeGroupLabel(vehicleAge);

  const hullRows = useMemo(
    () =>
      calculateHullQuotes(
        {
          brand,
          model,
          version,
          vehicleValue: parseThousands(vehicleValueInput),
          firstRegYear,
          plate,
          insurerFilter,
          baoVietCustomerType,
          pviStatus,
          vehicleCategory,
          engineCategory,
          isTechCar,
          enableShip: enableHullShip,
          shipFee: parseThousands(hullShipInput),
          desiredProfit: parseThousands(desiredProfitInput),
          seatType,
        },
        config,
      ),
    [
      brand,
      model,
      version,
      vehicleValueInput,
      firstRegYear,
      plate,
      insurerFilter,
      baoVietCustomerType,
      pviStatus,
      vehicleCategory,
      engineCategory,
      isTechCar,
      enableHullShip,
      hullShipInput,
      desiredProfitInput,
      seatType,
      config,
    ],
  );

  const lowestHullFee = useMemo(() => {
    const fees = hullRows
      .map((r) => r.insuranceFee)
      .filter((f): f is number => f !== null);
    return fees.length ? Math.min(...fees) : null;
  }, [hullRows]);

  const quoteMessage = useMemo(
    () =>
      buildCustomerQuoteMessage({
        brand,
        model,
        version,
        firstRegYear,
        plate,
        selectedRows: hullRows,
      }),
    [brand, model, version, firstRegYear, plate, hullRows],
  );

  const tndsResult = useMemo(
    () =>
      calculateTndsQuotes(
        {
          vehicleType: tndsVehicleType,
          enableShip: enableTndsShip,
          shipFee: parseThousands(tndsShipInput),
        },
        config,
      ),
    [tndsVehicleType, enableTndsShip, tndsShipInput, config],
  );

  const lowestTndsCompanyPay = useMemo(
    () => Math.min(...tndsResult.rows.map((r) => r.companyPay)),
    [tndsResult],
  );

  const copyMessage = () => {
    navigator.clipboard.writeText(quoteMessage);
    showToast('Đã copy tin nhắn báo giá gửi khách');
  };

  const inputClass =
    'w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border outline-none';
  const inputStyle = {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--bg-surface)' }}
    >
      {/* Header */}
      <header
        className="h-16 px-4 lg:px-8 border-b flex items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium hover:opacity-80"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft className="w-4 h-4" />
            Trang chủ
          </Link>
          <div className="flex items-center gap-2 font-semibold">
            <Calculator
              className="w-4 h-4"
              style={{ color: 'var(--accent-primary)' }}
            />
            <span className="text-sm sm:text-base">
              Công cụ Báo giá Tự động
            </span>
          </div>
        </div>

        <Link
          href="/customers"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border hover:opacity-80"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Mở CRM Khách hàng
        </Link>
      </header>

      <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-5">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('hull')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] border"
            style={{
              backgroundColor:
                activeTab === 'hull'
                  ? 'var(--accent-primary)'
                  : 'var(--bg-elevated)',
              borderColor:
                activeTab === 'hull'
                  ? 'var(--accent-primary)'
                  : 'var(--border-subtle)',
              color: activeTab === 'hull' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            <Car className="w-4 h-4" />
            Bảo hiểm Thân vỏ (Vật chất xe)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tnds')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] border"
            style={{
              backgroundColor:
                activeTab === 'tnds'
                  ? 'var(--accent-primary)'
                  : 'var(--bg-elevated)',
              borderColor:
                activeTab === 'tnds'
                  ? 'var(--accent-primary)'
                  : 'var(--border-subtle)',
              color: activeTab === 'tnds' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            <FileText className="w-4 h-4" />
            Bảo hiểm TNDS Bắt buộc (NĐ 67/2023)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] border"
            style={{
              backgroundColor:
                activeTab === 'settings'
                  ? 'var(--accent-primary)'
                  : 'var(--bg-elevated)',
              borderColor:
                activeTab === 'settings'
                  ? 'var(--accent-primary)'
                  : 'var(--border-subtle)',
              color:
                activeTab === 'settings' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            <Settings className="w-4 h-4" />
            Cài đặt Biểu phí &amp; Hoa hồng
          </button>
        </div>

        {activeTab === 'settings' ? (
          <QuoteSettingsPanel
            config={config}
            onSave={handleSaveConfig}
            onReset={handleResetConfig}
            saving={savingConfig}
          />
        ) : activeTab === 'hull' ? (
          <div className="flex flex-col gap-5">
            {/* Input Card */}
            <section
              className="rounded-[var(--radius-md)] border p-5 flex flex-col gap-4"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs mb-1">Hãng xe</label>
                  <select
                    value={brand}
                    onChange={(e) => handleBrandChange(e.target.value)}
                    className={inputClass}
                    style={inputStyle}
                  >
                    {brands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs mb-1">Dòng xe</label>
                  <select
                    value={model}
                    onChange={(e) => handleModelChange(e.target.value)}
                    className={inputClass}
                    style={inputStyle}
                  >
                    {modelsForBrand.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs mb-1">Phiên bản</label>
                  <select
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    className={inputClass}
                    style={inputStyle}
                  >
                    {versionsForModel.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs mb-1">Giá trị xe (VNĐ)</label>
                  <input
                    value={vehicleValueInput}
                    onChange={(e) =>
                      setVehicleValueInput(formatThousands(e.target.value))
                    }
                    className={`${inputClass} tabular-nums font-medium`}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label className="block text-xs mb-1">
                    Năm đăng ký ({vehicleAge} năm · {ageGroup})
                  </label>
                  <input
                    type="number"
                    min={1995}
                    max={new Date().getFullYear()}
                    value={firstRegYear}
                    onChange={(e) => setFirstRegYear(Number(e.target.value))}
                    className={`${inputClass} tabular-nums`}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label className="block text-xs mb-1">Loại biển số</label>
                  <select
                    value={plate}
                    onChange={(e) => setPlate(e.target.value as PlateColor)}
                    className={inputClass}
                    style={inputStyle}
                  >
                    <option value="Trắng">Trắng (Không KDVT)</option>
                    <option value="Vàng">Vàng (Kinh doanh vận tải)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs mb-1">Loại phương tiện</label>
                  <select
                    value={vehicleCategory}
                    onChange={(e) =>
                      setVehicleCategory(e.target.value as VehicleCategory)
                    }
                    className={inputClass}
                    style={inputStyle}
                  >
                    <option value="Xe chở người dưới 9 chỗ">
                      Xe chở người dưới 9 chỗ
                    </option>
                    <option value="Xe bán tải (Pickup)">
                      Xe bán tải (Pickup)
                    </option>
                    <option value="Xe tải chở hàng">Xe tải chở hàng</option>
                    <option value="Xe đầu kéo">Xe đầu kéo</option>
                    <option value="Rơ moóc">Rơ moóc</option>
                    <option value="Xe từ 9 chỗ trở lên">
                      Xe từ 9 chỗ trở lên
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs mb-1">Loại động cơ</label>
                  <select
                    value={engineCategory}
                    onChange={(e) =>
                      setEngineCategory(e.target.value as EngineCategory)
                    }
                    className={inputClass}
                    style={inputStyle}
                  >
                    <option value="Xe xăng">Xe xăng / Dầu</option>
                    <option value="Xe điện (khác)">Xe điện (khác)</option>
                    <option value="VinFast VF3 / Minio Green">
                      VinFast VF3 / Minio Green
                    </option>
                    <option value="VinFast VF5 / Herio Green">
                      VinFast VF5 / Herio Green
                    </option>
                    <option value="VinFast VF6 / VF7 / e34 / Limo / Nerio">
                      VinFast VF6 / VF7 / e34 / Limo / Nerio
                    </option>
                    <option value="VinFast VF8 / VF9">
                      VinFast VF8 / VF9
                    </option>
                  </select>
                </div>
              </div>

              {/* Thiết lập nâng cao & Cấu hình giá chốt */}
              <div
                className="pt-3 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div>
                  <label className="block text-xs mb-1">Hãng bảo hiểm</label>
                  <select
                    value={insurerFilter}
                    onChange={(e) => setInsurerFilter(e.target.value)}
                    className={inputClass}
                    style={inputStyle}
                  >
                    <option value="Tất cả">Tất cả</option>
                    {config.insurers.map((ins) => (
                      <option key={ins} value={ins}>
                        {ins}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs mb-1">
                    Đối tượng Bảo Việt
                  </label>
                  <select
                    value={baoVietCustomerType}
                    onChange={(e) =>
                      setBaoVietCustomerType(
                        e.target.value as 'Cá nhân' | 'Tổ chức',
                      )
                    }
                    className={inputClass}
                    style={inputStyle}
                  >
                    <option value="Cá nhân">Cá nhân</option>
                    <option value="Tổ chức">Tổ chức</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs mb-1">Tình trạng PVI</label>
                  <select
                    value={pviStatus}
                    onChange={(e) =>
                      setPviStatus(e.target.value as typeof pviStatus)
                    }
                    className={inputClass}
                    style={inputStyle}
                  >
                    <option value="Tổn thất ≤55%">Tổn thất ≤55%</option>
                    <option value="Tham gia lần đầu / tổn thất >55%">
                      Lần đầu / tổn thất &gt;55%
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs mb-1">
                    Phí ship ({enableHullShip ? 'Bật' : 'Tắt'})
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={enableHullShip}
                      onChange={(e) => setEnableHullShip(e.target.checked)}
                    />
                    <input
                      disabled={!enableHullShip}
                      value={hullShipInput}
                      onChange={(e) =>
                        setHullShipInput(formatThousands(e.target.value))
                      }
                      className={`${inputClass} tabular-nums`}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs mb-1">
                    Tiền lời mong muốn (VNĐ)
                  </label>
                  <input
                    value={desiredProfitInput}
                    onChange={(e) =>
                      setDesiredProfitInput(formatThousands(e.target.value))
                    }
                    className={`${inputClass} tabular-nums`}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label className="block text-xs mb-1">Số chỗ (+DS)</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={seatType}
                      onChange={(e) =>
                        setSeatType(e.target.value as SeatAddonType)
                      }
                      className={inputClass}
                      style={inputStyle}
                    >
                      <option value="4c">4 chỗ</option>
                      <option value="7c">7 chỗ</option>
                    </select>
                    <label className="flex items-center gap-1 text-xs whitespace-nowrap cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isTechCar}
                        onChange={(e) => setIsTechCar(e.target.checked)}
                      />
                      Công nghệ
                    </label>
                  </div>
                </div>
              </div>
            </section>

            {/* Results Table */}
            <section
              className="rounded-[var(--radius-md)] border overflow-hidden"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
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
                      <th className="py-3 px-4">Hãng / Gói</th>
                      <th className="py-3 px-3 text-right">Tỷ lệ phí</th>
                      <th className="py-3 px-3 text-right">Phí niêm yết</th>
                      <th className="py-3 px-3 text-right">Cơ chế</th>
                      <th className="py-3 px-3 text-right">Tiền nộp CTy</th>
                      <th className="py-3 px-3 text-right">Tiền lời</th>
                      <th className="py-3 px-3 text-right">Giá chốt (+DS)</th>
                      <th className="py-3 px-4">Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hullRows.map((row) => {
                      const isLowest =
                        row.insuranceFee !== null &&
                        lowestHullFee !== null &&
                        row.insuranceFee === lowestHullFee;
                      return (
                        <tr
                          key={row.packageName}
                          className="border-b last:border-b-0"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            backgroundColor: isLowest
                              ? 'rgba(22, 163, 74, 0.06)'
                              : undefined,
                          }}
                        >
                          <td className="py-3 px-4 font-medium">
                            {row.packageName}
                            {isLowest && (
                              <span
                                className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full font-semibold"
                                style={{
                                  backgroundColor: 'rgba(22, 163, 74, 0.14)',
                                  color: 'var(--status-success)',
                                }}
                              >
                                Thấp nhất
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums">
                            {row.rate !== null
                              ? `${(row.rate * 100).toFixed(2)}%`
                              : '—'}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums font-semibold">
                            {row.insuranceFee !== null
                              ? formatVND(row.insuranceFee)
                              : '—'}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums">
                            {row.commissionRate !== null
                              ? `${Math.round(row.commissionRate * 100)}%`
                              : '—'}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums">
                            {row.companyPay !== null
                              ? formatVND(row.companyPay)
                              : '—'}
                          </td>
                          <td
                            className="py-3 px-3 text-right tabular-nums font-medium"
                            style={{ color: 'var(--status-success)' }}
                          >
                            {row.profit !== null ? formatVND(row.profit) : '—'}
                          </td>
                          <td
                            className="py-3 px-3 text-right tabular-nums font-bold"
                            style={{ color: 'var(--accent-primary)' }}
                          >
                            {row.closingPriceWithDs !== null
                              ? formatVND(row.closingPriceWithDs)
                              : '—'}
                          </td>
                          <td
                            className="py-3 px-4 text-xs max-w-xs"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {row.note}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Customer Quote Message Box */}
            <section
              className="rounded-[var(--radius-md)] border p-5 flex flex-col gap-3"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">
                  Tin nhắn báo giá gửi khách (Zalo / TikTok)
                </h2>
                <button
                  type="button"
                  onClick={copyMessage}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)]"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy tin nhắn
                </button>
              </div>
              <pre
                className="p-4 rounded-[var(--radius-sm)] border text-xs whitespace-pre-wrap font-sans leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {quoteMessage}
              </pre>
            </section>
          </div>
        ) : (
          /* TAB TNDS */
          <div className="flex flex-col gap-5">
            <section
              className="rounded-[var(--radius-md)] border p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div>
                <label className="block text-xs mb-1">Mục đích sử dụng</label>
                <select
                  value={tndsPurpose}
                  onChange={(e) => handleTndsPurposeChange(e.target.value)}
                  className={inputClass}
                  style={inputStyle}
                >
                  {tndsPurposes.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs mb-1">
                  Loại phương tiện / Số chỗ
                </label>
                <select
                  value={tndsVehicleType}
                  onChange={(e) => setTndsVehicleType(e.target.value)}
                  className={inputClass}
                  style={inputStyle}
                >
                  {tndsVehicleOptions.map((v) => (
                    <option key={v.vehicleType} value={v.vehicleType}>
                      {v.vehicleType}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs mb-1">
                  Phí ship ({enableTndsShip ? 'Bật' : 'Tắt'})
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={enableTndsShip}
                    onChange={(e) => setEnableTndsShip(e.target.checked)}
                  />
                  <input
                    disabled={!enableTndsShip}
                    value={tndsShipInput}
                    onChange={(e) =>
                      setTndsShipInput(formatThousands(e.target.value))
                    }
                    className={`${inputClass} tabular-nums`}
                    style={inputStyle}
                  />
                </div>
              </div>
            </section>

            <section
              className="rounded-[var(--radius-md)] border overflow-hidden"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div
                className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <span className="text-xs font-medium">
                  Phí niêm yết NĐ 67/2023/NĐ-CP (đã gồm 10% VAT):{' '}
                  <strong className="text-sm tabular-nums">
                    {formatVND(tndsResult.listedFee)}
                  </strong>
                </span>
                <span
                  className="text-xs tabular-nums"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Phí trước VAT:{' '}
                  {formatVND(Math.round(tndsResult.listedFee / 1.1))}
                </span>
              </div>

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
                      <th className="py-3 px-4">Hãng bảo hiểm</th>
                      <th className="py-3 px-4 text-right">Phí niêm yết</th>
                      <th className="py-3 px-4 text-right">Tỷ lệ cơ chế</th>
                      <th className="py-3 px-4 text-right">Tiền hoa hồng</th>
                      <th className="py-3 px-4 text-right">Tiền nộp công ty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tndsResult.rows.map((r) => {
                      const isBest = r.companyPay === lowestTndsCompanyPay;
                      return (
                        <tr
                          key={r.insurer}
                          className="border-b last:border-b-0"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            backgroundColor: isBest
                              ? 'rgba(22, 163, 74, 0.06)'
                              : undefined,
                          }}
                        >
                          <td className="py-3 px-4 font-medium">
                            {r.insurer}
                            {isBest && (
                              <span
                                className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full font-semibold"
                                style={{
                                  backgroundColor: 'rgba(22, 163, 74, 0.14)',
                                  color: 'var(--status-success)',
                                }}
                              >
                                Nộp thấp nhất
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">
                            {formatVND(r.listedFee)}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">
                            {Math.round(r.commissionRate * 100)}%
                          </td>
                          <td
                            className="py-3 px-4 text-right tabular-nums font-medium"
                            style={{ color: 'var(--status-success)' }}
                          >
                            {formatVND(r.commissionAmount)}
                          </td>
                          <td
                            className="py-3 px-4 text-right tabular-nums font-bold"
                            style={{ color: 'var(--accent-primary)' }}
                          >
                            {formatVND(r.companyPay)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
