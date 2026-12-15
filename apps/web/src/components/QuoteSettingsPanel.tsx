'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Building2,
  GitBranch,
  Package,
} from 'lucide-react';
import {
  CommissionRow,
  inferInsurerFromPackage,
  QuoteConfigState,
  RateRow,
} from '@/lib/quoteCalculator';
import { useToast } from './Toast';

export function QuoteSettingsPanel({
  config,
  onSave,
  onReset,
  saving,
}: {
  config: QuoteConfigState;
  onSave: (next: QuoteConfigState) => Promise<void>;
  onReset: () => Promise<void>;
  saving: boolean;
}) {
  const { showToast } = useToast();
  const [draft, setDraft] = useState<QuoteConfigState>(config);

  // 4-level selection state
  const [selectedInsurer, setSelectedInsurer] = useState<string>(
    config.insurers[0] ?? 'Bảo Minh',
  );
  const [selectedBranch, setSelectedBranch] = useState<string>(
    config.branches.find((b) => b.insurer === (config.insurers[0] ?? 'Bảo Minh'))
      ?.name ?? '',
  );
  const [selectedPackage, setSelectedPackage] = useState<string>('');

  // Quick-add inputs
  const [newInsurerName, setNewInsurerName] = useState('');
  const [newBranchName, setNewBranchName] = useState('');
  const [newPackageName, setNewPackageName] = useState('');
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [newVehicle, setNewVehicle] = useState({
    brand: '',
    model: '',
    version: '',
  });

  // Level 2: Branches for selectedInsurer
  const branchesForInsurer = useMemo(
    () => draft.branches.filter((b) => b.insurer === selectedInsurer),
    [draft.branches, selectedInsurer],
  );

  // Level 3: Packages for selectedInsurer + selectedBranch
  // If branch has customized rows (r.branch === selectedBranch), use those; otherwise show base rows for selectedInsurer
  const branchHasCustomRates = useMemo(
    () =>
      draft.rates.some(
        (r) =>
          (r.insurer ?? inferInsurerFromPackage(r.package)) === selectedInsurer &&
          r.branch === selectedBranch,
      ),
    [draft.rates, selectedInsurer, selectedBranch],
  );

  const packagesForBranch = useMemo(() => {
    const rows = draft.rates.filter((r) => {
      const ins = r.insurer ?? inferInsurerFromPackage(r.package);
      if (ins !== selectedInsurer) return false;
      if (branchHasCustomRates) return r.branch === selectedBranch;
      return !r.branch;
    });
    return Array.from(new Set(rows.map((r) => r.package)));
  }, [draft.rates, selectedInsurer, selectedBranch, branchHasCustomRates]);

  const activePackage = packagesForBranch.includes(selectedPackage)
    ? selectedPackage
    : packagesForBranch[0] ?? '';

  // Level 4: Rate rows for activePackage
  const packageRateEntries = useMemo(() => {
    return draft.rates
      .map((r, globalIndex) => ({ row: r, globalIndex }))
      .filter(({ row }) => {
        const ins = row.insurer ?? inferInsurerFromPackage(row.package);
        if (ins !== selectedInsurer || row.package !== activePackage) {
          return false;
        }
        if (branchHasCustomRates) return row.branch === selectedBranch;
        return !row.branch;
      });
  }, [
    draft.rates,
    selectedInsurer,
    selectedBranch,
    activePackage,
    branchHasCustomRates,
  ]);

  const ensureBranchRowsCloned = (
    rates: RateRow[],
    insurer: string,
    branch: string,
  ): RateRow[] => {
    const hasCustom = rates.some(
      (r) =>
        (r.insurer ?? inferInsurerFromPackage(r.package)) === insurer &&
        r.branch === branch,
    );
    if (hasCustom) return rates;

    const baseRows = rates.filter(
      (r) =>
        (r.insurer ?? inferInsurerFromPackage(r.package)) === insurer &&
        !r.branch,
    );
    const cloned = baseRows.map((r) => ({ ...r, insurer, branch }));
    return [...rates, ...cloned];
  };

  const handleSelectInsurer = (ins: string) => {
    setSelectedInsurer(ins);
    const firstBranch =
      draft.branches.find((b) => b.insurer === ins)?.name ?? '';
    setSelectedBranch(firstBranch);
    setSelectedPackage('');
  };

  const handleAddInsurer = () => {
    const name = newInsurerName.trim();
    if (!name) return;
    if (draft.insurers.includes(name)) {
      showToast('Hãng này đã tồn tại', 'error');
      return;
    }
    const defaultBranch = `${name} (Mặc định)`;
    const starterRate: RateRow = {
      insurer: name,
      branch: defaultBranch,
      package: name,
      plate: 'Trắng',
      customerType: 'ALL',
      pviStatus: 'ALL',
      minValue: 0,
      maxValue: 10_000_000_000,
      minAge: 0,
      maxAge: 100,
      rate: 0.015,
      minFee: 4_500_000,
      note: `Biểu phí mặc định ${name}`,
    };
    setDraft((prev) => ({
      ...prev,
      insurers: [...prev.insurers, name],
      branches: [...prev.branches, { insurer: name, name: defaultBranch }],
      rates: [...prev.rates, starterRate],
    }));
    setSelectedInsurer(name);
    setSelectedBranch(defaultBranch);
    setSelectedPackage(name);
    setNewInsurerName('');
    showToast(`Đã thêm hãng ${name}`);
  };

  const handleAddBranch = () => {
    const name = newBranchName.trim();
    if (!name) return;
    if (
      draft.branches.some(
        (b) => b.insurer === selectedInsurer && b.name === name,
      )
    ) {
      showToast('Chi nhánh này đã tồn tại', 'error');
      return;
    }
    // Clone current insurer base rates for the new branch so it has all packages ready to edit
    const baseRates = draft.rates.filter((r) => {
      const ins = r.insurer ?? inferInsurerFromPackage(r.package);
      return ins === selectedInsurer && !r.branch;
    });
    const cloned = baseRates.map((r) => ({
      ...r,
      insurer: selectedInsurer,
      branch: name,
    }));
    setDraft((prev) => ({
      ...prev,
      branches: [...prev.branches, { insurer: selectedInsurer, name }],
      rates: [...prev.rates, ...cloned],
    }));
    setSelectedBranch(name);
    setNewBranchName('');
    showToast(`Đã thêm chi nhánh ${name}`);
  };

  const handleAddPackage = () => {
    const pkgName = newPackageName.trim();
    if (!pkgName) return;
    const fullPkg = pkgName.startsWith(selectedInsurer)
      ? pkgName
      : `${selectedInsurer} - ${pkgName}`;
    const starter: RateRow = {
      insurer: selectedInsurer,
      branch: selectedBranch || undefined,
      package: fullPkg,
      plate: 'Trắng',
      customerType: 'ALL',
      pviStatus: 'ALL',
      minValue: 0,
      maxValue: 10_000_000_000,
      minAge: 0,
      maxAge: 100,
      rate: 0.015,
      minFee: 4_500_000,
      note: '',
    };
    setDraft((prev) => ({
      ...prev,
      rates: [
        ...ensureBranchRowsCloned(prev.rates, selectedInsurer, selectedBranch),
        starter,
      ],
    }));
    setSelectedPackage(fullPkg);
    setNewPackageName('');
    showToast(`Đã thêm gói ${fullPkg}`);
  };

  const updateRateField = (
    globalIndex: number,
    field: keyof RateRow,
    value: string | number,
  ) => {
    setDraft((prev) => {
      let nextRates = [...prev.rates];
      const target = nextRates[globalIndex];
      if (!target) return prev;

      if (!target.branch && selectedBranch) {
        nextRates = ensureBranchRowsCloned(
          nextRates,
          selectedInsurer,
          selectedBranch,
        );
        const clonedIdx = nextRates.findIndex(
          (r) =>
            r.branch === selectedBranch &&
            r.package === target.package &&
            r.plate === target.plate &&
            r.customerType === target.customerType &&
            r.pviStatus === target.pviStatus &&
            r.minValue === target.minValue &&
            r.minAge === target.minAge,
        );
        if (clonedIdx >= 0) {
          nextRates[clonedIdx] = { ...nextRates[clonedIdx], [field]: value };
        }
        return { ...prev, rates: nextRates };
      }

      nextRates[globalIndex] = { ...target, [field]: value };
      return { ...prev, rates: nextRates };
    });
  };

  const handleAddRateRow = () => {
    if (!activePackage) return;
    const newRow: RateRow = {
      insurer: selectedInsurer,
      branch: selectedBranch || undefined,
      package: activePackage,
      plate: 'Trắng',
      customerType: 'ALL',
      pviStatus: 'ALL',
      minValue: 0,
      maxValue: 10_000_000_000,
      minAge: 0,
      maxAge: 3,
      rate: 0.015,
      minFee: 4_500_000,
      note: '',
    };
    setDraft((prev) => ({
      ...prev,
      rates: [
        ...ensureBranchRowsCloned(prev.rates, selectedInsurer, selectedBranch),
        newRow,
      ],
    }));
  };

  const handleDeleteRateRow = (globalIndex: number) => {
    setDraft((prev) => ({
      ...prev,
      rates: prev.rates.filter((_, idx) => idx !== globalIndex),
    }));
  };

  const updateCommission = (
    idx: number,
    field: keyof CommissionRow,
    value: string | number,
  ) => {
    setDraft((prev) => ({
      ...prev,
      commissions: prev.commissions.map((c, i) =>
        i === idx ? { ...c, [field]: value } : c,
      ),
    }));
  };

  const addCommissionRow = () => {
    setDraft((prev) => ({
      ...prev,
      commissions: [
        ...prev.commissions,
        {
          insurer: '',
          type: 'Vật chất',
          category: 'Xe chở người / Xe thường',
          valueCondition: 'Không phân GTX',
          rate: 0.16,
          note: '',
        },
      ],
    }));
  };

  const handleAddVehicle = () => {
    if (!newVehicle.brand.trim() || !newVehicle.model.trim()) return;
    setDraft((prev) => ({
      ...prev,
      vehicles: [
        {
          brand: newVehicle.brand.trim(),
          model: newVehicle.model.trim(),
          version: newVehicle.version.trim() || 'Tiêu chuẩn',
        },
        ...prev.vehicles,
      ],
    }));
    setNewVehicle({ brand: '', model: '', version: '' });
    showToast('Đã thêm mẫu xe vào danh mục (bấm Lưu để lưu lên hệ thống)');
  };

  const handleSaveAll = async () => {
    // Sync tndsInsurers from TNDS commission rows
    const updatedTndsInsurers = draft.tndsInsurers.map((ti) => {
      const matched = draft.commissions.find(
        (c) =>
          c.type === 'TNDS' &&
          c.insurer
            .toLowerCase()
            .includes(ti.insurer.split(' ')[0].toLowerCase()),
      );
      return matched ? { ...ti, commissionRate: matched.rate } : ti;
    });
    await onSave({ ...draft, tndsInsurers: updatedTndsInsurers });
  };

  const filteredVehicles = useMemo(() => {
    const q = vehicleSearch.trim().toLowerCase();
    const list = q
      ? draft.vehicles.filter((v) =>
          `${v.brand} ${v.model} ${v.version}`.toLowerCase().includes(q),
        )
      : draft.vehicles;
    return list.slice(0, 30);
  }, [draft.vehicles, vehicleSearch]);

  const inputClass =
    'px-2.5 py-1.5 text-xs rounded-[var(--radius-sm)] border outline-none';
  const inputStyle = {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">
            Cài đặt Cơ chế Hoa hồng, Biểu phí &amp; Danh mục xe
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Mọi thay đổi sau khi bấm Lưu sẽ áp dụng ngay cho toàn bộ bảng báo giá
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (confirm('Khôi phục toàn bộ biểu phí & hoa hồng về bản gốc Excel?')) {
                onReset();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border hover:opacity-80"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Khôi phục mặc định
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white rounded-[var(--radius-sm)] disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Đang lưu...' : 'Lưu tất cả thay đổi'}
          </button>
        </div>
      </div>

      {/* KHU VỰC 1 (Cấp 1): CƠ CHẾ HOA HỒNG */}
      <section
        className="rounded-[var(--radius-md)] border p-5 flex flex-col gap-3"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">
              1. Cơ chế Hoa hồng (%) theo Hãng / Chi nhánh
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Sửa trực tiếp % hoa hồng của từng chi nhánh &amp; nghiệp vụ
            </p>
          </div>
          <button
            type="button"
            onClick={addCommissionRow}
            className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded border"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm dòng
          </button>
        </div>

        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr
                className="border-b"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <th className="py-2 pr-2">Hãng / Chi nhánh</th>
                <th className="py-2 pr-2">Nghiệp vụ</th>
                <th className="py-2 pr-2">Phân loại xe</th>
                <th className="py-2 pr-2">Điều kiện GTX</th>
                <th className="py-2 pr-2 w-24">Hoa hồng (%)</th>
                <th className="py-2 pr-2">Ghi chú</th>
                <th className="py-2 text-right" />
              </tr>
            </thead>
            <tbody>
              {draft.commissions.map((c, idx) => (
                <tr
                  key={idx}
                  className="border-b last:border-b-0"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <td className="py-1.5 pr-2">
                    <input
                      value={c.insurer}
                      onChange={(e) =>
                        updateCommission(idx, 'insurer', e.target.value)
                      }
                      className={`${inputClass} w-48`}
                      style={inputStyle}
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <select
                      value={c.type}
                      onChange={(e) =>
                        updateCommission(idx, 'type', e.target.value)
                      }
                      className={inputClass}
                      style={inputStyle}
                    >
                      <option value="Vật chất">Vật chất</option>
                      <option value="TNDS">TNDS</option>
                    </select>
                  </td>
                  <td className="py-1.5 pr-2">
                    <input
                      value={c.category}
                      onChange={(e) =>
                        updateCommission(idx, 'category', e.target.value)
                      }
                      className={`${inputClass} w-44`}
                      style={inputStyle}
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <input
                      value={c.valueCondition}
                      onChange={(e) =>
                        updateCommission(idx, 'valueCondition', e.target.value)
                      }
                      className={`${inputClass} w-32`}
                      style={inputStyle}
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={100}
                      value={Math.round(c.rate * 1000) / 10}
                      onChange={(e) =>
                        updateCommission(
                          idx,
                          'rate',
                          Number(e.target.value) / 100,
                        )
                      }
                      className={`${inputClass} w-20 tabular-nums font-semibold`}
                      style={inputStyle}
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <input
                      value={c.note}
                      onChange={(e) =>
                        updateCommission(idx, 'note', e.target.value)
                      }
                      className={`${inputClass} w-40`}
                      style={inputStyle}
                    />
                  </td>
                  <td className="py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          commissions: prev.commissions.filter(
                            (_, i) => i !== idx,
                          ),
                        }))
                      }
                      className="p-1 hover:opacity-80"
                      style={{ color: 'var(--status-danger)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* KHU VỰC 2: CÂY BIỂU PHÍ THÂN VỎ (Hãng -> Chi nhánh -> Loại/Gói -> Chi tiết) */}
      <section
        className="rounded-[var(--radius-md)] border p-5 flex flex-col gap-4"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div>
          <h3 className="text-sm font-semibold">
            2. Biểu phí Thân vỏ (Hãng → Chi nhánh → Gói xe → Chi tiết)
          </h3>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Chọn từng cấp để xem và chỉnh sửa chi tiết đúng loại xe cần đổi
          </p>
        </div>

        {/* Cấp 1 (Hãng) + Cấp 2 (Chi nhánh) + Cấp 3 (Loại/Gói) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Cấp 1: Hãng */}
          <div
            className="rounded-[var(--radius-sm)] border p-3 flex flex-col gap-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Building2 className="w-3.5 h-3.5" />
              Cấp 1: Hãng bảo hiểm
            </div>
            <div className="flex flex-col gap-1">
              {draft.insurers.map((ins) => {
                const active = selectedInsurer === ins;
                return (
                  <button
                    key={ins}
                    type="button"
                    onClick={() => handleSelectInsurer(ins)}
                    className="flex items-center justify-between px-3 py-2 text-xs font-medium rounded border text-left"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent-primary)'
                        : 'var(--bg-canvas)',
                      borderColor: active
                        ? 'var(--accent-primary)'
                        : 'var(--border-subtle)',
                      color: active ? '#ffffff' : 'var(--text-primary)',
                    }}
                  >
                    <span>{ins}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
            <div className="flex gap-1.5 pt-1">
              <input
                value={newInsurerName}
                onChange={(e) => setNewInsurerName(e.target.value)}
                placeholder="Tên hãng mới (VD: MIC)..."
                className={`${inputClass} flex-1`}
                style={inputStyle}
              />
              <button
                type="button"
                onClick={handleAddInsurer}
                className="px-2.5 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                + Thêm
              </button>
            </div>
          </div>

          {/* Cấp 2: Chi nhánh */}
          <div
            className="rounded-[var(--radius-sm)] border p-3 flex flex-col gap-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <GitBranch className="w-3.5 h-3.5" />
              Cấp 2: Chi nhánh ({selectedInsurer})
            </div>
            <div className="flex flex-col gap-1">
              {branchesForInsurer.map((br) => {
                const active = selectedBranch === br.name;
                return (
                  <button
                    key={br.name}
                    type="button"
                    onClick={() => {
                      setSelectedBranch(br.name);
                      setSelectedPackage('');
                    }}
                    className="flex items-center justify-between px-3 py-2 text-xs font-medium rounded border text-left"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent-primary)'
                        : 'var(--bg-canvas)',
                      borderColor: active
                        ? 'var(--accent-primary)'
                        : 'var(--border-subtle)',
                      color: active ? '#ffffff' : 'var(--text-primary)',
                    }}
                  >
                    <span className="truncate">{br.name}</span>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                );
              })}
            </div>
            <div className="flex gap-1.5 pt-1">
              <input
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                placeholder={`Chi nhánh ${selectedInsurer} mới...`}
                className={`${inputClass} flex-1`}
                style={inputStyle}
              />
              <button
                type="button"
                onClick={handleAddBranch}
                className="px-2.5 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                + Thêm
              </button>
            </div>
          </div>

          {/* Cấp 3: Loại / Gói xe */}
          <div
            className="rounded-[var(--radius-sm)] border p-3 flex flex-col gap-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Package className="w-3.5 h-3.5" />
              Cấp 3: Loại / Gói xe ({packagesForBranch.length})
            </div>
            <div className="flex flex-col gap-1 max-h-56 overflow-y-auto">
              {packagesForBranch.map((pkg) => {
                const active = activePackage === pkg;
                return (
                  <button
                    key={pkg}
                    type="button"
                    onClick={() => setSelectedPackage(pkg)}
                    className="flex items-center justify-between px-3 py-2 text-xs font-medium rounded border text-left"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent-primary)'
                        : 'var(--bg-canvas)',
                      borderColor: active
                        ? 'var(--accent-primary)'
                        : 'var(--border-subtle)',
                      color: active ? '#ffffff' : 'var(--text-primary)',
                    }}
                  >
                    <span className="truncate">{pkg}</span>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                );
              })}
            </div>
            <div className="flex gap-1.5 pt-1">
              <input
                value={newPackageName}
                onChange={(e) => setNewPackageName(e.target.value)}
                placeholder="Gói mới (VD: Pickup)..."
                className={`${inputClass} flex-1`}
                style={inputStyle}
              />
              <button
                type="button"
                onClick={handleAddPackage}
                className="px-2.5 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                + Thêm
              </button>
            </div>
          </div>
        </div>

        {/* Chi tiết bảng phí của Gói đang chọn */}
        <div
          className="rounded-[var(--radius-sm)] border p-4 flex flex-col gap-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold">
              Chi tiết biểu phí: <span style={{ color: 'var(--accent-primary)' }}>{selectedBranch}</span> →{' '}
              <span>{activePackage || '—'}</span> ({packageRateEntries.length} dòng)
            </div>
            <button
              type="button"
              onClick={handleAddRateRow}
              className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded border"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm dòng mức phí
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr
                  className="border-b"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <th className="py-2 pr-2">Biển</th>
                  <th className="py-2 pr-2">Đối tượng</th>
                  <th className="py-2 pr-2">GT xe từ</th>
                  <th className="py-2 pr-2">GT xe đến</th>
                  <th className="py-2 pr-2">Tuổi từ</th>
                  <th className="py-2 pr-2">Tuổi đến</th>
                  <th className="py-2 pr-2">Tỷ lệ (%)</th>
                  <th className="py-2 pr-2">Phí tối thiểu (VNĐ)</th>
                  <th className="py-2 text-right" />
                </tr>
              </thead>
              <tbody>
                {packageRateEntries.map(({ row, globalIndex }) => (
                  <tr
                    key={globalIndex}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <td className="py-1.5 pr-2">
                      <select
                        value={row.plate}
                        onChange={(e) =>
                          updateRateField(globalIndex, 'plate', e.target.value)
                        }
                        className={inputClass}
                        style={inputStyle}
                      >
                        <option value="Trắng">Trắng</option>
                        <option value="Vàng">Vàng</option>
                      </select>
                    </td>
                    <td className="py-1.5 pr-2">
                      <select
                        value={row.customerType}
                        onChange={(e) =>
                          updateRateField(
                            globalIndex,
                            'customerType',
                            e.target.value,
                          )
                        }
                        className={inputClass}
                        style={inputStyle}
                      >
                        <option value="ALL">ALL</option>
                        <option value="Cá nhân">Cá nhân</option>
                        <option value="Tổ chức">Tổ chức</option>
                      </select>
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        value={row.minValue}
                        onChange={(e) =>
                          updateRateField(
                            globalIndex,
                            'minValue',
                            Number(e.target.value),
                          )
                        }
                        className={`${inputClass} w-28 tabular-nums`}
                        style={inputStyle}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        value={row.maxValue}
                        onChange={(e) =>
                          updateRateField(
                            globalIndex,
                            'maxValue',
                            Number(e.target.value),
                          )
                        }
                        className={`${inputClass} w-28 tabular-nums`}
                        style={inputStyle}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        value={row.minAge}
                        onChange={(e) =>
                          updateRateField(
                            globalIndex,
                            'minAge',
                            Number(e.target.value),
                          )
                        }
                        className={`${inputClass} w-14 tabular-nums`}
                        style={inputStyle}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        value={row.maxAge}
                        onChange={(e) =>
                          updateRateField(
                            globalIndex,
                            'maxAge',
                            Number(e.target.value),
                          )
                        }
                        className={`${inputClass} w-14 tabular-nums`}
                        style={inputStyle}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        step="0.01"
                        value={Math.round(row.rate * 10000) / 100}
                        onChange={(e) =>
                          updateRateField(
                            globalIndex,
                            'rate',
                            Number(e.target.value) / 100,
                          )
                        }
                        className={`${inputClass} w-20 tabular-nums font-semibold`}
                        style={inputStyle}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        step="100000"
                        value={row.minFee}
                        onChange={(e) =>
                          updateRateField(
                            globalIndex,
                            'minFee',
                            Number(e.target.value),
                          )
                        }
                        className={`${inputClass} w-28 tabular-nums`}
                        style={inputStyle}
                      />
                    </td>
                    <td className="py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteRateRow(globalIndex)}
                        className="p-1 hover:opacity-80"
                        style={{ color: 'var(--status-danger)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* KHU VỰC 3: DANH MỤC XE */}
      <section
        className="rounded-[var(--radius-md)] border p-5 flex flex-col gap-3"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">
            3. Danh mục xe ({draft.vehicles.length} mẫu xe)
          </h3>
          <input
            value={vehicleSearch}
            onChange={(e) => setVehicleSearch(e.target.value)}
            placeholder="Tìm hãng, dòng, phiên bản..."
            className={`${inputClass} w-64`}
            style={inputStyle}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            value={newVehicle.brand}
            onChange={(e) =>
              setNewVehicle({ ...newVehicle, brand: e.target.value })
            }
            placeholder="Hãng xe (VD: VinFast)"
            className={inputClass}
            style={inputStyle}
          />
          <input
            value={newVehicle.model}
            onChange={(e) =>
              setNewVehicle({ ...newVehicle, model: e.target.value })
            }
            placeholder="Dòng xe (VD: VF7)"
            className={inputClass}
            style={inputStyle}
          />
          <input
            value={newVehicle.version}
            onChange={(e) =>
              setNewVehicle({ ...newVehicle, version: e.target.value })
            }
            placeholder="Phiên bản (VD: Plus)"
            className={inputClass}
            style={inputStyle}
          />
          <button
            type="button"
            onClick={handleAddVehicle}
            className="px-3 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)]"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            + Thêm mẫu xe
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-1">
          {filteredVehicles.map((v, idx) => (
            <span
              key={`${v.brand}-${v.model}-${v.version}-${idx}`}
              className="text-[11px] px-2 py-1 rounded border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <strong>{v.brand}</strong> {v.model} · {v.version}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
