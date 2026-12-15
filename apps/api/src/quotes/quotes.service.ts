import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { QuoteConfig, QuoteConfigDocument } from './quote-config.schema';

@Injectable()
export class QuotesService {
  constructor(
    @InjectModel(QuoteConfig.name)
    private readonly configModel: Model<QuoteConfigDocument>,
  ) {}

  async getConfig() {
    const doc = await this.configModel.findOne({ key: 'default' }).lean();
    return doc ?? null;
  }

  async saveConfig(payload: {
    insurers: string[];
    branches: Array<{ insurer: string; name: string }>;
    rates: Array<Record<string, unknown>>;
    commissions: Array<Record<string, unknown>>;
    vehicles: Array<Record<string, unknown>>;
    tndsVehicles: Array<Record<string, unknown>>;
    tndsInsurers: Array<Record<string, unknown>>;
  }) {
    return this.configModel
      .findOneAndUpdate(
        { key: 'default' },
        { $set: { ...payload, key: 'default' } },
        { upsert: true, new: true },
      )
      .lean();
  }

  async resetConfig() {
    await this.configModel.deleteOne({ key: 'default' });
    return { reset: true };
  }
}
