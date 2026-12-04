import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class McpApiKeyGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expectedKey = this.configService.get<string>('MCP_API_KEY');
    if (!expectedKey) {
      throw new UnauthorizedException('MCP_API_KEY chưa được cấu hình');
    }

    const request = context.switchToHttp().getRequest<Request>();
    const headerKey = request.headers['x-api-key'];
    const authHeader = request.headers.authorization;
    const bearerKey = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : undefined;

    const providedKey =
      (Array.isArray(headerKey) ? headerKey[0] : headerKey) || bearerKey;

    if (!providedKey || providedKey !== expectedKey) {
      throw new UnauthorizedException('MCP API Key không hợp lệ');
    }
    return true;
  }
}
