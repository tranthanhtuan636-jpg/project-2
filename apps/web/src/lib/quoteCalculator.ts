import quoteData from '@/data/quote-data.json';

export interface VehicleCatalogItem {
  brand: string;
  model: string;
  version: string;
}

export type PlateColor = 'Trắng' | 'Vàng';
export type VehicleCategory =
  | 'Xe chở người dưới 9 chỗ'
  | 'Xe bán tải (Pickup)'
  | 'Xe tải chở hàng'
  | 'Xe đầu kéo'
  | 'Rơ moóc'
  | 'Xe từ 9 chỗ trở lên';

export type EngineCategory =
  | 'Xe xăng'
  | 'Xe điện (khác)'
  | 'VinFast VF3 / Minio Green'
  | 'VinFast VF5 / Herio Green'
  | 'VinFast VF6 / VF7 / e34 / Limo / Nerio'
  | 'VinFast VF8 / VF9';

export type SeatAddonType = '4c' | '7c';

export interface HullQuoteInput {
  brand: string;
  model: string;
  version: string;
  vehicleValue: number;
  firstRegYear: number;
  plate: PlateColor;
  insurerFilter: 'Tất cả' | 'Bảo Minh' | 'PVI' | 'PJICO' | 'Bảo Việt';
  baoVietCustomerType: 'Cá nhân' | 'Tổ chức';
  pviStatus: 'Tổn thất ≤55%' | 'Tham gia lần đầu / tổn thất >55%';
  vehicleCategory: VehicleCategory;
  engineCategory: EngineCategory;
  isTechCar?: boolean;
  enableShip: boolean;
  shipFee: number;
  desiredProfit: number;
  seatType: SeatAddonType;
}

export interface HullQuoteRow {
  packageName: string;
  rate: number | null;
  insuranceFee: number | null;
  status: 'OK' | 'Chưa có mức phí trong biểu đã nhập';
  note: string;
  commissionRate: number | null;
  companyPay: number | null;
  profit: number | null;
  closingPriceWithDs: number | null;
}

export interface TndsQuoteRow {
  insurer: string;
  listedFee: number;
  commissionRate: number;
  commissionAmount: number;
  companyPay: number;
}

export const VEHICLE_CATALOG = quoteData.vehicles as VehicleCatalogItem[];
export const TNDS_VEHICLES = quoteData.tndsVehicles;

export function getVehicleAge(firstRegYear: number): number {
  const currentYear = new Date().getFullYear();
  return Math.max(0, currentYear - firstRegYear);
}

export function getAgeGroupLabel(age: number): string {
  if (age < 3) return 'Dưới 3 năm';
  if (age < 6) return 'Từ 3 đến dưới 6 năm';
  if (age < 10) return 'Từ 6 đến dưới 10 năm';
  return 'Từ 10 năm trở lên';
}

function getCommissionRate(packageName: string, vehicleValue: number): number {
  if (packageName.startsWith('Bảo Minh')) return 0.18;
  if (packageName.startsWith('PVI')) {
    return vehicleValue < 700_000_000 ? 0.13 : 0.17;
  }
  if (packageName === 'PJICO - Xe công nghệ') return 0.13;
  if (packageName.startsWith('PJICO')) return 0.16;
  if (packageName.startsWith('Bảo Việt')) return 0.16;
  return 0.18;
}

function getTndsAddon(plate: PlateColor, seatType: SeatAddonType): number {
  if (plate === 'Vàng') return seatType === '4c' ? 350_000 : 500_000;
  return seatType === '4c' ? 200_000 : 400_000;
}

function resolvePackages(input: HullQuoteInput): string[] {
  const packages: string[] = [];
  const isEv = input.engineCategory !== 'Xe xăng';
  const cat = input.vehicleCategory;

  // 1. Bảo Minh
  if (input.insurerFilter === 'Tất cả' || input.insurerFilter === 'Bảo Minh') {
    if (isEv) {
      packages.push(
        cat === 'Xe bán tải (Pickup)'
          ? 'Bảo Minh - Pickup điện'
          : 'Bảo Minh - Xe điện',
      );
    } else if (cat === 'Xe bán tải (Pickup)') {
      packages.push('Bảo Minh - Pickup');
    } else if (cat === 'Xe tải chở hàng') {
      packages.push('Bảo Minh - Xe tải');
    } else if (cat === 'Xe đầu kéo') {
      packages.push('Bảo Minh - Xe đầu kéo');
    } else if (cat === 'Rơ moóc') {
      packages.push('Bảo Minh - Rơ moóc');
    } else if (cat === 'Xe từ 9 chỗ trở lên') {
      packages.push('Bảo Minh - Xe từ 9 chỗ');
    } else {
      packages.push('Bảo Minh');
    }
  }

  // 2. PVI
  if (
    (input.insurerFilter === 'Tất cả' || input.insurerFilter === 'PVI') &&
    cat !== 'Xe từ 9 chỗ trở lên'
  ) {
    if (cat === 'Xe bán tải (Pickup)') packages.push('PVI - Pickup');
    else if (cat === 'Xe tải chở hàng') packages.push('PVI - Xe tải');
    else if (cat === 'Xe đầu kéo') packages.push('PVI - Xe đầu kéo');
    else if (cat === 'Rơ moóc') packages.push('PVI - Rơ moóc');
    else packages.push('PVI');
  }

  // 3. PJICO
  if (
    (input.insurerFilter === 'Tất cả' || input.insurerFilter === 'PJICO') &&
    cat !== 'Xe từ 9 chỗ trở lên'
  ) {
    if (input.isTechCar) packages.push('PJICO - Xe công nghệ');
    else if (cat === 'Xe bán tải (Pickup)') packages.push('PJICO - Pickup');
    else if (cat === 'Xe tải chở hàng') packages.push('PJICO - Xe tải');
    else if (cat === 'Xe đầu kéo') packages.push('PJICO - Xe đầu kéo');
    else if (cat === 'Rơ moóc') packages.push('PJICO - Rơ moóc');
    else packages.push('PJICO');
  }

  // 4. Bảo Việt
  if (input.insurerFilter === 'Tất cả' || input.insurerFilter === 'Bảo Việt') {
    if (isEv && input.engineCategory.startsWith('VinFast')) {
      const isYellow = input.plate === 'Vàng';
      const prefix = isYellow
        ? 'Bảo Việt - VinFast KDVT'
        : 'Bảo Việt - VinFast';
      if (input.engineCategory.includes('VF3')) {
        packages.push(`${prefix} (VF3, Minio Green)`);
      } else if (input.engineCategory.includes('VF5')) {
        packages.push(`${prefix} (VF5, Herio Green)`);
      } else if (input.engineCategory.includes('VF6')) {
        packages.push(`${prefix} (VF6, VF7, e34, Limo/Nerio)`);
      } else if (input.engineCategory.includes('VF8')) {
        packages.push(`${prefix} (VF8, VF9)`);
      }
    } else if (!isEv) {
      const tiers = ['Cơ bản', 'Toàn diện', 'Cao cấp'];
      for (const tier of tiers) {
        if (cat === 'Xe bán tải (Pickup)') {
          packages.push(`Bảo Việt - Pickup (${tier})`);
        } else if (cat === 'Xe tải chở hàng') {
          packages.push(`Bảo Việt - Xe tải (${tier})`);
        } else if (cat === 'Xe đầu kéo') {
          packages.push(`Bảo Việt - Đầu kéo (${tier})`);
        } else if (cat === 'Rơ moóc') {
          packages.push(`Bảo Việt - Rơ moóc (${tier})`);
        } else if (cat === 'Xe từ 9 chỗ trở lên') {
          packages.push(`Bảo Việt - Xe từ 9 chỗ (${tier})`);
        } else {
          packages.push(`Bảo Việt - ${tier}`);
        }
      }
    }
  }

  return packages;
}

export function calculateHullQuotes(input: HullQuoteInput): HullQuoteRow[] {
  const age = getVehicleAge(input.firstRegYear);
  const packages = resolvePackages(input);
  const shipCost = input.enableShip ? input.shipFee : 0;
  const tndsAddon = getTndsAddon(input.plate, input.seatType);

  return packages.map((pkg) => {
    const needCustomerType =
      pkg.startsWith('Bảo Việt') && !pkg.includes('Pickup');
    const targetCustomerType = needCustomerType
      ? input.baoVietCustomerType
      : 'ALL';
    const targetPviStatus = pkg.startsWith('PVI') ? input.pviStatus : 'ALL';

    const matched = quoteData.rates.find(
      (r) =>
        r.package === pkg &&
        r.plate === input.plate &&
        r.customerType === targetCustomerType &&
        r.pviStatus === targetPviStatus &&
        r.minValue <= input.vehicleValue &&
        r.maxValue > input.vehicleValue &&
        r.minAge <= age &&
        r.maxAge > age,
    );

    const commissionRate = getCommissionRate(pkg, input.vehicleValue);

    if (!matched) {
      return {
        packageName: pkg,
        rate: null,
        insuranceFee: null,
        status: 'Chưa có mức phí trong biểu đã nhập',
        note: pkg.startsWith('PVI')
          ? 'Biểu PVI hiện có từ 501 triệu, chỉ áp dụng xe du lịch không KDVT.'
          : 'Không có mức phí phù hợp trong biểu phí.',
        commissionRate,
        companyPay: null,
        profit: null,
        closingPriceWithDs: null,
      };
    }

    const insuranceFee = Math.round(
      Math.max(input.vehicleValue * matched.rate, matched.minFee),
    );
    const companyPay = Math.round(
      insuranceFee - (insuranceFee / 1.1) * commissionRate,
    );
    const profit = Math.round(
      (insuranceFee / 1.1) * commissionRate - shipCost,
    );
    const closingPriceWithDs =
      companyPay + shipCost + input.desiredProfit + tndsAddon;

    return {
      packageName: pkg,
      rate: matched.rate,
      insuranceFee,
      status: 'OK',
      note: matched.note,
      commissionRate,
      companyPay,
      profit,
      closingPriceWithDs,
    };
  });
}

export function calculateTndsQuotes(params: {
  vehicleType: string;
  enableShip: boolean;
  shipFee: number;
}): { listedFee: number; rows: TndsQuoteRow[] } {
  const found = quoteData.tndsVehicles.find(
    (v) => v.vehicleType === params.vehicleType,
  );
  const listedFee = found?.listedFee ?? 480_700;
  const shipCost = params.enableShip ? params.shipFee : 0;

  const rows: TndsQuoteRow[] = quoteData.tndsInsurers.map((ins) => {
    const commissionAmount = Math.round((listedFee / 1.1) * ins.commissionRate);
    const companyPay = Math.round(listedFee - commissionAmount + shipCost);
    return {
      insurer: ins.insurer,
      listedFee,
      commissionRate: ins.commissionRate,
      commissionAmount,
      companyPay,
    };
  });

  return { listedFee, rows };
}

export function buildCustomerQuoteMessage(params: {
  brand: string;
  model: string;
  version: string;
  firstRegYear: number;
  plate: PlateColor;
  selectedRows: HullQuoteRow[];
}): string {
  const validRows = params.selectedRows.filter((r) => r.insuranceFee !== null);
  const formatPrice = (n: number) =>
    new Intl.NumberFormat('vi-VN').format(n);

  const lines = validRows
    .slice(0, 3)
    .map(
      (r) =>
        `- ${r.packageName}: ${formatPrice(r.closingPriceWithDs ?? r.insuranceFee ?? 0)}₫ (1 năm) 🎁`,
    )
    .join('\n');

  return `🚕 Xe ${params.brand} ${params.model}
-------------------------------
🚘 Dòng xe: ${params.model}
✅ Phiên bản: ${params.version || 'Tiêu chuẩn'}
📅 Năm sản xuất: ${params.firstRegYear}
🪪 Loại biển: ${params.plate.toLowerCase()}

💰 Em cân đối tối ưu nhất:
${lines || '- Đang cập nhật báo giá'}
-------------------------------

🆘 Em hỗ trợ đồng hành bảo vệ quyền lợi lúc xảy ra bồi thường. BẢNG GIÁ này em gửi có giá trị đến hết ngày 31/12/2026 hoặc khi có thông báo mới.

🔥 Em hỗ trợ riêng anh thêm BHDS cho xe mình.
Nếu anh không lấy BHDS mình có thể trừ ra ạ! 💵`;
}
