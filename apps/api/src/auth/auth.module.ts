import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { McpApiKeyGuard } from '../common/guards/mcp-api-key.guard';

@Global()
@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [JwtAuthGuard, McpApiKeyGuard],
  exports: [JwtModule, JwtAuthGuard, McpApiKeyGuard],
})
export class AuthModule {}
