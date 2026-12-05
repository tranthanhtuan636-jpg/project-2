import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { StatsService } from './stats.service';

@Controller('api/stats')
@UseGuards(JwtAuthGuard)
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get()
  getStats(
    @Query('month') month?: string,
    @Query('year') year?: string,
  ): Promise<Record<string, unknown>> {
    return this.statsService.getInsuranceStats({
      month: month && month !== 'all' ? Number(month) : undefined,
      year: year ? Number(year) : undefined,
    });
  }

  @Get('details')
  getDetails(
    @Query('type')
    type: 'revenue' | 'commission' | 'customers' | 'closed_customers' = 'customers',
    @Query('month') month?: string,
    @Query('year') year?: string,
  ): Promise<Record<string, unknown>[]> {
    return this.statsService.getStatsDetails({
      type,
      month: month && month !== 'all' ? Number(month) : undefined,
      year: year ? Number(year) : undefined,
    });
  }
}
