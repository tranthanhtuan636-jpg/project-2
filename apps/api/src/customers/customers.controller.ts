import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CustomerStatus } from '../schemas/customer.schema';
import { CustomersService } from './customers.service';
import {
  CreateCustomerBundleDto,
  CreatePolicyInputDto,
  CreateVehicleInputDto,
  UpdateCustomerDto,
} from './dto/customer.dto';

@Controller('api/customers')
@UseGuards(JwtAuthGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  search(
    @Query('query') query?: string,
    @Query('status') status?: CustomerStatus,
    @Query('limit') limit?: string,
  ): Promise<Record<string, unknown>[]> {
    return this.customersService.searchCustomers({
      query,
      status,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post()
  createBundle(@Body() dto: CreateCustomerBundleDto) {
    return this.customersService.createCustomerBundle(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCustomerDto) {
    return this.customersService.updateCustomer(id, dto);
  }

  @Post(':id/vehicles')
  addVehicle(@Param('id') id: string, @Body() dto: CreateVehicleInputDto) {
    return this.customersService.addVehicle(id, dto);
  }

  @Patch('vehicles/:vehicleId')
  updateVehicle(
    @Param('vehicleId') vehicleId: string,
    @Body() dto: CreateVehicleInputDto,
  ) {
    return this.customersService.updateVehicle(vehicleId, dto);
  }

  @Post(':id/policies')
  addPolicy(@Param('id') id: string, @Body() dto: CreatePolicyInputDto) {
    return this.customersService.addPolicy(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.customersService.deleteRecord('customer', id);
  }
}
