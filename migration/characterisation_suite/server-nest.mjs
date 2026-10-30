import { NestFactory } from '@nestjs/core';
import * as argon2 from 'argon2';
import { FastApiExceptionFilter } from '../../backend-nest/dist/src/common/filters/fastapi-exception.filter.js';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from '../../backend-nest/dist/src/app.module.js';
import { Tenant } from '../../backend-nest/dist/src/database/entities/tenant.entity.js';
import { User } from '../../backend-nest/dist/src/database/entities/user.entity.js';
import { Campaign } from '../../backend-nest/dist/src/database/entities/campaign.entity.js';
import { UserRole } from '../../backend-nest/dist/src/common/enums/user-role.enum.js';
import { getDataSourceToken } from '@nestjs/typeorm';

process.env.ENVIRONMENT = 'testing';
process.env.PORT = '8000';
process.env.JWT_SECRET_KEY = 'dev_insecure_secret_key_must_be_changed_in_prod_64_bytes_len_12345678';
process.env.JWT_ALGORITHM = 'HS256';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: false });

  app.useGlobalFilters(new FastApiExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  app.enableCors({
    origin: '*',
    credentials: true,
    methods: '*',
    allowedHeaders: '*',
  });

  const ds = app.get(getDataSourceToken());

  // Seed characterisation fixtures matching Python server.py exactly
  const tenantRepo = ds.getRepository(Tenant);
  const userRepo = ds.getRepository(User);
  const campaignRepo = ds.getRepository(Campaign);

  const hashedPassword = await argon2.hash('Password123!', {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  });

  await tenantRepo.save([
    { tenant_id: 'tenant-alpha', name: 'Alpha Polling Agency', is_active: true },
    { tenant_id: 'tenant-beta', name: 'Beta Research Org', is_active: true },
  ]);

  await userRepo.save([
    {
      user_id: 'user-surveyor-a',
      tenant_id: 'tenant-alpha',
      email: 'surveyor@alpha.com',
      hashed_password: hashedPassword,
      full_name: 'Alpha Surveyor',
      role: UserRole.SURVEYOR,
      is_active: true,
    },
    {
      user_id: 'user-supervisor-a',
      tenant_id: 'tenant-alpha',
      email: 'supervisor@alpha.com',
      hashed_password: hashedPassword,
      full_name: 'Alpha Supervisor',
      role: UserRole.SUPERVISOR,
      is_active: true,
    },
    {
      user_id: 'user-surveyor-b',
      tenant_id: 'tenant-beta',
      email: 'surveyor@beta.com',
      hashed_password: hashedPassword,
      full_name: 'Beta Surveyor',
      role: UserRole.SURVEYOR,
      is_active: true,
    },
  ]);

  await campaignRepo.save([
    {
      campaign_id: 'camp-alpha-1',
      tenant_id: 'tenant-alpha',
      name: 'Alpha Ward 10 Survey',
      taxonomy_version: 'v1.0',
      is_active: true,
    },
  ]);

  await app.listen(8000);
  console.log('[NestJS Characterisation Server] Running and seeded on http://127.0.0.1:8000');
}

bootstrap();

