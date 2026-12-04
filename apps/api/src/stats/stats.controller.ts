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
  ) {
    return this.statsService.getInsuranceStats({
      month: month ? Number(month) : undefined,
      year: year ? Number(year) : undefined,
    });
  }
}
