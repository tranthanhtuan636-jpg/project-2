import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './auth/auth.module';
import { CustomersModule } from './customers/customers.module';
import { HealthController } from './health/health.controller';
import { McpModule } from './mcp/mcp.module';
import { PoliciesModule } from './policies/policies.module';
import { QuotesModule } from './quotes/quotes.module';
import { StatsModule } from './stats/stats.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri:
          config.get<string>('MONGODB_URI') ||
          'mongodb://127.0.0.1:27017/baohiemoto',
      }),
    }),
    AuthModule,
    CustomersModule,
    PoliciesModule,
    QuotesModule,
    StatsModule,
    McpModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
