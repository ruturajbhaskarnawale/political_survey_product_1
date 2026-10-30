import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../../database/entities/user.entity';
import { TenantContextService, CurrentUserContext } from '../../common/context/tenant-context.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly tenantContextService: TenantContextService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET_KEY') || 'dev_insecure_secret_key_must_be_changed_in_prod_64_bytes_len_12345678',
    });
  }

  async validate(payload: any): Promise<CurrentUserContext> {
    if (payload.type && payload.type !== 'access') {
      throw new UnauthorizedException('Invalid token type: expected access token');
    }

    if (!payload.sub || !payload.tenant_id) {
      throw new UnauthorizedException('Token missing user identity or tenant scoping');
    }

    const user = await this.userRepository.findOne({
      where: {
        user_id: payload.sub,
        tenant_id: payload.tenant_id,
        is_active: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User account inactive or not found in specified tenant');
    }

    // Set AsyncLocalStorage tenant context for current asynchronous execution trace
    this.tenantContextService.setTenantId(user.tenant_id);

    return {
      user_id: user.user_id,
      tenant_id: user.tenant_id,
      role: user.role,
      email: user.email,
    };
  }
}
