import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';

import { AppModule } from './app.module';
import { FastApiExceptionFilter } from './common/filters/fastapi-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global FastAPI-compatible Exception Filter
  app.useGlobalFilters(new FastApiExceptionFilter());

  // Global Validation Pipe reproducing FastAPI 422 error structures
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  // CORS Configuration matching FastAPI exactly
  app.enableCors({
    origin: '*',
    credentials: true,
    methods: '*',
    allowedHeaders: '*',
  });

  // Swagger OpenAPI generation (matches FastAPI /docs)
  const config = new DocumentBuilder()
    .setTitle('AI Political Field Survey Engine - Backend API')
    .setDescription(
      'Multi-tenant, evidence-backed API for field survey capture, DPDP consent, and tamper-evident audio processing.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || configService.get<number>('port') || 8000;

  await app.listen(port);
  console.log(`[NestJS] Application running on http://127.0.0.1:${port}`);
  console.log(`[NestJS] OpenAPI documentation available at http://127.0.0.1:${port}/docs`);
}

bootstrap();

