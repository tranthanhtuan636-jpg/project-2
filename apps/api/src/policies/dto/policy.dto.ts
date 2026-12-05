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
import {
  InsuranceType,
  PaymentStatus,
  RenewalCareStatus,
} from '../../schemas/policy.schema';

export class UpdatePolicyDto {
  @IsOptional()
  @IsEnum(InsuranceType)
  insuranceType?: InsuranceType;

  @IsOptional()
  @IsString()
  insurerName?: string;

  @IsOptional()
  @IsString()
  policyNumber?: string;

  @IsOptional()
  @IsDateString()
  closedDate?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  premiumAmount?: number;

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

export class RenewedPolicyInputDto {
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
}

export class UpdatePolicyCareDto {
  @IsEnum(RenewalCareStatus)
  careStatus!: RenewalCareStatus;

  @IsOptional()
  @IsDateString()
  callbackDate?: string;

  @IsOptional()
  @IsString()
  renewedPolicyId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RenewedPolicyInputDto)
  newPolicy?: RenewedPolicyInputDto;
}
