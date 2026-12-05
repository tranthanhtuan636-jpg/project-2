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
import { CustomerStatus } from '../../schemas/customer.schema';
import { InsuranceType } from '../../schemas/policy.schema';
import { PlateType } from '../../schemas/vehicle.schema';

export class CreateCustomerInputDto {
  @IsString()
  fullName!: string;

  @IsString()
  phone!: string;

  @IsOptional()
  @IsString()
  zaloName?: string;

  @IsOptional()
  @IsString()
  tiktokHandle?: string;

  @IsOptional()
  @IsEnum(CustomerStatus)
  status?: CustomerStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateVehicleInputDto {
  @IsString()
  licensePlate!: string;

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
  @IsString()
  chassisNumber?: string;

  @IsOptional()
  @IsString()
  engineNumber?: string;
}

export class CreatePolicyInputDto {
  @IsEnum(InsuranceType)
  insuranceType!: InsuranceType;

  @IsString()
  insurerName!: string;

  @IsOptional()
  @IsString()
  policyNumber?: string;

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
  commissionAmount?: number;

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
  @IsString()
  zaloName?: string;

  @IsOptional()
  @IsString()
  tiktokHandle?: string;

  @IsOptional()
  @IsEnum(CustomerStatus)
  status?: CustomerStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}
