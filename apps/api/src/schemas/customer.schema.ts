import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CustomerDocument = HydratedDocument<Customer>;

export enum CustomerStatus {
  NEW_INQUIRY = 'NEW_INQUIRY',
  CLOSED = 'CLOSED',
  EXPIRING_SOON = 'EXPIRING_SOON',
  RENEWED = 'RENEWED',
}

@Schema({ timestamps: true, collection: 'customers' })
export class Customer {
  @Prop({ required: true, trim: true })
  fullName!: string;

  @Prop({ required: true, unique: true, trim: true })
  phone!: string;

  @Prop({ trim: true })
  zaloName?: string;

  @Prop({ trim: true })
  tiktokHandle?: string;

  @Prop({
    type: String,
    enum: Object.values(CustomerStatus),
    default: CustomerStatus.NEW_INQUIRY,
  })
  status!: CustomerStatus;

  @Prop({ trim: true })
  notes?: string;
}

export const CustomerSchema = SchemaFactory.createForClass(Customer);

CustomerSchema.index({
  fullName: 'text',
  phone: 'text',
  tiktokHandle: 'text',
});
CustomerSchema.index({ status: 1 });
