import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { CustomerSource, CustomerStatus } from '../../schemas/customer.schema';
import { InsuranceType, PaymentStatus } from '../../schemas/policy.schema';
import { PlateType, VehicleUsage } from '../../schemas/vehicle.schema';

export class CreateCustomerInputDto {
  @IsString()
  fullName!: string;

  @IsString()
  phone!: string;

  @IsOptional()
  @IsEnum(CustomerStatus)
  status?: CustomerStatus;

  @IsOptional()
  @IsEnum(CustomerSource)
  source?: CustomerSource;

  @IsOptional()
  @IsDateString()
  receivedDate?: string;

  @IsOptional()
  @IsDateString()
  nextCareDate?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateVehicleInputDto {
  @IsOptional()
  @IsString()
  licensePlate?: string;

  @IsOptional()
  @IsEnum(PlateType)
  plateType?: PlateType;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsNumber()
  manufactureYear?: number;

  @IsOptional()
  @IsEnum(VehicleUsage)
  usageType?: VehicleUsage;
}

export class CreatePolicyInputDto {
  @IsOptional()
  @IsString()
  vehicleId?: string;

  @IsEnum(InsuranceType)
  insuranceType!: InsuranceType;

  @IsString()
  insurerName!: string;

  @IsOptional()
  @IsDateString()
  closedDate?: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsNumber()
  @Min(0)
  premiumAmount!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  commissionRate?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  commissionAmount?: number;

  @IsOptional()
  @IsEnum(PaymentStatus)
  paymentStatus?: PaymentStatus;

  @IsOptional()
  @IsBoolean()
  isRenewed?: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateCustomerBundleDto {
  @ValidateNested()
  @Type(() => CreateCustomerInputDto)
  customer!: CreateCustomerInputDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateVehicleInputDto)
  vehicle?: CreateVehicleInputDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => CreatePolicyInputDto)
  policy?: CreatePolicyInputDto;
}

export class UpdateCustomerDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEnum(CustomerStatus)
  status?: CustomerStatus;

  @IsOptional()
  @IsEnum(CustomerSource)
  source?: CustomerSource;

  @IsOptional()
  @IsDateString()
  receivedDate?: string;

  @IsOptional()
  @IsDateString()
  nextCareDate?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
