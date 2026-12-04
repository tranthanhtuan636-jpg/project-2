import {
  Body,
  Controller,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { IsString, MinLength } from 'class-validator';

class LoginDto {
  @IsString()
  @MinLength(1)
  password!: string;
}

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  @Post('login')
  async login(@Body() dto: LoginDto) {
    const adminPassword = this.configService.get<string>('ADMIN_PASSWORD');
    if (!adminPassword || dto.password !== adminPassword) {
      throw new UnauthorizedException('Mật khẩu không đúng');
    }

    const accessToken = await this.jwtService.signAsync(
      { role: 'admin', sub: 'owner' },
      {
        secret: this.configService.get<string>('JWT_SECRET'),
        expiresIn: '7d',
      },
    );

    return { accessToken };
  }
}
