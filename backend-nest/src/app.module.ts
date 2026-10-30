import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import configuration from './config/configuration';
import { ALL_ENTITIES } from './database/entities';
import { TenantContextModule } from './common/context/tenant-context.module';
import { AppController } from './app.controller';

import { AuthModule } from './modules/auth/auth.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { SurveysModule } from './modules/surveys/surveys.module';
import { PipelineModule } from './modules/pipeline/pipeline.module';
import { IntegrityModule } from './modules/integrity/integrity.module';
import { OversightModule } from './modules/oversight/oversight.module';
import { MethodologyModule } from './modules/methodology/methodology.module';
import { StorageModule } from './modules/storage/storage.module';
import { PrivacyModule } from './modules/privacy/privacy.module';
import { DiarizationModule } from './modules/diarization/diarization.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    TenantContextModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      dataSourceFactory: async (options) => {
        const dbUrl = process.env.DATABASE_URL || '';
        const usePgMem =
          dbUrl.startsWith('pg-mem') ||
          dbUrl.startsWith('sqlite') ||
          process.env.DB_DIALECT === 'pg-mem' ||
          process.env.ENVIRONMENT === 'testing';

        if (usePgMem) {
          const { newDb } = require('pg-mem');
          const memDb = newDb({ autoCreateForeignKeyIndices: true });
          memDb.public.registerFunction({
            implementation: () => 'CURRENT_TIMESTAMP',
            name: 'current_timestamp',
          });
          memDb.public.registerFunction({
            implementation: () => 'PostgreSQL 16.0 on x86_64-pc-windows-msvc',
            name: 'version',
          });
          memDb.public.registerFunction({
            implementation: () => 'field_survey_db',
            name: 'current_database',
          });

          const ds = memDb.adapters.createTypeormDataSource({
            type: 'postgres',
            entities: ALL_ENTITIES,
            synchronize: true,
          });
          await ds.initialize();
          return ds;
        }

        const dataSource = new DataSource(options!);
        await dataSource.initialize();
        return dataSource;
      },
      useFactory: (config: ConfigService) => {
        const dbUrl = config.get<string>('DATABASE_URL') || '';
        return {
          type: 'postgres',
          url: dbUrl,
          entities: ALL_ENTITIES,
          synchronize: false,
          logging: config.get<string>('LOG_LEVEL')?.toLowerCase() === 'debug',
          extra: {
            max: 20,
            connectionTimeoutMillis: 5000,
          },
        };
      },
    }),
    StorageModule,
    PrivacyModule,
    DiarizationModule,
    AuthModule,
    CampaignsModule,
    SurveysModule,
    PipelineModule,
    IntegrityModule,
    OversightModule,
    MethodologyModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
