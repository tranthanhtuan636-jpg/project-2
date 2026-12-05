import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Customer,
  CustomerDocument,
  CustomerSource,
  CustomerStatus,
} from '../schemas/customer.schema';
import { InsurancePolicy, PolicyDocument } from '../schemas/policy.schema';
import { Vehicle, VehicleDocument } from '../schemas/vehicle.schema';

function getEffectiveClosedDate(policy: {
  closedDate?: Date;
  startDate: Date;
}): Date {
  return new Date(policy.closedDate ?? policy.startDate);
}

function isDateInRange(date: Date, start: Date, end: Date): boolean {
  const ms = date.getTime();
  return ms >= start.getTime() && ms <= end.getTime();
}

@Injectable()
export class StatsService {
  constructor(
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(Vehicle.name)
    private readonly vehicleModel: Model<VehicleDocument>,
    @InjectModel(InsurancePolicy.name)
    private readonly policyModel: Model<PolicyDocument>,
  ) {}

  private buildPeriodRange(year: number, month?: number) {
    const yearStart = new Date(year, 0, 1, 0, 0, 0, 0);
    const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999);
    const periodStart = month
      ? new Date(year, month - 1, 1, 0, 0, 0, 0)
      : yearStart;
    const periodEnd = month
      ? new Date(year, month, 0, 23, 59, 59, 999)
      : yearEnd;
    return { yearStart, yearEnd, periodStart, periodEnd };
  }

  private getActiveCustomerIdsInPeriod(
    customers: Array<
      Customer & {
        _id: Types.ObjectId;
        createdAt?: Date;
      }
    >,
    periodPolicies: Array<InsurancePolicy & { _id: Types.ObjectId }>,
    periodStart: Date,
    periodEnd: Date,
  ): Set<string> {
    const activeIds = new Set<string>();

    for (const p of periodPolicies) {
      activeIds.add(String(p.customerId));
    }

    for (const c of customers) {
      const cid = String(c._id);
      if (activeIds.has(cid)) continue;

      const baseDate = c.receivedDate
        ? new Date(c.receivedDate)
        : c.createdAt
          ? new Date(c.createdAt)
          : null;
      if (baseDate && isDateInRange(baseDate, periodStart, periodEnd)) {
        activeIds.add(cid);
        continue;
      }

      if (
        Array.isArray(c.activityDates) &&
        c.activityDates.some((d) =>
          isDateInRange(new Date(d), periodStart, periodEnd),
        )
      ) {
        activeIds.add(cid);
      }
    }

    return activeIds;
  }

  async getInsuranceStats(params?: { month?: number; year?: number }) {
    const now = new Date();
    const year = params?.year ?? now.getFullYear();
    const { yearStart, yearEnd, periodStart, periodEnd } =
      this.buildPeriodRange(year, params?.month);

    const [allPolicies, allCustomers] = await Promise.all([
      this.policyModel.find().lean(),
      this.customerModel.find().lean(),
    ]);

    const yearPolicies = allPolicies.filter((p) =>
      isDateInRange(getEffectiveClosedDate(p), yearStart, yearEnd),
    );
    const periodPolicies = yearPolicies.filter((p) =>
      isDateInRange(getEffectiveClosedDate(p), periodStart, periodEnd),
    );

    const totalRevenue = periodPolicies.reduce(
      (sum, p) => sum + (p.premiumAmount || 0),
      0,
    );
    const totalCommission = periodPolicies.reduce(
      (sum, p) => sum + (p.commissionAmount || 0),
      0,
    );

    const activeCustomerIds = this.getActiveCustomerIdsInPeriod(
      allCustomers as Array<
        Customer & { _id: Types.ObjectId; createdAt?: Date }
      >,
      periodPolicies,
      periodStart,
      periodEnd,
    );
    const closedCustomerIds = new Set(
      periodPolicies.map((p) => String(p.customerId)),
    );

    // 12-month trend (by closedDate)
    const monthlyTrend = Array.from({ length: 12 }, (_, idx) => ({
      month: idx + 1,
      revenue: 0,
      commission: 0,
    }));

    for (const p of yearPolicies) {
      const m = getEffectiveClosedDate(p).getMonth();
      if (monthlyTrend[m]) {
        monthlyTrend[m].revenue += p.premiumAmount || 0;
        monthlyTrend[m].commission += p.commissionAmount || 0;
      }
    }

    // All-time customer status (NOT affected by month/year filter)
    const allTimeCustomerStatus: Record<string, number> = {
      [CustomerStatus.NEW_INQUIRY]: 0,
      [CustomerStatus.CONSULTING]: 0,
      [CustomerStatus.QUOTED]: 0,
      [CustomerStatus.CLOSED]: 0,
      [CustomerStatus.FAILED]: 0,
    };

    for (const c of allCustomers) {
      if (c.status in allTimeCustomerStatus) {
        allTimeCustomerStatus[c.status] += 1;
      }
    }

    // Revenue by insurer (period-filtered, sorted desc)
    const insurerMap = new Map<string, number>();
    for (const p of periodPolicies) {
      const name = (p.insurerName || 'Khác').trim();
      insurerMap.set(name, (insurerMap.get(name) ?? 0) + (p.premiumAmount || 0));
    }
    const byInsurer = Array.from(insurerMap.entries())
      .map(([insurerName, revenue]) => ({ insurerName, revenue }))
      .sort((a, b) => b.revenue - a.revenue);

    // Customer source breakdown (period-filtered, unique active customers)
    const sourceOrder: CustomerSource[] = [
      CustomerSource.FACEBOOK,
      CustomerSource.TIKTOK,
      CustomerSource.ZALO,
      CustomerSource.REFERRAL,
      CustomerSource.COLLABORATOR,
      CustomerSource.RETURNING,
      CustomerSource.OTHER,
    ];
    const sourceCounts = new Map<CustomerSource, number>();
    for (const s of sourceOrder) sourceCounts.set(s, 0);

    for (const c of allCustomers) {
      if (!activeCustomerIds.has(String(c._id))) continue;
      const src = (c.source as CustomerSource) || CustomerSource.OTHER;
      sourceCounts.set(src, (sourceCounts.get(src) ?? 0) + 1);
    }

    const totalActiveForSource = activeCustomerIds.size || 1;
    const bySource = sourceOrder.map((source) => {
      const count = sourceCounts.get(source) ?? 0;
      return {
        source,
        count,
        percentage: activeCustomerIds.size
          ? Math.round((count / totalActiveForSource) * 1000) / 10
          : 0,
      };
    });

    // Keep backward-compatible fields for MCP get_insurance_stats
    const totalVehicles = await this.vehicleModel.countDocuments();

    return {
      year,
      month: params?.month ?? null,
      totalRevenue,
      totalCommission,
      totalCustomers: activeCustomerIds.size,
      closedCustomers: closedCustomerIds.size,
      totalVehicles,
      totalPolicies: periodPolicies.length,
      monthlyTrend,
      byCustomerStatus: allTimeCustomerStatus,
      byInsurer,
      bySource,
    };
  }

  async getStatsDetails(params: {
    type: 'revenue' | 'commission' | 'customers' | 'closed_customers';
    year?: number;
    month?: number;
  }): Promise<Record<string, unknown>[]> {
    const now = new Date();
    const year = params.year ?? now.getFullYear();
    const { periodStart, periodEnd } = this.buildPeriodRange(year, params.month);

    const [allPolicies, allCustomers, allVehicles] = await Promise.all([
      this.policyModel.find().lean(),
      this.customerModel.find().lean(),
      this.vehicleModel.find().lean(),
    ]);

    const periodPolicies = allPolicies.filter((p) =>
      isDateInRange(getEffectiveClosedDate(p), periodStart, periodEnd),
    );

    const customerMap = new Map(allCustomers.map((c) => [String(c._id), c]));
    const vehicleMap = new Map(allVehicles.map((v) => [String(v._id), v]));

    if (params.type === 'revenue' || params.type === 'commission') {
      return periodPolicies
        .sort(
          (a, b) =>
            getEffectiveClosedDate(b).getTime() -
            getEffectiveClosedDate(a).getTime(),
        )
        .map((p) => ({
          _id: p._id,
          customer: customerMap.get(String(p.customerId)) ?? null,
          vehicle: p.vehicleId
            ? vehicleMap.get(String(p.vehicleId)) ?? null
            : null,
          insuranceType: p.insuranceType,
          insurerName: p.insurerName,
          closedDate: getEffectiveClosedDate(p),
          premiumAmount: p.premiumAmount,
          commissionAmount: p.commissionAmount,
        }));
    }

    const targetIds =
      params.type === 'closed_customers'
        ? new Set(periodPolicies.map((p) => String(p.customerId)))
        : this.getActiveCustomerIdsInPeriod(
            allCustomers as Array<
              Customer & { _id: Types.ObjectId; createdAt?: Date }
            >,
            periodPolicies,
            periodStart,
            periodEnd,
          );

    return allCustomers
      .filter((c) => targetIds.has(String(c._id)))
      .map((c) => ({
        ...c,
        vehicles: allVehicles.filter(
          (v) => String(v.customerId) === String(c._id),
        ),
        policies: periodPolicies.filter(
          (p) => String(p.customerId) === String(c._id),
        ),
      }));
  }
}
