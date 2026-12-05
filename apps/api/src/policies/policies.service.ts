import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import {
  Customer,
  CustomerDocument,
  CustomerStatus,
} from '../schemas/customer.schema';
import {
  InsurancePolicy,
  PolicyDocument,
  RenewalCareStatus,
} from '../schemas/policy.schema';
import { Vehicle, VehicleDocument } from '../schemas/vehicle.schema';
import { UpdatePolicyCareDto, UpdatePolicyDto } from './dto/policy.dto';

export type ExpiryWindow = 'today' | '7_days' | '30_days' | 'overdue' | 'custom';

function getMilestoneLabel(daysRemaining: number): string {
  if (daysRemaining < 0) return 'Quá hạn chưa xử lý';
  if (daysRemaining === 0) return 'Hết hạn trong ngày';
  if (daysRemaining <= 3) return 'Ưu tiên cao (trước 3 ngày)';
  if (daysRemaining <= 7) return 'Sắp hết hạn (trước 7 ngày)';
  if (daysRemaining <= 15) return 'Nhắc gửi báo giá (trước 15 ngày)';
  if (daysRemaining <= 25) return 'Bắt đầu chăm sóc tái tục';
  return 'Theo dõi';
}

@Injectable()
export class PoliciesService {
  constructor(
    @InjectModel(InsurancePolicy.name)
    private readonly policyModel: Model<PolicyDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(Vehicle.name)
    private readonly vehicleModel: Model<VehicleDocument>,
  ) {}

  async getExpiringPolicies(params: {
    window: ExpiryWindow;
    fromDate?: string;
    toDate?: string;
  }): Promise<Record<string, unknown>[]> {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
      0,
    );
    const endOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999,
    );

    const filter: FilterQuery<PolicyDocument> = {
      isRenewed: false,
      careStatus: {
        $nin: [RenewalCareStatus.RENEWED, RenewalCareStatus.NOT_RENEWING],
      },
    };

    if (params.window === 'today') {
      filter.endDate = { $gte: startOfToday, $lte: endOfToday };
    } else if (params.window === '7_days') {
      const in7Days = new Date(endOfToday);
      in7Days.setDate(in7Days.getDate() + 7);
      filter.endDate = { $gte: startOfToday, $lte: in7Days };
    } else if (params.window === '30_days') {
      const in30Days = new Date(endOfToday);
      in30Days.setDate(in30Days.getDate() + 30);
      filter.endDate = { $gte: startOfToday, $lte: in30Days };
    } else if (params.window === 'overdue') {
      filter.endDate = { $lt: startOfToday };
    } else if (params.window === 'custom') {
      if (!params.fromDate || !params.toDate) {
        throw new BadRequestException(
          'Cần truyền fromDate và toDate khi window=custom',
        );
      }
      filter.endDate = {
        $gte: new Date(params.fromDate),
        $lte: new Date(params.toDate),
      };
    }

    const policies = await this.policyModel
      .find(filter)
      .sort({ endDate: 1 })
      .populate('customerId')
      .populate('vehicleId')
      .lean();

    return policies.map((p) => {
      const endMs = new Date(p.endDate).getTime();
      const daysRemaining = Math.ceil(
        (endMs - startOfToday.getTime()) / (1000 * 60 * 60 * 24),
      );
      return {
        ...p,
        customer: p.customerId,
        vehicle: p.vehicleId,
        daysRemaining,
        milestoneLabel: getMilestoneLabel(daysRemaining),
      };
    });
  }

  async getReminders(): Promise<Record<string, unknown>> {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
      0,
    );
    const endOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999,
    );
    const in25Days = new Date(endOfToday);
    in25Days.setDate(in25Days.getDate() + 25);

    const [activePolicies, consultingCustomers] = await Promise.all([
      this.policyModel
        .find({
          isRenewed: false,
          careStatus: {
            $nin: [RenewalCareStatus.RENEWED, RenewalCareStatus.NOT_RENEWING],
          },
          $or: [
            { endDate: { $lte: in25Days } },
            {
              careStatus: RenewalCareStatus.CALLBACK_SCHEDULED,
              callbackDate: { $lte: endOfToday },
            },
          ],
        })
        .sort({ endDate: 1 })
        .populate('customerId')
        .populate('vehicleId')
        .lean(),
      this.customerModel
        .find({
          status: {
            $in: [
              CustomerStatus.NEW_INQUIRY,
              CustomerStatus.CONSULTING,
              CustomerStatus.QUOTED,
            ],
          },
          nextCareDate: { $lte: endOfToday },
        })
        .lean(),
    ]);

    const consultingIds = consultingCustomers.map((c) => c._id);
    const consultingVehicles = consultingIds.length
      ? await this.vehicleModel
          .find({ customerId: { $in: consultingIds } })
          .lean()
      : [];

    const mappedPolicies = activePolicies.map((p) => {
      const endDate = new Date(p.endDate);
      const endDay = new Date(
        endDate.getFullYear(),
        endDate.getMonth(),
        endDate.getDate(),
      );
      const daysRemaining = Math.round(
        (endDay.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24),
      );
      return {
        kind: 'policy' as const,
        _id: p._id,
        customer: p.customerId,
        vehicle: p.vehicleId,
        insuranceType: p.insuranceType,
        insurerName: p.insurerName,
        endDate: p.endDate,
        premiumAmount: p.premiumAmount,
        careStatus: p.careStatus ?? RenewalCareStatus.NOT_CONTACTED,
        callbackDate: p.callbackDate,
        daysRemaining,
        milestoneLabel: getMilestoneLabel(daysRemaining),
      };
    });

    const consultingCareItems = consultingCustomers.map((c) => {
      const v = consultingVehicles.find(
        (veh) => String(veh.customerId) === String(c._id),
      );
      return {
        kind: 'customer_care' as const,
        _id: c._id,
        customer: c,
        vehicle: v ?? null,
        insuranceType: null,
        insurerName: 'Khách đang tư vấn',
        endDate: c.nextCareDate,
        premiumAmount: 0,
        careStatus: RenewalCareStatus.CALLBACK_SCHEDULED,
        callbackDate: c.nextCareDate,
        daysRemaining: 0,
        milestoneLabel: 'Lịch chăm sóc khách đang tư vấn',
      };
    });

    const milestoneDays = new Set([25, 15, 7, 3, 0]);
    const todayPolicyItems = mappedPolicies.filter(
      (item) =>
        (item.careStatus === RenewalCareStatus.CALLBACK_SCHEDULED &&
          item.callbackDate &&
          new Date(item.callbackDate) <= endOfToday) ||
        milestoneDays.has(item.daysRemaining),
    );

    const todayItems = [...consultingCareItems, ...todayPolicyItems];
    const within25DaysItems = mappedPolicies.filter(
      (item) => item.daysRemaining >= 0 && item.daysRemaining <= 25,
    );
    const within7DaysItems = mappedPolicies.filter(
      (item) => item.daysRemaining >= 0 && item.daysRemaining <= 7,
    );
    const overdueItems = mappedPolicies.filter(
      (item) => item.daysRemaining < 0,
    );

    return {
      counts: {
        today: todayItems.length,
        within25Days: within25DaysItems.length,
        within7Days: within7DaysItems.length,
        overdue: overdueItems.length,
      },
      todayItems,
      within25DaysItems,
      within7DaysItems,
      overdueItems,
    };
  }

  async updatePolicyCare(id: string, dto: UpdatePolicyCareDto) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('ID hợp đồng không hợp lệ');
    }
    const existing = await this.policyModel.findById(id);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy hợp đồng bảo hiểm');
    }

    const update: Record<string, unknown> = {
      careStatus: dto.careStatus,
      callbackDate:
        dto.careStatus === RenewalCareStatus.CALLBACK_SCHEDULED &&
        dto.callbackDate
          ? new Date(dto.callbackDate)
          : undefined,
    };

    let createdNewPolicy: PolicyDocument | null = null;
    if (dto.careStatus === RenewalCareStatus.RENEWED) {
      update.isRenewed = true;
      if (dto.newPolicy) {
        createdNewPolicy = await this.policyModel.create({
          ...dto.newPolicy,
          customerId: existing.customerId,
          vehicleId: existing.vehicleId,
          closedDate: dto.newPolicy.closedDate
            ? new Date(dto.newPolicy.closedDate)
            : new Date(),
          startDate: new Date(dto.newPolicy.startDate),
          endDate: new Date(dto.newPolicy.endDate),
        });
        update.renewedPolicyId = createdNewPolicy._id;
      } else if (dto.renewedPolicyId && Types.ObjectId.isValid(dto.renewedPolicyId)) {
        update.renewedPolicyId = new Types.ObjectId(dto.renewedPolicyId);
      }
    }

    const updated = await this.policyModel
      .findByIdAndUpdate(id, { $set: update }, { new: true })
      .lean();

    return { updated, createdNewPolicy };
  }

  async updatePolicy(id: string, dto: UpdatePolicyDto) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('ID hợp đồng không hợp lệ');
    }

    const updateData: Record<string, unknown> = { ...dto };
    if (dto.closedDate) updateData.closedDate = new Date(dto.closedDate);
    if (dto.startDate) updateData.startDate = new Date(dto.startDate);
    if (dto.endDate) updateData.endDate = new Date(dto.endDate);

    const updated = await this.policyModel
      .findByIdAndUpdate(id, { $set: updateData }, { new: true })
      .lean();

    if (!updated) {
      throw new NotFoundException('Không tìm thấy hợp đồng bảo hiểm');
    }
    return updated;
  }
}
