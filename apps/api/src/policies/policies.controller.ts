import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { UpdatePolicyDto } from './dto/policy.dto';
import { ExpiryWindow, PoliciesService } from './policies.service';

@Controller('api/policies')
@UseGuards(JwtAuthGuard)
export class PoliciesController {
  constructor(private readonly policiesService: PoliciesService) {}

  @Get('expiring')
  getExpiring(
    @Query('window') window: ExpiryWindow = '30_days',
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
  ): Promise<Record<string, unknown>[]> {
    return this.policiesService.getExpiringPolicies({
      window,
      fromDate,
      toDate,
    });
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePolicyDto) {
    return this.policiesService.updatePolicy(id, dto);
  }
}
