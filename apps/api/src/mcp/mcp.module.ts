import { Module } from '@nestjs/common';
import { CustomersModule } from '../customers/customers.module';
import { PoliciesModule } from '../policies/policies.module';
import { StatsModule } from '../stats/stats.module';
import { McpController } from './mcp.controller';
import { McpRegistryService } from './mcp.service';

@Module({
  imports: [CustomersModule, PoliciesModule, StatsModule],
  controllers: [McpController],
  providers: [McpRegistryService],
})
export class McpModule {}
