import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { InsurancePolicy, PolicyDocument } from '../schemas/policy.schema';
import { UpdatePolicyDto } from './dto/policy.dto';

export type ExpiryWindow = 'today' | '7_days' | '30_days' | 'overdue' | 'custom';

@Injectable()
export class PoliciesService {
  constructor(
    @InjectModel(InsurancePolicy.name)
    private readonly policyModel: Model<PolicyDocument>,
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

    const filter: FilterQuery<PolicyDocument> = { isRenewed: false };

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
      };
    });
  }

  async updatePolicy(id: string, dto: UpdatePolicyDto) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('ID hợp đồng không hợp lệ');
    }

    const updateData: Record<string, unknown> = { ...dto };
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
