import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Customer, CustomerSchema } from '../schemas/customer.schema';
import {
  InsurancePolicy,
  InsurancePolicySchema,
} from '../schemas/policy.schema';
import { Vehicle, VehicleSchema } from '../schemas/vehicle.schema';
import { PoliciesController } from './policies.controller';
import { PoliciesService } from './policies.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: InsurancePolicy.name, schema: InsurancePolicySchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Vehicle.name, schema: VehicleSchema },
    ]),
  ],
  controllers: [PoliciesController],
  providers: [PoliciesService],
  exports: [PoliciesService],
})
export class PoliciesModule {}
