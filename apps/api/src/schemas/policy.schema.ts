import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PolicyDocument = HydratedDocument<InsurancePolicy>;

export enum InsuranceType {
  TNDS = 'TNDS',
  VAT_CHAT = 'VAT_CHAT',
  COMBO = 'COMBO',
}

export enum PaymentStatus {
  UNPAID = 'UNPAID',
  PARTIAL = 'PARTIAL',
  PAID = 'PAID',
}

export enum RenewalCareStatus {
  NOT_CONTACTED = 'NOT_CONTACTED',
  CONTACTED = 'CONTACTED',
  QUOTED = 'QUOTED',
  CALLBACK_SCHEDULED = 'CALLBACK_SCHEDULED',
  RENEWED = 'RENEWED',
  NOT_RENEWING = 'NOT_RENEWING',
}

@Schema({ timestamps: true, collection: 'policies' })
export class InsurancePolicy {
  @Prop({ type: Types.ObjectId, ref: 'Customer', required: true })
  customerId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Vehicle' })
  vehicleId?: Types.ObjectId;

  @Prop({
    type: String,
    enum: Object.values(InsuranceType),
    required: true,
  })
  insuranceType!: InsuranceType;

  @Prop({ required: true, trim: true })
  insurerName!: string;

  @Prop({ trim: true })
  policyNumber?: string;

  @Prop()
  closedDate?: Date;

  @Prop({ required: true })
  startDate!: Date;

  @Prop({ required: true })
  endDate!: Date;

  @Prop({ required: true, min: 0 })
  premiumAmount!: number;

  @Prop({ default: 0, min: 0 })
  commissionRate?: number;

  @Prop({ default: 0, min: 0 })
  commissionAmount!: number;

  @Prop({
    type: String,
    enum: Object.values(PaymentStatus),
    default: PaymentStatus.UNPAID,
  })
  paymentStatus?: PaymentStatus;

  @Prop({
    type: String,
    enum: Object.values(RenewalCareStatus),
    default: RenewalCareStatus.NOT_CONTACTED,
  })
  careStatus?: RenewalCareStatus;

  @Prop()
  callbackDate?: Date;

  @Prop({ type: Types.ObjectId, ref: 'InsurancePolicy' })
  renewedPolicyId?: Types.ObjectId;

  @Prop({ default: false })
  isRenewed!: boolean;

  @Prop({ trim: true })
  notes?: string;
}

export const InsurancePolicySchema =
  SchemaFactory.createForClass(InsurancePolicy);

InsurancePolicySchema.index({ endDate: 1, isRenewed: 1 });
InsurancePolicySchema.index({ customerId: 1, vehicleId: 1 });
InsurancePolicySchema.index({ startDate: -1 });
