export type CustomerStatus =
  | 'NEW_INQUIRY'
  | 'CONSULTING'
  | 'QUOTED'
  | 'CLOSED'
  | 'FAILED'
  | 'EXPIRING_SOON'
  | 'RENEWED';

export type CustomerSource =
  | 'FACEBOOK'
  | 'TIKTOK'
  | 'ZALO'
  | 'REFERRAL'
  | 'COLLABORATOR'
  | 'RETURNING'
  | 'OTHER';

export type InsuranceType = 'TNDS' | 'VAT_CHAT' | 'COMBO';

export type PlateType = 'WHITE' | 'YELLOW' | 'NO_PLATE' | 'OTHER';

export type VehicleUsage = 'NON_COMMERCIAL' | 'COMMERCIAL_TRANSPORT';

export type PaymentStatus = 'UNPAID' | 'PARTIAL' | 'PAID';

export type RenewalCareStatus =
  | 'NOT_CONTACTED'
  | 'CONTACTED'
  | 'QUOTED'
  | 'CALLBACK_SCHEDULED'
  | 'RENEWED'
  | 'NOT_RENEWING';

export interface Vehicle {
  _id: string;
  customerId: string;
  licensePlate?: string;
  plateType?: PlateType;
  brand?: string;
  model?: string;
  manufactureYear?: number;
  usageType?: VehicleUsage;
}

export interface InsurancePolicy {
  _id: string;
  customerId: string;
  vehicleId?: string;
  insuranceType: InsuranceType;
  insurerName: string;
  closedDate?: string;
  startDate: string;
  endDate: string;
  premiumAmount: number;
  commissionRate?: number;
  commissionAmount: number;
  paymentStatus?: PaymentStatus;
  isRenewed: boolean;
  notes?: string;
}

export interface CustomerItem {
  _id: string;
  fullName: string;
  phone: string;
  status: CustomerStatus;
  source?: CustomerSource;
  receivedDate?: string;
  nextCareDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  vehicles: Vehicle[];
  policies: InsurancePolicy[];
}

export interface ExpiringPolicyItem extends InsurancePolicy {
  customer?: CustomerItem;
  vehicle?: Vehicle;
  daysRemaining: number;
}

export interface ReminderItem {
  kind: 'policy' | 'customer_care';
  _id: string;
  customer?: CustomerItem;
  vehicle?: Vehicle | null;
  insuranceType: InsuranceType | null;
  insurerName: string;
  endDate?: string;
  premiumAmount: number;
  careStatus: RenewalCareStatus;
  callbackDate?: string;
  daysRemaining: number;
  milestoneLabel: string;
}

export interface DashboardReminders {
  counts: {
    today: number;
    within25Days: number;
    within7Days: number;
    overdue: number;
  };
  todayItems: ReminderItem[];
  within25DaysItems: ReminderItem[];
  within7DaysItems: ReminderItem[];
  overdueItems: ReminderItem[];
}

export interface InsuranceStats {
  year: number;
  month: number | null;
  totalRevenue: number;
  totalCommission: number;
  totalCustomers: number;
  closedCustomers: number;
  totalVehicles: number;
  totalPolicies: number;
  byCustomerStatus: Record<string, number>;
  monthlyTrend: Array<{
    month: number;
    revenue: number;
    commission: number;
  }>;
  byInsurer: Array<{
    insurerName: string;
    revenue: number;
  }>;
  bySource: Array<{
    source: CustomerSource;
    count: number;
    percentage: number;
  }>;
}

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

const TOKEN_KEY = 'baohiemoto_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && typeof window !== 'undefined') {
    clearToken();
    if (!window.location.pathname.startsWith('/login')) {
      window.location.href = '/login';
    }
    throw new Error('Phiên đăng nhập đã hết hạn');
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const message =
      Array.isArray(errBody.message)
        ? errBody.message.join(', ')
        : errBody.message || `Lỗi ${res.status}`;
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const INSURANCE_TYPE_LABEL: Record<InsuranceType, string> = {
  TNDS: 'TNDS bắt buộc',
  VAT_CHAT: 'Bảo hiểm thân vỏ',
  COMBO: 'Cả hai',
};

export const PLATE_TYPE_LABEL: Record<PlateType, string> = {
  WHITE: 'Biển trắng',
  YELLOW: 'Biển vàng',
  NO_PLATE: 'Chưa có biển số',
  OTHER: 'Khác',
};

export const CUSTOMER_SOURCE_LABEL: Record<CustomerSource, string> = {
  FACEBOOK: 'Facebook',
  TIKTOK: 'TikTok',
  ZALO: 'Zalo',
  REFERRAL: 'Khách giới thiệu',
  COLLABORATOR: 'Cộng tác viên',
  RETURNING: 'Khách cũ',
  OTHER: 'Khác',
};

export const RENEWAL_CARE_LABEL: Record<RenewalCareStatus, string> = {
  NOT_CONTACTED: 'Chưa liên hệ',
  CONTACTED: 'Đã liên hệ',
  QUOTED: 'Đã gửi báo giá',
  CALLBACK_SCHEDULED: 'Hẹn liên hệ lại',
  RENEWED: 'Đã tái tục',
  NOT_RENEWING: 'Không tái tục',
};

export const CUSTOMER_STATUS_LABEL: Record<CustomerStatus, string> = {
  NEW_INQUIRY: 'Mới hỏi giá',
  CONSULTING: 'Đang tư vấn',
  QUOTED: 'Đã gửi báo giá',
  CLOSED: 'Đã chốt',
  FAILED: 'Không thành công',
  EXPIRING_SOON: 'Sắp hết hạn',
  RENEWED: 'Đã gia hạn',
};

export const VEHICLE_USAGE_LABEL: Record<VehicleUsage, string> = {
  NON_COMMERCIAL: 'Không kinh doanh',
  COMMERCIAL_TRANSPORT: 'Kinh doanh vận tải',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  UNPAID: 'Chưa thanh toán',
  PARTIAL: 'Thanh toán một phần',
  PAID: 'Đã thanh toán',
};
