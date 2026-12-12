import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { HealthRepository } from './health.repository';

@Controller('health')
export class HealthController {
  constructor(private readonly healthRepo: HealthRepository) {}

  @Get()
  async getHealth() {
    try {
      const ok = await this.healthRepo.checkConnection();
      if (!ok) {
        throw new Error('Unexpected response from database');
      }
      return { status: 'ok', database: 'connected' };
    } catch (err) {
      throw new ServiceUnavailableException(
        `Database connection failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
}
