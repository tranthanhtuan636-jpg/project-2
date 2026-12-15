import * as XLSX from 'xlsx';
import {
  CommissionRow,
  inferInsurerFromPackage,
  QuoteConfigState,
  RateRow,
  TndsVehicleRow,
  VehicleCatalogItem,
} from './quoteCalculator';

export function parseWorkbookToQuoteConfig(
  buffer: ArrayBuffer,
  fallback: QuoteConfigState,
): {
  config: QuoteConfigState;
  summary: { rates: number; commissions: number; vehicles: number; tnds: number };
} {
  const wb = XLSX.read(buffer, { type: 'array' });

  // 1. (Tiến) BIỂU PHÍ
  let rates = fallback.rates;
  const bpSheetName = wb.SheetNames.find((n) =>
    n.toLowerCase().includes('biểu phí'),
  );
  if (bpSheetName) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(
      wb.Sheets[bpSheetName],
      { header: 1 },
    );
    const parsedRates: RateRow[] = [];
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || !r[0]) continue;
      const pkg = String(r[0]).trim();
      parsedRates.push({
        insurer: inferInsurerFromPackage(pkg),
        package: pkg,
        plate: String(r[1] ?? '').trim(),
        customerType: String(r[2] ?? 'ALL').trim(),
        pviStatus: String(r[3] ?? 'ALL').trim(),
        minValue: Number(r[4] ?? 0),
        maxValue: Number(r[5] ?? 0),
        minAge: Number(r[6] ?? 0),
        maxAge: Number(r[7] ?? 0),
        rate: Number(r[8] ?? 0),
        minFee: Number(r[9] ?? 0),
        note: String(r[10] ?? '').trim(),
      });
    }
    if (parsedRates.length > 0) rates = parsedRates;
  }

  // 2. (Tiến) Cơ chế 2026
  let commissions = fallback.commissions;
  const ccSheetName = wb.SheetNames.find((n) =>
    n.toLowerCase().includes('cơ chế'),
  );
  if (ccSheetName) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(
      wb.Sheets[ccSheetName],
      { header: 1 },
    );
    const parsedComm: CommissionRow[] = [];
    for (let i = 3; i < rows.length; i++) {
      const r = rows[i];
      if (!r || !r[2]) continue;
      parsedComm.push({
        insurer: String(r[2]).trim(),
        type: String(r[3] ?? '').trim(),
        category: String(r[4] ?? '').trim(),
        valueCondition: String(r[5] ?? '').trim(),
        rate: Number(r[6] ?? 0),
        note: String(r[7] ?? '').trim(),
      });
    }
    if (parsedComm.length > 0) commissions = parsedComm;
  }

  // 3. Danh mục xe
  let vehicles = fallback.vehicles;
  const dmSheetName = wb.SheetNames.find((n) =>
    n.toLowerCase().includes('danh mục xe'),
  );
  if (dmSheetName) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(
      wb.Sheets[dmSheetName],
      { header: 1 },
    );
    const parsedVeh: VehicleCatalogItem[] = [];
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || !r[0]) continue;
      parsedVeh.push({
        brand: String(r[0]).trim(),
        model: String(r[1] ?? '').trim(),
        version: String(r[2] ?? '').trim(),
      });
    }
    if (parsedVeh.length > 0) vehicles = parsedVeh;
  }

  // 4. TNDS (K2:M31 -> col indices 10, 11, 12)
  let tndsVehicles = fallback.tndsVehicles;
  const tndsSheetName = wb.SheetNames.find(
    (n) => n.trim().toLowerCase() === 'tnds',
  );
  if (tndsSheetName) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(
      wb.Sheets[tndsSheetName],
      { header: 1 },
    );
    const parsedTnds: TndsVehicleRow[] = [];
    for (let i = 1; i < Math.min(rows.length, 32); i++) {
      const r = rows[i];
      if (!r || !r[11] || r[12] === undefined || r[12] === null) continue;
      parsedTnds.push({
        purpose: String(r[10] ?? '').trim(),
        vehicleType: String(r[11]).trim(),
        listedFee: Number(r[12]),
      });
    }
    if (parsedTnds.length > 0) tndsVehicles = parsedTnds;
  }

  // Sync insurers & TNDS commission rates
  const insurerSet = new Set(fallback.insurers);
  for (const r of rates) {
    if (r.insurer) insurerSet.add(r.insurer);
  }
  const tndsInsurers = fallback.tndsInsurers.map((ti) => {
    const matched = commissions.find(
      (c) =>
        c.type === 'TNDS' &&
        c.insurer
          .toLowerCase()
          .includes(ti.insurer.split(' ')[0].toLowerCase()),
    );
    return matched ? { ...ti, commissionRate: matched.rate } : ti;
  });

  return {
    config: {
      insurers: Array.from(insurerSet),
      branches: fallback.branches,
      rates,
      commissions,
      vehicles,
      tndsVehicles,
      tndsInsurers,
    },
    summary: {
      rates: rates.length,
      commissions: commissions.length,
      vehicles: vehicles.length,
      tnds: tndsVehicles.length,
    },
  };
}
