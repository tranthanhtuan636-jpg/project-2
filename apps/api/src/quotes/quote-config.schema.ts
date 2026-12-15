import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type QuoteConfigDocument = HydratedDocument<QuoteConfig>;

@Schema({ timestamps: true, collection: 'quote_configs' })
export class QuoteConfig {
  @Prop({ required: true, unique: true, default: 'default' })
  key!: string;

  @Prop({ type: [String], default: [] })
  insurers!: string[];

  @Prop({ type: [Object], default: [] })
  branches!: Array<{ insurer: string; name: string }>;

  @Prop({ type: [Object], default: [] })
  rates!: Array<Record<string, unknown>>;

  @Prop({ type: [Object], default: [] })
  commissions!: Array<Record<string, unknown>>;

  @Prop({ type: [Object], default: [] })
  vehicles!: Array<Record<string, unknown>>;

  @Prop({ type: [Object], default: [] })
  tndsVehicles!: Array<Record<string, unknown>>;

  @Prop({ type: [Object], default: [] })
  tndsInsurers!: Array<Record<string, unknown>>;
}

export const QuoteConfigSchema = SchemaFactory.createForClass(QuoteConfig);
