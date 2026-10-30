import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly configService: ConfigService) {}

  @Get('health')
  @ApiOperation({ summary: 'Health check endpoint' })
  healthCheck() {
    return {
      status: 'healthy',
      environment: this.configService.get<string>('ENVIRONMENT', 'development'),
      database: 'connected',
      storage_backend: this.configService.get<string>('STORAGE_BACKEND', 'local'),
    };
  }
}
