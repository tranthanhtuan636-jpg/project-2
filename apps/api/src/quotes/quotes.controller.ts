import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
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

  @Post('fetch-gsheet')
  async fetchGoogleSheet(@Body() body: { url?: string }) {
    const rawUrl = (body.url || '').trim();
    const match = rawUrl.match(
      /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/,
    );
    if (!match) {
      throw new BadRequestException(
        'Link Google Sheet không hợp lệ (phải có dạng https://docs.google.com/spreadsheets/d/...)',
      );
    }
    const exportUrl = `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=xlsx`;
    const res = await fetch(exportUrl);
    if (!res.ok) {
      throw new BadRequestException(
        'Không thể tải Google Sheet. Hãy đảm bảo file đang bật chia sẻ công khai (Anyone with the link).',
      );
    }
    const arrayBuffer = await res.arrayBuffer();
    return {
      base64: Buffer.from(arrayBuffer).toString('base64'),
    };
  }
}
