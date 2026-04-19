import { Controller, Get } from '@nestjs/common';
import { Logger } from '@nestjs/common';

@Controller('health')
export class HealthController {
  private readonly logger = new Logger('HealthController');

  @Get()
  getHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'crm-backend',
      version: '1.0.0',
    };
  }

  @Get('ready')
  getReadiness() {
    // In a real app, check database connectivity, external services, etc.
    return {
      status: 'ready',
      timestamp: new Date().toISOString(),
      checks: {
        database: 'ok',
        cache: 'ok',
        external_services: 'ok',
      },
    };
  }
}