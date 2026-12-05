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
  Vehicle,
  VehicleDocument,
  normalizeLicensePlate,
} from '../schemas/vehicle.schema';
import { InsurancePolicy, PolicyDocument } from '../schemas/policy.schema';
import {
  CreateCustomerBundleDto,
  UpdateCustomerDto,
} from './dto/customer.dto';

@Injectable()
export class CustomersService {
  constructor(
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(Vehicle.name)
    private readonly vehicleModel: Model<VehicleDocument>,
    @InjectModel(InsurancePolicy.name)
    private readonly policyModel: Model<PolicyDocument>,
  ) {}

  async searchCustomers(params: {
    query?: string;
    status?: CustomerStatus;
    limit?: number;
  }): Promise<Record<string, unknown>[]> {
    const limit = Math.min(Math.max(params.limit ?? 20, 1), 100);
    const filter: FilterQuery<CustomerDocument> = {};

    if (params.status) {
      filter.status = params.status;
    }

    if (params.query?.trim()) {
      const q = params.query.trim();
      const normalizedPlate = normalizeLicensePlate(q);
      const matchingVehicles = await this.vehicleModel
        .find({ licensePlate: { $regex: normalizedPlate, $options: 'i' } })
        .select('customerId')
        .lean();
      const vehicleCustomerIds = matchingVehicles.map((v) => v.customerId);

      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { fullName: regex },
        { phone: regex },
        ...(vehicleCustomerIds.length > 0
          ? [{ _id: { $in: vehicleCustomerIds } }]
          : []),
      ];
    }

    const customers = await this.customerModel
      .find(filter)
      .sort({ updatedAt: -1 })
      .limit(limit)
      .lean();

    const customerIds = customers.map((c) => c._id);
    const [vehicles, policies] = await Promise.all([
      this.vehicleModel.find({ customerId: { $in: customerIds } }).lean(),
      this.policyModel
        .find({ customerId: { $in: customerIds } })
        .sort({ endDate: -1 })
        .lean(),
    ]);

    return customers.map((c) => {
      const cid = String(c._id);
      return {
        ...c,
        vehicles: vehicles.filter((v) => String(v.customerId) === cid),
        policies: policies.filter((p) => String(p.customerId) === cid),
      };
    });
  }

  async createCustomerBundle(dto: CreateCustomerBundleDto) {
    let customer = await this.customerModel.findOne({
      phone: dto.customer.phone.trim(),
    });

    const activityDate = dto.customer.receivedDate
      ? new Date(dto.customer.receivedDate)
      : new Date();

    if (!customer) {
      customer = await this.customerModel.create({
        ...dto.customer,
        status: dto.customer.status ?? CustomerStatus.NEW_INQUIRY,
        receivedDate: activityDate,
        nextCareDate: dto.customer.nextCareDate
          ? new Date(dto.customer.nextCareDate)
          : undefined,
        activityDates: [activityDate],
      });
    } else {
      await this.customerModel.updateOne(
        { _id: customer._id },
        {
          $push: { activityDates: activityDate },
          ...(dto.customer.status ? { $set: { status: dto.customer.status } } : {}),
        },
      );
    }

    let vehicle: VehicleDocument | null = null;
    const hasVehicleData = Boolean(
      dto.vehicle &&
        (dto.vehicle.licensePlate?.trim() ||
          dto.vehicle.brand?.trim() ||
          dto.vehicle.model?.trim() ||
          dto.vehicle.manufactureYear),
    );

    if (dto.vehicle && hasVehicleData) {
      if (dto.vehicle.licensePlate?.trim()) {
        const normalizedPlate = normalizeLicensePlate(dto.vehicle.licensePlate);
        vehicle = await this.vehicleModel.findOne({
          licensePlate: normalizedPlate,
        });
      }
      if (!vehicle) {
        vehicle = await this.vehicleModel.create({
          ...dto.vehicle,
          licensePlate: dto.vehicle.licensePlate?.trim() || undefined,
          customerId: customer._id,
        });
      }
    }

    let policy: PolicyDocument | null = null;
    if (dto.policy) {
      policy = await this.policyModel.create({
        ...dto.policy,
        customerId: customer._id,
        vehicleId: vehicle?._id,
        closedDate: dto.policy.closedDate
          ? new Date(dto.policy.closedDate)
          : undefined,
        startDate: new Date(dto.policy.startDate),
        endDate: new Date(dto.policy.endDate),
      });
    }

    return { customer, vehicle, policy };
  }

  async updateCustomer(id: string, dto: UpdateCustomerDto) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('ID khách hàng không hợp lệ');
    }
    const updatePayload: Record<string, unknown> = { ...dto };
    if (dto.receivedDate) {
      updatePayload.receivedDate = new Date(dto.receivedDate);
    }
    if (dto.nextCareDate) {
      updatePayload.nextCareDate = new Date(dto.nextCareDate);
    }
    const updated = await this.customerModel
      .findByIdAndUpdate(id, { $set: updatePayload }, { new: true })
      .lean();
    if (!updated) {
      throw new NotFoundException('Không tìm thấy khách hàng');
    }
    return updated;
  }

  async addVehicle(
    customerId: string,
    dto: CreateCustomerBundleDto['vehicle'],
  ) {
    if (!Types.ObjectId.isValid(customerId)) {
      throw new BadRequestException('ID khách hàng không hợp lệ');
    }
    const customer = await this.customerModel.findById(customerId);
    if (!customer) throw new NotFoundException('Không tìm thấy khách hàng');

    return this.vehicleModel.create({
      ...dto,
      licensePlate: dto?.licensePlate?.trim() || undefined,
      customerId: customer._id,
    });
  }

  async updateVehicle(
    vehicleId: string,
    dto: Partial<NonNullable<CreateCustomerBundleDto['vehicle']>>,
  ) {
    if (!Types.ObjectId.isValid(vehicleId)) {
      throw new BadRequestException('ID xe không hợp lệ');
    }
    const updatePayload: Record<string, unknown> = { ...dto };
    if (dto.licensePlate !== undefined) {
      updatePayload.licensePlate = dto.licensePlate.trim()
        ? normalizeLicensePlate(dto.licensePlate)
        : undefined;
    }
    const updated = await this.vehicleModel
      .findByIdAndUpdate(vehicleId, { $set: updatePayload }, { new: true })
      .lean();
    if (!updated) throw new NotFoundException('Không tìm thấy xe');
    return updated;
  }

  async addPolicy(
    customerId: string,
    dto: NonNullable<CreateCustomerBundleDto['policy']>,
  ) {
    if (!Types.ObjectId.isValid(customerId)) {
      throw new BadRequestException('ID khách hàng không hợp lệ');
    }
    const customer = await this.customerModel.findById(customerId);
    if (!customer) throw new NotFoundException('Không tìm thấy khách hàng');

    const vehicleId =
      dto.vehicleId && Types.ObjectId.isValid(dto.vehicleId)
        ? new Types.ObjectId(dto.vehicleId)
        : undefined;

    return this.policyModel.create({
      ...dto,
      customerId: customer._id,
      vehicleId,
      closedDate: dto.closedDate ? new Date(dto.closedDate) : undefined,
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
    });
  }

  async deleteRecord(
    targetType: 'customer' | 'vehicle' | 'policy',
    id: string,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('ID không hợp lệ');
    }
    const objectId = new Types.ObjectId(id);

    if (targetType === 'customer') {
      const deleted = await this.customerModel.findByIdAndDelete(objectId);
      if (!deleted) throw new NotFoundException('Không tìm thấy khách hàng');
      await Promise.all([
        this.vehicleModel.deleteMany({ customerId: objectId }),
        this.policyModel.deleteMany({ customerId: objectId }),
      ]);
      return { deleted: true, targetType, id };
    }

    if (targetType === 'vehicle') {
      const deleted = await this.vehicleModel.findByIdAndDelete(objectId);
      if (!deleted) throw new NotFoundException('Không tìm thấy xe');
      await this.policyModel.deleteMany({ vehicleId: objectId });
      return { deleted: true, targetType, id };
    }

    const deleted = await this.policyModel.findByIdAndDelete(objectId);
    if (!deleted) throw new NotFoundException('Không tìm thấy hợp đồng');
    return { deleted: true, targetType, id };
  }
}
