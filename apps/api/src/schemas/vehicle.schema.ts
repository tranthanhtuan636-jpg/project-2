import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type VehicleDocument = HydratedDocument<Vehicle>;

export enum PlateType {
  WHITE = 'WHITE',
  YELLOW = 'YELLOW',
}

export function normalizeLicensePlate(plate: string): string {
  return plate.replace(/[\s.-]+/g, '').toUpperCase();
}

@Schema({ timestamps: true, collection: 'vehicles' })
export class Vehicle {
  @Prop({ type: Types.ObjectId, ref: 'Customer', required: true, index: true })
  customerId!: Types.ObjectId;

  @Prop({
    required: true,
    unique: true,
    trim: true,
    set: normalizeLicensePlate,
  })
  licensePlate!: string;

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

  @Prop({ trim: true })
  chassisNumber?: string;

  @Prop({ trim: true })
  engineNumber?: string;
}

export const VehicleSchema = SchemaFactory.createForClass(Vehicle);
