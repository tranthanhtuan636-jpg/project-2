import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Customer, CustomerDocument } from '../schemas/customer.schema';
import { InsurancePolicy, PolicyDocument } from '../schemas/policy.schema';
import { Vehicle, VehicleDocument } from '../schemas/vehicle.schema';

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

  async getInsuranceStats(params?: { month?: number; year?: number }) {
    const now = new Date();
    const year = params?.year ?? now.getFullYear();

    const yearStart = new Date(year, 0, 1, 0, 0, 0, 0);
    const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999);

    const periodStart = params?.month
      ? new Date(year, params.month - 1, 1, 0, 0, 0, 0)
      : yearStart;
    const periodEnd = params?.month
      ? new Date(year, params.month, 0, 23, 59, 59, 999)
      : yearEnd;

    const [
      periodPolicies,
      yearPolicies,
      totalVehicles,
      customerStatusAgg,
    ] = await Promise.all([
      this.policyModel
        .find({ startDate: { $gte: periodStart, $lte: periodEnd } })
        .lean(),
      this.policyModel
        .find({ startDate: { $gte: yearStart, $lte: yearEnd } })
        .lean(),
      this.vehicleModel.countDocuments(),
      this.customerModel.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const totalRevenue = periodPolicies.reduce(
      (sum, p) => sum + (p.premiumAmount || 0),
      0,
    );
    const totalCommission = periodPolicies.reduce(
      (sum, p) => sum + (p.commissionAmount || 0),
      0,
    );

    const byInsuranceType: Record<
      string,
      { count: number; revenue: number; commission: number }
    > = {
      TNDS: { count: 0, revenue: 0, commission: 0 },
      VAT_CHAT: { count: 0, revenue: 0, commission: 0 },
      COMBO: { count: 0, revenue: 0, commission: 0 },
    };

    for (const p of periodPolicies) {
      const bucket = byInsuranceType[p.insuranceType] ?? {
        count: 0,
        revenue: 0,
        commission: 0,
      };
      bucket.count += 1;
      bucket.revenue += p.premiumAmount || 0;
      bucket.commission += p.commissionAmount || 0;
      byInsuranceType[p.insuranceType] = bucket;
    }

    const monthlyTrend = Array.from({ length: 12 }, (_, idx) => ({
      month: idx + 1,
      revenue: 0,
      commission: 0,
      policies: 0,
    }));

    for (const p of yearPolicies) {
      const m = new Date(p.startDate).getMonth();
      if (monthlyTrend[m]) {
        monthlyTrend[m].revenue += p.premiumAmount || 0;
        monthlyTrend[m].commission += p.commissionAmount || 0;
        monthlyTrend[m].policies += 1;
      }
    }

    const byCustomerStatus = customerStatusAgg.reduce<Record<string, number>>(
      (acc, item) => {
        acc[item._id] = item.count;
        return acc;
      },
      {},
    );

    return {
      year,
      month: params?.month ?? null,
      totalRevenue,
      totalCommission,
      totalVehicles,
      totalPolicies: periodPolicies.length,
      byInsuranceType,
      byCustomerStatus,
      monthlyTrend,
    };
  }
}
