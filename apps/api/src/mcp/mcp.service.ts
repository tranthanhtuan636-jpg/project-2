import { Injectable } from '@nestjs/common';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { CustomersService } from '../customers/customers.service';
import { PoliciesService } from '../policies/policies.service';
import { CustomerSource, CustomerStatus } from '../schemas/customer.schema';
import { InsuranceType, PaymentStatus } from '../schemas/policy.schema';
import { PlateType, VehicleUsage } from '../schemas/vehicle.schema';
import { StatsService } from '../stats/stats.service';

@Injectable()
export class McpRegistryService {
  constructor(
    private readonly customersService: CustomersService,
    private readonly policiesService: PoliciesService,
    private readonly statsService: StatsService,
  ) {}

  createServer(): McpServer {
    const server = new McpServer({
      name: 'baohiemototoanquoc-crm',
      version: '1.0.0',
    });

    const jsonResult = (data: unknown) => ({
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(data, null, 2),
        },
      ],
    });

    const registerTool = (
      name: string,
      description: string,
      schema: Record<string, z.ZodTypeAny>,
      handler: (args: Record<string, unknown>) => Promise<unknown>,
    ) => {
      (
        server.tool as unknown as (
          n: string,
          d: string,
          s: Record<string, z.ZodTypeAny>,
          h: (args: Record<string, unknown>) => Promise<ReturnType<typeof jsonResult>>,
        ) => void
      )(name, description, schema, async (args) => jsonResult(await handler(args)));
    };

    registerTool(
      'search_customers',
      'Tìm kiếm khách hàng bảo hiểm ô tô theo tên, SĐT, TikTok handle, biển số xe hoặc trạng thái.',
      {
        query: z.string().optional(),
        status: z.nativeEnum(CustomerStatus).optional(),
        limit: z.number().int().min(1).max(100).optional(),
      },
      async (args) =>
        this.customersService.searchCustomers(
          args as { query?: string; status?: CustomerStatus; limit?: number },
        ),
    );

    registerTool(
      'create_customer_with_vehicle_and_policy',
      'Tạo mới khách hàng (hoặc gắn vào khách hàng đã có theo SĐT) kèm thông tin xe và hợp đồng bảo hiểm.',
      {
        customer: z.object({
          fullName: z.string(),
          phone: z.string(),
          status: z.nativeEnum(CustomerStatus).optional(),
          source: z.nativeEnum(CustomerSource).optional(),
          receivedDate: z.string().optional(),
          notes: z.string().optional(),
        }),
        vehicle: z
          .object({
            licensePlate: z.string().optional(),
            plateType: z.nativeEnum(PlateType).optional(),
            brand: z.string().optional(),
            model: z.string().optional(),
            manufactureYear: z.number().int().optional(),
            usageType: z.nativeEnum(VehicleUsage).optional(),
          })
          .optional(),
        policy: z
          .object({
            insuranceType: z.nativeEnum(InsuranceType),
            insurerName: z.string(),
            closedDate: z.string().optional(),
            startDate: z.string(),
            endDate: z.string(),
            premiumAmount: z.number().min(0),
            commissionRate: z.number().min(0).optional(),
            commissionAmount: z.number().min(0).optional(),
            paymentStatus: z.nativeEnum(PaymentStatus).optional(),
            isRenewed: z.boolean().optional(),
            notes: z.string().optional(),
          })
          .optional(),
      },
      async (args) =>
        this.customersService.createCustomerBundle(args as never),
    );

    registerTool(
      'update_customer',
      'Cập nhật thông tin hoặc trạng thái khách hàng (NEW_INQUIRY, CLOSED, EXPIRING_SOON, RENEWED).',
      {
        customerId: z.string(),
        fullName: z.string().optional(),
        phone: z.string().optional(),
        zaloName: z.string().optional(),
        tiktokHandle: z.string().optional(),
        status: z.nativeEnum(CustomerStatus).optional(),
        notes: z.string().optional(),
      },
      async (args) => {
        const { customerId, ...rest } = args as { customerId: string };
        return this.customersService.updateCustomer(customerId, rest);
      },
    );

    registerTool(
      'update_policy',
      'Cập nhật hợp đồng bảo hiểm (phí, hoa hồng, ngày hết hạn, đánh dấu đã gia hạn).',
      {
        policyId: z.string(),
        insuranceType: z.nativeEnum(InsuranceType).optional(),
        insurerName: z.string().optional(),
        policyNumber: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        premiumAmount: z.number().min(0).optional(),
        commissionAmount: z.number().min(0).optional(),
        isRenewed: z.boolean().optional(),
        notes: z.string().optional(),
      },
      async (args) => {
        const { policyId, ...rest } = args as { policyId: string };
        return this.policiesService.updatePolicy(policyId, rest);
      },
    );

    registerTool(
      'delete_record',
      'Xóa bản ghi khách hàng, xe hoặc hợp đồng theo ID.',
      {
        targetType: z.enum(['customer', 'vehicle', 'policy']),
        id: z.string(),
      },
      async (args) => {
        const { targetType, id } = args as {
          targetType: 'customer' | 'vehicle' | 'policy';
          id: string;
        };
        return this.customersService.deleteRecord(targetType, id);
      },
    );

    registerTool(
      'get_expiring_policies',
      'Lấy danh sách hợp đồng bảo hiểm sắp hết hạn hoặc quá hạn chưa gia hạn.',
      {
        window: z.enum(['today', '7_days', '30_days', 'overdue', 'custom']),
        fromDate: z.string().optional(),
        toDate: z.string().optional(),
      },
      async (args) =>
        this.policiesService.getExpiringPolicies(
          args as {
            window: 'today' | '7_days' | '30_days' | 'overdue' | 'custom';
            fromDate?: string;
            toDate?: string;
          },
        ),
    );

    registerTool(
      'get_insurance_stats',
      'Thống kê doanh thu, hoa hồng, số lượng xe và phân bổ loại bảo hiểm theo tháng/năm.',
      {
        month: z.number().int().min(1).max(12).optional(),
        year: z.number().int().min(2020).max(2100).optional(),
      },
      async (args) =>
        this.statsService.getInsuranceStats(
          args as { month?: number; year?: number },
        ),
    );

    return server;
  }
}
