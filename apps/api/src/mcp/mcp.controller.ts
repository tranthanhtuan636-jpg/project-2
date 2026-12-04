import {
  All,
  Controller,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { Request, Response } from 'express';
import { McpApiKeyGuard } from '../common/guards/mcp-api-key.guard';
import { McpRegistryService } from './mcp.service';

@Controller('mcp')
@UseGuards(McpApiKeyGuard)
export class McpController {
  constructor(private readonly mcpRegistry: McpRegistryService) {}

  @All()
  async handleMcp(@Req() req: Request, @Res() res: Response) {
    const server = this.mcpRegistry.createServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    res.on('close', () => {
      transport.close().catch(() => undefined);
      server.close().catch(() => undefined);
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  }
}
