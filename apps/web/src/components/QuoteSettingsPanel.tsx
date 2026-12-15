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
  Pencil,
  Search,
  Upload,
  Link2,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { parseWorkbookToQuoteConfig } from '@/lib/excelQuoteImporter';
import {
  CommissionRow,
  inferInsurerFromPackage,
  QuoteConfigState,
  RateRow,
} from '@/lib/quoteCalculator';
import { useToast } from './Toast';

type SettingsTab = 'commissions' | 'hull_rates' | 'tnds_rates' | 'vehicles';

function formatThousands(val: number | string): string {
  const digits = String(val).replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function parseThousands(formatted: string): number {
  const digits = formatted.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

function formatDisplayLabel(val: string): string {
  return val === 'ALL' ? 'Tất cả' : val;
}

function inferCommissionInsurer(branchName: string): string {
  if (branchName.startsWith('Bảo Minh')) return 'Bảo Minh';
  if (branchName.startsWith('Bảo Việt')) return 'Bảo Việt';
  if (branchName.startsWith('PJICO')) return 'PJICO';
  if (branchName.startsWith('PVI')) return 'PVI';
  if (branchName.startsWith('Hàng Không') || branchName.includes('DBV')) {
    return 'Hàng Không (DBV)';
  }
  if (branchName.startsWith('MIC')) return 'MIC';
  if (branchName.startsWith('AAA')) return 'AAA';
  if (branchName.startsWith('Tasco')) return 'Tasco';
  if (branchName.startsWith('VASS')) return 'VASS';
  return branchName.split(' ')[0].trim();
}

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
  const [activeTab, setActiveTab] = useState<SettingsTab>('commissions');
  const [draft, setDraft] = useState<QuoteConfigState>(config);

  // Confirm Dialog State
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // Import Excel / Google Sheet Modal State
  const [importOpen, setImportOpen] = useState(false);
  const [gsheetUrl, setGsheetUrl] = useState('');
  const [importing, setImporting] = useState(false);

  // ============================================================================
  // TAB 1: CƠ CHẾ HOA HỒNG (Hãng -> Chi nhánh -> Bảng cơ chế)
  // ============================================================================
  const [commEditMode, setCommEditMode] = useState(false);

  const commInsurers = useMemo(() => {
    const set = new Set<string>(draft.insurers);
    for (const c of draft.commissions) {
      set.add(inferCommissionInsurer(c.insurer));
    }
    return Array.from(set);
  }, [draft.insurers, draft.commissions]);

  const [selectedCommInsurer, setSelectedCommInsurer] = useState<string>(
    commInsurers[0] ?? 'PJICO',
  );

  const commBranchesForInsurer = useMemo(() => {
    const set = new Set<string>();
    for (const b of draft.branches) {
      if (b.insurer === selectedCommInsurer) set.add(b.name);
    }
    for (const c of draft.commissions) {
      if (inferCommissionInsurer(c.insurer) === selectedCommInsurer) {
        set.add(c.insurer);
      }
    }
    return Array.from(set);
  }, [draft.branches, draft.commissions, selectedCommInsurer]);

  const [selectedCommBranch, setSelectedCommBranch] = useState<string>('');
  const activeCommBranch = commBranchesForInsurer.includes(selectedCommBranch)
    ? selectedCommBranch
    : commBranchesForInsurer[0] ?? '';

  const commRowsForBranch = useMemo(
    () =>
      draft.commissions
        .map((row, globalIndex) => ({ row, globalIndex }))
        .filter(({ row }) => row.insurer === activeCommBranch),
    [draft.commissions, activeCommBranch],
  );

  const [showAddCommInsurer, setShowAddCommInsurer] = useState(false);
  const [newCommInsurer, setNewCommInsurer] = useState('');
  const [showAddCommBranch, setShowAddCommBranch] = useState(false);
  const [newCommBranch, setNewCommBranch] = useState('');

  // ============================================================================
  // TAB 2: BIỂU PHÍ THÂN VỎ (Giữ nguyên 4 cấp Hãng -> Chi nhánh -> Gói -> Chi tiết)
  // ============================================================================
  const [hullEditMode, setHullEditMode] = useState(false);
  const [selectedInsurer, setSelectedInsurer] = useState<string>(
    config.insurers[0] ?? 'Bảo Minh',
  );
  const [selectedBranch, setSelectedBranch] = useState<string>(
    config.branches.find((b) => b.insurer === (config.insurers[0] ?? 'Bảo Minh'))
      ?.name ?? '',
  );
  const [selectedPackage, setSelectedPackage] = useState<string>('');
  const [newInsurerName, setNewInsurerName] = useState('');
  const [newBranchName, setNewBranchName] = useState('');
  const [newPackageName, setNewPackageName] = useState('');

  const branchesForInsurer = useMemo(
    () => draft.branches.filter((b) => b.insurer === selectedInsurer),
    [draft.branches, selectedInsurer],
  );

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

  // ============================================================================
  // TAB 3: BIỂU PHÍ TNDS
  // ============================================================================
  const [tndsEditMode, setTndsEditMode] = useState(false);
  const [tndsSearch, setTndsSearch] = useState('');
  const [tndsPurposeFilter, setTndsPurposeFilter] = useState('');

  const tndsPurposes = useMemo(
    () => Array.from(new Set(draft.tndsVehicles.map((v) => v.purpose))),
    [draft.tndsVehicles],
  );

  const filteredTndsEntries = useMemo(() => {
    const q = tndsSearch.trim().toLowerCase();
    return draft.tndsVehicles
      .map((row, globalIndex) => ({ row, globalIndex }))
      .filter(({ row }) => {
        if (tndsPurposeFilter && row.purpose !== tndsPurposeFilter) return false;
        if (
          q &&
          !`${row.purpose} ${row.vehicleType}`.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
  }, [draft.tndsVehicles, tndsSearch, tndsPurposeFilter]);

  // ============================================================================
  // TAB 4: DANH MỤC XE (Hãng xe -> Dòng xe -> Phiên bản)
  // ============================================================================
  const [vehicleEditMode, setVehicleEditMode] = useState(false);
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [selectedVehBrand, setSelectedVehBrand] = useState<string>('');
  const [selectedVehModel, setSelectedVehModel] = useState<string>('');
  const [vehiclePage, setVehiclePage] = useState(1);
  const VEHICLES_PER_PAGE = 20;

  const [addVehMode, setAddVehMode] = useState<
    'brand' | 'model' | 'version' | null
  >(null);
  const [newVehForm, setNewVehForm] = useState({
    brand: '',
    model: '',
    version: '',
  });

  const vehicleBrands = useMemo(
    () => Array.from(new Set(draft.vehicles.map((v) => v.brand))).sort(),
    [draft.vehicles],
  );

  const vehicleModels = useMemo(() => {
    if (!selectedVehBrand) return [];
    return Array.from(
      new Set(
        draft.vehicles
          .filter((v) => v.brand === selectedVehBrand)
          .map((v) => v.model),
      ),
    ).sort();
  }, [draft.vehicles, selectedVehBrand]);

  const filteredVehicleEntries = useMemo(() => {
    const q = vehicleSearch.trim().toLowerCase();
    return draft.vehicles
      .map((row, globalIndex) => ({ row, globalIndex }))
      .filter(({ row }) => {
        if (selectedVehBrand && row.brand !== selectedVehBrand) return false;
        if (selectedVehModel && row.model !== selectedVehModel) return false;
        if (
          q &&
          !`${row.brand} ${row.model} ${row.version}`.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
  }, [draft.vehicles, selectedVehBrand, selectedVehModel, vehicleSearch]);

  const totalVehiclePages = Math.max(
    1,
    Math.ceil(filteredVehicleEntries.length / VEHICLES_PER_PAGE),
  );
  const safeVehiclePage = Math.min(vehiclePage, totalVehiclePages);
  const pagedVehicleEntries = filteredVehicleEntries.slice(
    (safeVehiclePage - 1) * VEHICLES_PER_PAGE,
    safeVehiclePage * VEHICLES_PER_PAGE,
  );

  // ============================================================================
  // SHARED SAVE HANDLER
  // ============================================================================
  const handleSaveConfig = async (nextDraft: QuoteConfigState = draft) => {
    const updatedTndsInsurers = nextDraft.tndsInsurers.map((ti) => {
      const matched = nextDraft.commissions.find(
        (c) =>
          c.type === 'TNDS' &&
          c.insurer
            .toLowerCase()
            .includes(ti.insurer.split(' ')[0].toLowerCase()),
      );
      return matched ? { ...ti, commissionRate: matched.rate } : ti;
    });
    await onSave({ ...nextDraft, tndsInsurers: updatedTndsInsurers });
    setCommEditMode(false);
    setHullEditMode(false);
    setTndsEditMode(false);
    setVehicleEditMode(false);
  };

  const handleImportBuffer = async (buffer: ArrayBuffer) => {
    const { config: nextConfig, summary } = parseWorkbookToQuoteConfig(
      buffer,
      draft,
    );
    setDraft(nextConfig);
    await onSave(nextConfig);
    setImportOpen(false);
    setGsheetUrl('');
    showToast(
      `Đã import thành công: ${summary.rates} biểu phí, ${summary.commissions} cơ chế, ${summary.vehicles} mẫu xe`,
    );
  };

  const handleFileImport = async (file: File) => {
    setImporting(true);
    try {
      const buffer = await file.arrayBuffer();
      await handleImportBuffer(buffer);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể đọc file Excel',
        'error',
      );
    } finally {
      setImporting(false);
    }
  };

  const handleGoogleSheetImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gsheetUrl.trim()) return;
    setImporting(true);
    try {
      const res = await apiFetch<{ base64: string }>(
        '/quotes/config/fetch-gsheet',
        {
          method: 'POST',
          body: JSON.stringify({ url: gsheetUrl.trim() }),
        },
      );
      const bin = atob(res.base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      await handleImportBuffer(bytes.buffer);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể tải Google Sheet',
        'error',
      );
    } finally {
      setImporting(false);
    }
  };

  const inputClass =
    'px-2.5 py-1.5 text-xs rounded-[var(--radius-sm)] border outline-none';
  const inputStyle = {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  const TABS: Array<{ key: SettingsTab; label: string }> = [
    { key: 'commissions', label: 'Cơ chế hoa hồng' },
    { key: 'hull_rates', label: 'Biểu phí thân vỏ' },
    { key: 'tnds_rates', label: 'Biểu phí TNDS' },
    { key: 'vehicles', label: 'Danh mục xe' },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* 4 Sub-tabs + Khôi phục mặc định */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className="px-3.5 py-2 text-xs sm:text-sm font-medium rounded-[var(--radius-sm)] border transition-colors"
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border hover:opacity-80"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <Upload className="w-3.5 h-3.5" />
            Import Excel / Google Sheet
          </button>

          <button
            type="button"
            onClick={() =>
              setConfirmState({
              title: 'Khôi phục mặc định',
              message:
                'Bạn có chắc chắn muốn khôi phục toàn bộ cơ chế hoa hồng, biểu phí và danh mục xe về bản gốc Excel?',
              confirmLabel: 'Khôi phục',
              onConfirm: () => {
                onReset();
                setConfirmState(null);
              },
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border hover:opacity-80"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Khôi phục mặc định
        </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: CƠ CHẾ HOA HỒNG                                                */}
      {/* ===================================================================== */}
      {activeTab === 'commissions' && (
        <section
          className="rounded-[var(--radius-md)] border p-5 flex flex-col gap-4"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Cơ chế hoa hồng</h2>
              <p
                className="text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                Hãng bảo hiểm → Chi nhánh → Chi tiết cơ chế hoa hồng
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!commEditMode ? (
                <button
                  type="button"
                  onClick={() => setCommEditMode(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Chỉnh sửa
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setCommEditMode(false)}
                    className="px-3 py-1.5 text-xs rounded-[var(--radius-sm)] border"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveConfig()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)] disabled:opacity-60"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* 2 Dropdowns: Hãng bảo hiểm & Chi nhánh */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium">Hãng bảo hiểm</label>
                <button
                  type="button"
                  onClick={() => setShowAddCommInsurer((v) => !v)}
                  className="text-[11px] font-medium"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  + Thêm hãng bảo hiểm
                </button>
              </div>
              <select
                value={selectedCommInsurer}
                onChange={(e) => {
                  setSelectedCommInsurer(e.target.value);
                  setSelectedCommBranch('');
                }}
                className={`${inputClass} w-full`}
                style={inputStyle}
              >
                {commInsurers.map((ins) => (
                  <option key={ins} value={ins}>
                    {ins}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium">Chi nhánh</label>
                <button
                  type="button"
                  onClick={() => setShowAddCommBranch((v) => !v)}
                  className="text-[11px] font-medium"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  + Thêm chi nhánh
                </button>
              </div>
              <select
                value={activeCommBranch}
                onChange={(e) => setSelectedCommBranch(e.target.value)}
                className={`${inputClass} w-full`}
                style={inputStyle}
              >
                {commBranchesForInsurer.map((br) => (
                  <option key={br} value={br}>
                    {br}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick-add Hãng bảo hiểm */}
          {showAddCommInsurer && (
            <div
              className="flex flex-wrap gap-2 p-3 rounded-[var(--radius-sm)] border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <input
                value={newCommInsurer}
                onChange={(e) => setNewCommInsurer(e.target.value)}
                placeholder="Tên hãng bảo hiểm mới (VD: BSH)..."
                className={`${inputClass} flex-1 min-w-[200px]`}
                style={inputStyle}
              />
              <button
                type="button"
                onClick={() => {
                  const name = newCommInsurer.trim();
                  if (!name) return;
                  const defBranch = `${name} (Mặc định)`;
                  setDraft((prev) => ({
                    ...prev,
                    insurers: prev.insurers.includes(name)
                      ? prev.insurers
                      : [...prev.insurers, name],
                    branches: prev.branches.some(
                      (b) => b.insurer === name && b.name === defBranch,
                    )
                      ? prev.branches
                      : [...prev.branches, { insurer: name, name: defBranch }],
                    commissions: [
                      ...prev.commissions,
                      {
                        insurer: defBranch,
                        type: 'Vật chất',
                        category: 'Xe chở người / Xe thường',
                        valueCondition: 'Không phân giá trị xe',
                        rate: 0.16,
                        note: '',
                      },
                    ],
                  }));
                  setSelectedCommInsurer(name);
                  setSelectedCommBranch(defBranch);
                  setNewCommInsurer('');
                  setShowAddCommInsurer(false);
                  setCommEditMode(true);
                  showToast(`Đã thêm hãng ${name}`);
                }}
                className="px-3 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Thêm hãng
              </button>
            </div>
          )}

          {/* Quick-add Chi nhánh */}
          {showAddCommBranch && (
            <div
              className="flex flex-wrap gap-2 p-3 rounded-[var(--radius-sm)] border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <input
                value={newCommBranch}
                onChange={(e) => setNewCommBranch(e.target.value)}
                placeholder={`Tên chi nhánh mới thuộc ${selectedCommInsurer}...`}
                className={`${inputClass} flex-1 min-w-[200px]`}
                style={inputStyle}
              />
              <button
                type="button"
                onClick={() => {
                  const name = newCommBranch.trim();
                  if (!name) return;
                  const fullBranch = name
                    .toLowerCase()
                    .startsWith(selectedCommInsurer.toLowerCase())
                    ? name
                    : `${selectedCommInsurer} ${name}`;
                  setDraft((prev) => ({
                    ...prev,
                    branches: prev.branches.some(
                      (b) =>
                        b.insurer === selectedCommInsurer &&
                        b.name === fullBranch,
                    )
                      ? prev.branches
                      : [
                          ...prev.branches,
                          { insurer: selectedCommInsurer, name: fullBranch },
                        ],
                    commissions: [
                      ...prev.commissions,
                      {
                        insurer: fullBranch,
                        type: 'Vật chất',
                        category: 'Xe chở người / Xe thường',
                        valueCondition: 'Không phân giá trị xe',
                        rate: 0.16,
                        note: '',
                      },
                    ],
                  }));
                  setSelectedCommBranch(fullBranch);
                  setNewCommBranch('');
                  setShowAddCommBranch(false);
                  setCommEditMode(true);
                  showToast(`Đã thêm chi nhánh ${fullBranch}`);
                }}
                className="px-3 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Thêm chi nhánh
              </button>
            </div>
          )}

          {/* Bảng cơ chế hoa hồng 6 cột */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">
              Danh sách điều kiện cơ chế ({commRowsForBranch.length} dòng)
            </span>
            {commEditMode && activeCommBranch && (
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    commissions: [
                      ...prev.commissions,
                      {
                        insurer: activeCommBranch,
                        type: 'Vật chất',
                        category: 'Xe chở người / Xe thường',
                        valueCondition: 'Không phân giá trị xe',
                        rate: 0.16,
                        note: '',
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded border"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm điều kiện cơ chế
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr
                  className="border-b"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <th className="py-2.5 px-3">Nghiệp vụ</th>
                  <th className="py-2.5 px-3">Phân loại xe</th>
                  <th className="py-2.5 px-3">Điều kiện giá trị xe</th>
                  <th className="py-2.5 px-3">Hoa hồng (%)</th>
                  <th className="py-2.5 px-3">Ghi chú</th>
                  <th className="py-2.5 px-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {commRowsForBranch.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Chi nhánh này chưa có điều kiện cơ chế nào. Bấm Chỉnh sửa
                      để thêm mới.
                    </td>
                  </tr>
                ) : (
                  commRowsForBranch.map(({ row, globalIndex }) => (
                    <tr
                      key={globalIndex}
                      className="border-b last:border-b-0"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <td className="py-2 px-3">
                        {commEditMode ? (
                          <select
                            value={row.type}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                commissions: prev.commissions.map((c, i) =>
                                  i === globalIndex
                                    ? { ...c, type: e.target.value }
                                    : c,
                                ),
                              }))
                            }
                            className={inputClass}
                            style={inputStyle}
                          >
                            <option value="Vật chất">Vật chất</option>
                            <option value="TNDS">TNDS</option>
                          </select>
                        ) : (
                          <span className="font-medium">{row.type}</span>
                        )}
                      </td>
                      <td className="py-2 px-3">
                        {commEditMode ? (
                          <input
                            value={row.category}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                commissions: prev.commissions.map((c, i) =>
                                  i === globalIndex
                                    ? { ...c, category: e.target.value }
                                    : c,
                                ),
                              }))
                            }
                            className={`${inputClass} w-44`}
                            style={inputStyle}
                          />
                        ) : (
                          formatDisplayLabel(row.category)
                        )}
                      </td>
                      <td className="py-2 px-3">
                        {commEditMode ? (
                          <input
                            value={row.valueCondition}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                commissions: prev.commissions.map((c, i) =>
                                  i === globalIndex
                                    ? { ...c, valueCondition: e.target.value }
                                    : c,
                                ),
                              }))
                            }
                            className={`${inputClass} w-40`}
                            style={inputStyle}
                          />
                        ) : (
                          formatDisplayLabel(
                            row.valueCondition.replace(/GTX/g, 'Giá trị xe'),
                          )
                        )}
                      </td>
                      <td className="py-2 px-3 tabular-nums font-semibold">
                        {commEditMode ? (
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            max={100}
                            value={Math.round(row.rate * 1000) / 10}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                commissions: prev.commissions.map((c, i) =>
                                  i === globalIndex
                                    ? {
                                        ...c,
                                        rate: Number(e.target.value) / 100,
                                      }
                                    : c,
                                ),
                              }))
                            }
                            className={`${inputClass} w-20 tabular-nums`}
                            style={inputStyle}
                          />
                        ) : (
                          `${Math.round(row.rate * 1000) / 10}%`
                        )}
                      </td>
                      <td className="py-2 px-3">
                        {commEditMode ? (
                          <input
                            value={row.note}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                commissions: prev.commissions.map((c, i) =>
                                  i === globalIndex
                                    ? { ...c, note: e.target.value }
                                    : c,
                                ),
                              }))
                            }
                            className={`${inputClass} w-44`}
                            style={inputStyle}
                          />
                        ) : (
                          <span style={{ color: 'var(--text-secondary)' }}>
                            {row.note.replace(/GTX/g, 'Giá trị xe') || '—'}
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: 'Xóa điều kiện cơ chế',
                              message: `Xóa dòng cơ chế "${row.type} - ${row.category}"?`,
                              confirmLabel: 'Xóa',
                              onConfirm: () => {
                                setDraft((prev) => ({
                                  ...prev,
                                  commissions: prev.commissions.filter(
                                    (_, i) => i !== globalIndex,
                                  ),
                                }));
                                setConfirmState(null);
                              },
                            })
                          }
                          className="p-1 hover:opacity-80"
                          style={{ color: 'var(--status-danger)' }}
                          title="Xóa dòng"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: BIỂU PHÍ THÂN VỎ (Giữ nguyên cây 4 cấp)                        */}
      {/* ===================================================================== */}
      {activeTab === 'hull_rates' && (
        <section
          className="rounded-[var(--radius-md)] border p-5 flex flex-col gap-4"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">
                Biểu phí thân vỏ (Hãng → Chi nhánh → Gói xe → Chi tiết)
              </h2>
              <p
                className="text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                Chọn từng cấp để xem và chỉnh sửa chi tiết đúng loại xe cần đổi
              </p>
            </div>

            <div className="flex items-center gap-2">
              {!hullEditMode ? (
                <button
                  type="button"
                  onClick={() => setHullEditMode(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Chỉnh sửa
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setHullEditMode(false)}
                    className="px-3 py-1.5 text-xs rounded-[var(--radius-sm)] border"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveConfig()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)] disabled:opacity-60"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </>
              )}
            </div>
          </div>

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
                      onClick={() => {
                        setSelectedInsurer(ins);
                        const firstBr =
                          draft.branches.find((b) => b.insurer === ins)?.name ??
                          '';
                        setSelectedBranch(firstBr);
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
                  placeholder="Tên hãng mới..."
                  className={`${inputClass} flex-1`}
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => {
                    const name = newInsurerName.trim();
                    if (!name) return;
                    if (draft.insurers.includes(name)) {
                      showToast('Hãng này đã tồn tại', 'error');
                      return;
                    }
                    const defBranch = `${name} (Mặc định)`;
                    setDraft((prev) => ({
                      ...prev,
                      insurers: [...prev.insurers, name],
                      branches: [
                        ...prev.branches,
                        { insurer: name, name: defBranch },
                      ],
                      rates: [
                        ...prev.rates,
                        {
                          insurer: name,
                          branch: defBranch,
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
                        },
                      ],
                    }));
                    setSelectedInsurer(name);
                    setSelectedBranch(defBranch);
                    setSelectedPackage(name);
                    setNewInsurerName('');
                    showToast(`Đã thêm hãng ${name}`);
                  }}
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
                  onClick={() => {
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
                    const baseRates = draft.rates.filter((r) => {
                      const ins =
                        r.insurer ?? inferInsurerFromPackage(r.package);
                      return ins === selectedInsurer && !r.branch;
                    });
                    const cloned = baseRates.map((r) => ({
                      ...r,
                      insurer: selectedInsurer,
                      branch: name,
                    }));
                    setDraft((prev) => ({
                      ...prev,
                      branches: [
                        ...prev.branches,
                        { insurer: selectedInsurer, name },
                      ],
                      rates: [...prev.rates, ...cloned],
                    }));
                    setSelectedBranch(name);
                    setNewBranchName('');
                    showToast(`Đã thêm chi nhánh ${name}`);
                  }}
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
                  onClick={() => {
                    const pkgName = newPackageName.trim();
                    if (!pkgName) return;
                    const fullPkg = pkgName.startsWith(selectedInsurer)
                      ? pkgName
                      : `${selectedInsurer} - ${pkgName}`;
                    setDraft((prev) => ({
                      ...prev,
                      rates: [
                        ...ensureBranchRowsCloned(
                          prev.rates,
                          selectedInsurer,
                          selectedBranch,
                        ),
                        {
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
                        },
                      ],
                    }));
                    setSelectedPackage(fullPkg);
                    setNewPackageName('');
                    showToast(`Đã thêm gói ${fullPkg}`);
                  }}
                  className="px-2.5 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)]"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  + Thêm
                </button>
              </div>
            </div>
          </div>

          {/* Chi tiết bảng phí của gói đang chọn */}
          <div
            className="rounded-[var(--radius-sm)] border p-4 flex flex-col gap-3"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold">
                Chi tiết biểu phí:{' '}
                <span style={{ color: 'var(--accent-primary)' }}>
                  {selectedBranch}
                </span>{' '}
                → <span>{activePackage || '—'}</span> (
                {packageRateEntries.length} dòng)
              </div>
              {hullEditMode && activePackage && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      rates: [
                        ...ensureBranchRowsCloned(
                          prev.rates,
                          selectedInsurer,
                          selectedBranch,
                        ),
                        {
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
                        },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded border"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm dòng mức phí
                </button>
              )}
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
                    <th className="py-2 pr-2">Giá trị xe từ</th>
                    <th className="py-2 pr-2">Giá trị xe đến</th>
                    <th className="py-2 pr-2">Tuổi từ</th>
                    <th className="py-2 pr-2">Tuổi đến</th>
                    <th className="py-2 pr-2">Tỷ lệ (%)</th>
                    <th className="py-2 pr-2">Phí tối thiểu (VNĐ)</th>
                    <th className="py-2 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {packageRateEntries.map(({ row, globalIndex }) => {
                    const updateField = (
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
                            nextRates[clonedIdx] = {
                              ...nextRates[clonedIdx],
                              [field]: value,
                            };
                          }
                          return { ...prev, rates: nextRates };
                        }
                        nextRates[globalIndex] = { ...target, [field]: value };
                        return { ...prev, rates: nextRates };
                      });
                    };

                    return (
                      <tr
                        key={globalIndex}
                        className="border-b last:border-b-0"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <td className="py-1.5 pr-2">
                          {hullEditMode ? (
                            <select
                              value={row.plate}
                              onChange={(e) =>
                                updateField('plate', e.target.value)
                              }
                              className={inputClass}
                              style={inputStyle}
                            >
                              <option value="Trắng">Trắng</option>
                              <option value="Vàng">Vàng</option>
                            </select>
                          ) : (
                            row.plate
                          )}
                        </td>
                        <td className="py-1.5 pr-2">
                          {hullEditMode ? (
                            <select
                              value={row.customerType}
                              onChange={(e) =>
                                updateField('customerType', e.target.value)
                              }
                              className={inputClass}
                              style={inputStyle}
                            >
                              <option value="ALL">Tất cả</option>
                              <option value="Cá nhân">Cá nhân</option>
                              <option value="Tổ chức">Tổ chức</option>
                            </select>
                          ) : (
                            formatDisplayLabel(row.customerType)
                          )}
                        </td>
                        <td className="py-1.5 pr-2 tabular-nums">
                          {hullEditMode ? (
                            <input
                              type="text"
                              inputMode="numeric"
                              value={formatThousands(row.minValue)}
                              onChange={(e) =>
                                updateField(
                                  'minValue',
                                  parseThousands(e.target.value),
                                )
                              }
                              className={`${inputClass} w-28 tabular-nums`}
                              style={inputStyle}
                            />
                          ) : (
                            formatThousands(row.minValue) || '0'
                          )}
                        </td>
                        <td className="py-1.5 pr-2 tabular-nums">
                          {hullEditMode ? (
                            <input
                              type="text"
                              inputMode="numeric"
                              value={formatThousands(row.maxValue)}
                              onChange={(e) =>
                                updateField(
                                  'maxValue',
                                  parseThousands(e.target.value),
                                )
                              }
                              className={`${inputClass} w-32 tabular-nums`}
                              style={inputStyle}
                            />
                          ) : (
                            formatThousands(row.maxValue)
                          )}
                        </td>
                        <td className="py-1.5 pr-2 tabular-nums">
                          {hullEditMode ? (
                            <input
                              type="number"
                              value={row.minAge}
                              onChange={(e) =>
                                updateField('minAge', Number(e.target.value))
                              }
                              className={`${inputClass} w-14 tabular-nums`}
                              style={inputStyle}
                            />
                          ) : (
                            row.minAge
                          )}
                        </td>
                        <td className="py-1.5 pr-2 tabular-nums">
                          {hullEditMode ? (
                            <input
                              type="number"
                              value={row.maxAge}
                              onChange={(e) =>
                                updateField('maxAge', Number(e.target.value))
                              }
                              className={`${inputClass} w-14 tabular-nums`}
                              style={inputStyle}
                            />
                          ) : (
                            row.maxAge
                          )}
                        </td>
                        <td className="py-1.5 pr-2 tabular-nums font-semibold">
                          {hullEditMode ? (
                            <input
                              type="number"
                              step="0.01"
                              value={Math.round(row.rate * 10000) / 100}
                              onChange={(e) =>
                                updateField(
                                  'rate',
                                  Number(e.target.value) / 100,
                                )
                              }
                              className={`${inputClass} w-20 tabular-nums`}
                              style={inputStyle}
                            />
                          ) : (
                            `${Math.round(row.rate * 10000) / 100}%`
                          )}
                        </td>
                        <td className="py-1.5 pr-2 tabular-nums">
                          {hullEditMode ? (
                            <input
                              type="text"
                              inputMode="numeric"
                              value={formatThousands(row.minFee)}
                              onChange={(e) =>
                                updateField(
                                  'minFee',
                                  parseThousands(e.target.value),
                                )
                              }
                              className={`${inputClass} w-28 tabular-nums`}
                              style={inputStyle}
                            />
                          ) : (
                            formatThousands(row.minFee) || '0'
                          )}
                        </td>
                        <td className="py-1.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: 'Xóa dòng biểu phí',
                                message: `Xóa dòng biểu phí "${row.plate} (${row.minAge}-${row.maxAge} tuổi)"?`,
                                confirmLabel: 'Xóa',
                                onConfirm: () => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    rates: prev.rates.filter(
                                      (_, idx) => idx !== globalIndex,
                                    ),
                                  }));
                                  setConfirmState(null);
                                },
                              })
                            }
                            className="p-1 hover:opacity-80"
                            style={{ color: 'var(--status-danger)' }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: BIỂU PHÍ TNDS                                                  */}
      {/* ===================================================================== */}
      {activeTab === 'tnds_rates' && (
        <section
          className="rounded-[var(--radius-md)] border p-5 flex flex-col gap-4"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">
                Biểu phí TNDS Bắt buộc (NĐ 67/2023/NĐ-CP)
              </h2>
              <p
                className="text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                Quản lý danh sách mức phí niêm yết theo loại phương tiện ({draft.tndsVehicles.length} nhóm)
              </p>
            </div>

            <div className="flex items-center gap-2">
              {!tndsEditMode ? (
                <button
                  type="button"
                  onClick={() => setTndsEditMode(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Chỉnh sửa
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setTndsEditMode(false)}
                    className="px-3 py-1.5 text-xs rounded-[var(--radius-sm)] border"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveConfig()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)] disabled:opacity-60"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                value={tndsSearch}
                onChange={(e) => setTndsSearch(e.target.value)}
                placeholder="Tìm loại phương tiện hoặc số chỗ..."
                className={`${inputClass} w-full pl-8`}
                style={inputStyle}
              />
            </div>

            <select
              value={tndsPurposeFilter}
              onChange={(e) => setTndsPurposeFilter(e.target.value)}
              className={inputClass}
              style={inputStyle}
            >
              <option value="">Tất cả mục đích sử dụng</option>
              {tndsPurposes.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr
                  className="border-b"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <th className="py-2.5 px-3">Mục đích sử dụng</th>
                  <th className="py-2.5 px-3">Loại phương tiện / Số chỗ</th>
                  <th className="py-2.5 px-3 text-right">
                    Phí niêm yết (VNĐ)
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredTndsEntries.map(({ row, globalIndex }) => (
                  <tr
                    key={globalIndex}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <td className="py-2 px-3">{row.purpose}</td>
                    <td className="py-2 px-3 font-medium">{row.vehicleType}</td>
                    <td className="py-2 px-3 text-right tabular-nums font-semibold">
                      {tndsEditMode ? (
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatThousands(row.listedFee)}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              tndsVehicles: prev.tndsVehicles.map((tv, i) =>
                                i === globalIndex
                                  ? {
                                      ...tv,
                                      listedFee: parseThousands(e.target.value),
                                    }
                                  : tv,
                              ),
                            }))
                          }
                          className={`${inputClass} w-32 text-right tabular-nums`}
                          style={inputStyle}
                        />
                      ) : (
                        `${formatThousands(row.listedFee)} đ`
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: DANH MỤC XE (Hãng xe -> Dòng xe -> Bảng Phiên bản)             */}
      {/* ===================================================================== */}
      {activeTab === 'vehicles' && (
        <section
          className="rounded-[var(--radius-md)] border p-5 flex flex-col gap-4"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">
                Danh mục xe ({draft.vehicles.length} mẫu xe)
              </h2>
              <p
                className="text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                Hãng xe → Dòng xe → Phiên bản
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!vehicleEditMode ? (
                <button
                  type="button"
                  onClick={() => setVehicleEditMode(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Chỉnh sửa
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setVehicleEditMode(false)}
                    className="px-3 py-1.5 text-xs rounded-[var(--radius-sm)] border"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveConfig()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)] disabled:opacity-60"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Search + Dropdowns + Add buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs mb-1">Tìm kiếm xe</label>
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  value={vehicleSearch}
                  onChange={(e) => {
                    setVehicleSearch(e.target.value);
                    setVehiclePage(1);
                  }}
                  placeholder="Tìm hãng xe, dòng xe, phiên bản..."
                  className={`${inputClass} w-full pl-8`}
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs">Hãng xe</label>
                <button
                  type="button"
                  onClick={() => {
                    setAddVehMode(addVehMode === 'brand' ? null : 'brand');
                    setNewVehForm({ brand: '', model: '', version: '' });
                  }}
                  className="text-[11px] font-medium"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  + Thêm hãng xe
                </button>
              </div>
              <select
                value={selectedVehBrand}
                onChange={(e) => {
                  setSelectedVehBrand(e.target.value);
                  setSelectedVehModel('');
                  setVehiclePage(1);
                }}
                className={`${inputClass} w-full`}
                style={inputStyle}
              >
                <option value="">Tất cả hãng xe</option>
                {vehicleBrands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs">Dòng xe</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAddVehMode(addVehMode === 'model' ? null : 'model');
                      setNewVehForm({
                        brand: selectedVehBrand || vehicleBrands[0] || '',
                        model: '',
                        version: '',
                      });
                    }}
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    + Thêm dòng
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddVehMode(
                        addVehMode === 'version' ? null : 'version',
                      );
                      setNewVehForm({
                        brand: selectedVehBrand || vehicleBrands[0] || '',
                        model: selectedVehModel || vehicleModels[0] || '',
                        version: '',
                      });
                    }}
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    + Thêm phiên bản
                  </button>
                </div>
              </div>
              <select
                disabled={!selectedVehBrand}
                value={selectedVehModel}
                onChange={(e) => {
                  setSelectedVehModel(e.target.value);
                  setVehiclePage(1);
                }}
                className={`${inputClass} w-full disabled:opacity-50`}
                style={inputStyle}
              >
                <option value="">Tất cả dòng xe</option>
                {vehicleModels.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Add Brand / Model / Version form */}
          {addVehMode && (
            <div
              className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-3 rounded-[var(--radius-sm)] border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <input
                value={newVehForm.brand}
                onChange={(e) =>
                  setNewVehForm({ ...newVehForm, brand: e.target.value })
                }
                placeholder="Hãng xe *"
                className={inputClass}
                style={inputStyle}
              />
              <input
                value={newVehForm.model}
                onChange={(e) =>
                  setNewVehForm({ ...newVehForm, model: e.target.value })
                }
                placeholder="Dòng xe *"
                className={inputClass}
                style={inputStyle}
              />
              <input
                value={newVehForm.version}
                onChange={(e) =>
                  setNewVehForm({ ...newVehForm, version: e.target.value })
                }
                placeholder="Phiên bản (VD: Tiêu chuẩn)"
                className={inputClass}
                style={inputStyle}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!newVehForm.brand.trim() || !newVehForm.model.trim()) {
                      showToast('Vui lòng nhập Hãng xe và Dòng xe', 'error');
                      return;
                    }
                    const item = {
                      brand: newVehForm.brand.trim(),
                      model: newVehForm.model.trim(),
                      version: newVehForm.version.trim() || 'Tiêu chuẩn',
                    };
                    setDraft((prev) => ({
                      ...prev,
                      vehicles: [item, ...prev.vehicles],
                    }));
                    setSelectedVehBrand(item.brand);
                    setSelectedVehModel(item.model);
                    setAddVehMode(null);
                    setVehicleEditMode(true);
                    showToast('Đã thêm mẫu xe mới (nhớ bấm Lưu thay đổi)');
                  }}
                  className="flex-1 px-3 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)]"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Thêm
                </button>
                <button
                  type="button"
                  onClick={() => setAddVehMode(null)}
                  className="px-3 py-1.5 text-xs rounded-[var(--radius-sm)] border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Hủy
                </button>
              </div>
            </div>
          )}

          {/* Bảng danh mục xe 4 cột */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr
                  className="border-b"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <th className="py-2.5 px-3">Hãng xe</th>
                  <th className="py-2.5 px-3">Dòng xe</th>
                  <th className="py-2.5 px-3">Phiên bản</th>
                  <th className="py-2.5 px-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {pagedVehicleEntries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 text-center"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Không tìm thấy mẫu xe phù hợp.
                    </td>
                  </tr>
                ) : (
                  pagedVehicleEntries.map(({ row, globalIndex }) => (
                    <tr
                      key={globalIndex}
                      className="border-b last:border-b-0"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <td className="py-2 px-3 font-medium">
                        {vehicleEditMode ? (
                          <input
                            value={row.brand}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                vehicles: prev.vehicles.map((v, i) =>
                                  i === globalIndex
                                    ? { ...v, brand: e.target.value }
                                    : v,
                                ),
                              }))
                            }
                            className={inputClass}
                            style={inputStyle}
                          />
                        ) : (
                          row.brand
                        )}
                      </td>
                      <td className="py-2 px-3">
                        {vehicleEditMode ? (
                          <input
                            value={row.model}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                vehicles: prev.vehicles.map((v, i) =>
                                  i === globalIndex
                                    ? { ...v, model: e.target.value }
                                    : v,
                                ),
                              }))
                            }
                            className={inputClass}
                            style={inputStyle}
                          />
                        ) : (
                          row.model
                        )}
                      </td>
                      <td className="py-2 px-3">
                        {vehicleEditMode ? (
                          <input
                            value={row.version}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                vehicles: prev.vehicles.map((v, i) =>
                                  i === globalIndex
                                    ? { ...v, version: e.target.value }
                                    : v,
                                ),
                              }))
                            }
                            className={`${inputClass} w-52`}
                            style={inputStyle}
                          />
                        ) : (
                          row.version
                        )}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: 'Xóa mẫu xe',
                              message: `Xóa mẫu xe "${row.brand} ${row.model} - ${row.version}"?`,
                              confirmLabel: 'Xóa',
                              onConfirm: () => {
                                setDraft((prev) => ({
                                  ...prev,
                                  vehicles: prev.vehicles.filter(
                                    (_, i) => i !== globalIndex,
                                  ),
                                }));
                                setConfirmState(null);
                              },
                            })
                          }
                          className="p-1 hover:opacity-80"
                          style={{ color: 'var(--status-danger)' }}
                          title="Xóa mẫu xe"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalVehiclePages > 1 && (
            <div className="flex items-center justify-between text-xs pt-1">
              <span style={{ color: 'var(--text-muted)' }}>
                Hiển thị {pagedVehicleEntries.length} /{' '}
                {filteredVehicleEntries.length} mẫu xe (Trang {safeVehiclePage}/
                {totalVehiclePages})
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={safeVehiclePage <= 1}
                  onClick={() => setVehiclePage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded border disabled:opacity-40"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={safeVehiclePage >= totalVehiclePages}
                  onClick={() =>
                    setVehiclePage((p) => Math.min(totalVehiclePages, p + 1))
                  }
                  className="px-2.5 py-1 rounded border disabled:opacity-40"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Import Excel / Google Sheet Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div
            className="w-full max-w-md rounded-[var(--radius-md)] border p-5 flex flex-col gap-4"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">
                Import Excel (.xlsx) hoặc Google Sheet
              </h4>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="p-1 rounded hover:opacity-80"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileImport(file);
              }}
              className="rounded-[var(--radius-sm)] border border-dashed p-5 text-center flex flex-col items-center gap-2"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Upload
                className="w-6 h-6"
                style={{ color: 'var(--accent-primary)' }}
              />
              <p className="text-xs font-medium">
                Kéo thả file <code>.xlsx</code> vào đây hoặc chọn file
              </p>
              <label
                className="mt-1 px-3 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)] cursor-pointer"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {importing ? 'Đang xử lý...' : 'Chọn file .xlsx'}
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  disabled={importing}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileImport(file);
                  }}
                />
              </label>
            </div>

            <form
              onSubmit={handleGoogleSheetImport}
              className="flex flex-col gap-2 pt-2 border-t"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <label className="text-xs font-medium flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5" />
                Hoặc dán link Google Sheet (chia sẻ công khai)
              </label>
              <div className="flex gap-2">
                <input
                  value={gsheetUrl}
                  onChange={(e) => setGsheetUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className={`${inputClass} flex-1`}
                  style={inputStyle}
                />
                <button
                  type="submit"
                  disabled={importing || !gsheetUrl.trim()}
                  className="px-3 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)] disabled:opacity-50"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Nạp
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Dialog Modal */}
      {confirmState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div
            className="w-full max-w-sm rounded-[var(--radius-md)] border p-5 flex flex-col gap-4"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <h4 className="text-sm font-semibold">{confirmState.title}</h4>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {confirmState.message}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="px-3 py-1.5 text-xs rounded-[var(--radius-sm)] border"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={confirmState.onConfirm}
                className="px-3 py-1.5 text-xs font-medium text-white rounded-[var(--radius-sm)]"
                style={{ backgroundColor: 'var(--status-danger)' }}
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
