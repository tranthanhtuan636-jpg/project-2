import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { QuotesService } from './quotes.service';

@Controller('api/quotes/config')
@UseGuards(JwtAuthGuard)
export class QuotesController {
  constructor(private readonly quotesService: QuotesService) {}

  @Get()
  getConfig(): Promise<Record<string, unknown> | null> {
    return this.quotesService.getConfig() as Promise<
      Record<string, unknown> | null
    >;
  }

  @Put()
  saveConfig(
    @Body()
    body: {
      insurers: string[];
      branches: Array<{ insurer: string; name: string }>;
      rates: Array<Record<string, unknown>>;
      commissions: Array<Record<string, unknown>>;
      vehicles: Array<Record<string, unknown>>;
      tndsVehicles: Array<Record<string, unknown>>;
      tndsInsurers: Array<Record<string, unknown>>;
    },
  ): Promise<Record<string, unknown> | null> {
    return this.quotesService.saveConfig(body) as Promise<
      Record<string, unknown> | null
    >;
  }

  @Post('reset')
  resetConfig() {
    return this.quotesService.resetConfig();
  }
}
