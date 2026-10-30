import { Injectable, UnauthorizedException, OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';
import { v4 as uuidv4 } from 'uuid';
import { ConfigService } from '@nestjs/config';

import { User } from '../../database/entities/user.entity';
import { AccessLog } from '../../database/entities/access-log.entity';
import { LoginRequestDto, RefreshTokenRequestDto, TokenResponseDto } from './dto/auth.dto';
import { UserRole } from '../../common/enums/user-role.enum';

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(AccessLog)
    private readonly accessLogRepository: Repository<AccessLog>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      const existing = await this.userRepository.findOne({
        where: { email: 'admin@alpha.com' },
      });
      if (!existing) {
        const hashedPassword = await this.hashPassword('Admin@123456');
        const admin = this.userRepository.create({
          user_id: 'usr-admin-001',
          tenant_id: 'tenant-alpha',
          email: 'admin@alpha.com',
          hashed_password: hashedPassword,
          full_name: 'Administrator Master',
          role: UserRole.ADMIN,
          is_active: true,
          created_at: new Date(),
        });
        await this.userRepository.save(admin);
        console.log('[AuthService] Default admin account seeded: admin@alpha.com / Admin@123456 (tenant: tenant-alpha)');
      }
    } catch (err) {
      console.error('[AuthService] Failed to seed default admin:', err);
    }
  }

  async hashPassword(password: string): Promise<string> {
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });
  }

  async verifyPassword(plain: string, hash: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plain);
    } catch {
      return false;
    }
  }

  async login(dto: LoginRequestDto): Promise<TokenResponseDto> {
    const user = await this.userRepository.findOne({
      where: { email: dto.email, is_active: true },
    });

    if (!user || !(await this.verifyPassword(dto.password, user.hashed_password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = {
      sub: user.user_id,
      tenant_id: user.tenant_id,
      role: user.role,
      email: user.email,
    };

    const accessTokenExpires = this.configService.get<number>('ACCESS_TOKEN_EXPIRE_MINUTES', 30);
    const refreshTokenExpiresDays = this.configService.get<number>('REFRESH_TOKEN_EXPIRE_DAYS', 7);

    const accessToken = this.jwtService.sign(
      { ...payload, type: 'access' },
      { expiresIn: `${accessTokenExpires}m` },
    );

    const refreshToken = this.jwtService.sign(
      { ...payload, type: 'refresh' },
      { expiresIn: `${refreshTokenExpiresDays}d` },
    );

    // Audit log login event
    const log = this.accessLogRepository.create({
      log_id: uuidv4(),
      tenant_id: user.tenant_id,
      user_id: user.user_id,
      resource_type: 'auth',
      resource_id: user.user_id,
      action: 'login',
      reason: 'User successfully authenticated',
      created_at: new Date(),
    });
    await this.accessLogRepository.save(log);

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: 'bearer',
      expires_in_minutes: accessTokenExpires,
      role: user.role,
      tenant_id: user.tenant_id,
      user_id: user.user_id,
    };
  }

  async refreshToken(dto: RefreshTokenRequestDto): Promise<TokenResponseDto> {
    try {
      const payload = this.jwtService.verify(dto.refresh_token);
      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type: expected refresh token');
      }

      const user = await this.userRepository.findOne({
        where: {
          user_id: payload.sub,
          tenant_id: payload.tenant_id,
          is_active: true,
        },
      });

      if (!user) {
        throw new UnauthorizedException('User account not found or disabled');
      }

      const newPayload = {
        sub: user.user_id,
        tenant_id: user.tenant_id,
        role: user.role,
        email: user.email,
      };

      const accessTokenExpires = this.configService.get<number>('ACCESS_TOKEN_EXPIRE_MINUTES', 30);
      const refreshTokenExpiresDays = this.configService.get<number>('REFRESH_TOKEN_EXPIRE_DAYS', 7);

      const accessToken = this.jwtService.sign(
        { ...newPayload, type: 'access' },
        { expiresIn: `${accessTokenExpires}m` },
      );

      const refreshToken = this.jwtService.sign(
        { ...newPayload, type: 'refresh' },
        { expiresIn: `${refreshTokenExpiresDays}d` },
      );

      return {
        access_token: accessToken,
        refresh_token: refreshToken,
        token_type: 'bearer',
        expires_in_minutes: accessTokenExpires,
        role: user.role,
        tenant_id: user.tenant_id,
        user_id: user.user_id,
      };
    } catch (err: any) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }
}
