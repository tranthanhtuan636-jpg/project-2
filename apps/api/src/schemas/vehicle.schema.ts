import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type VehicleDocument = HydratedDocument<Vehicle>;

export enum PlateType {
  WHITE = 'WHITE',
  YELLOW = 'YELLOW',
  NO_PLATE = 'NO_PLATE',
  OTHER = 'OTHER',
}

export enum VehicleUsage {
  NON_COMMERCIAL = 'NON_COMMERCIAL',
  COMMERCIAL_TRANSPORT = 'COMMERCIAL_TRANSPORT',
}

export function normalizeLicensePlate(plate: string): string {
  return plate.replace(/[\s.-]+/g, '').toUpperCase();
}

@Schema({ timestamps: true, collection: 'vehicles' })
export class Vehicle {
  @Prop({ type: Types.ObjectId, ref: 'Customer', required: true, index: true })
  customerId!: Types.ObjectId;

  @Prop({
    trim: true,
    set: (v?: string) => (v ? normalizeLicensePlate(v) : undefined),
  })
  licensePlate?: string;

  @Prop({
    type: String,
    enum: Object.values(PlateType),
    default: PlateType.WHITE,
  })
  plateType?: PlateType;

  @Prop({ trim: true })
  brand?: string;

  @Prop({ trim: true })
  model?: string;

  @Prop()
  manufactureYear?: number;

  @Prop({
    type: String,
    enum: Object.values(VehicleUsage),
    default: VehicleUsage.NON_COMMERCIAL,
  })
  usageType?: VehicleUsage;
}

export const VehicleSchema = SchemaFactory.createForClass(Vehicle);
VehicleSchema.index({ licensePlate: 1 }, { unique: true, sparse: true });
