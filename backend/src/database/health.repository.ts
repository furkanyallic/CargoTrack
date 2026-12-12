import { Injectable } from '@nestjs/common';
import { DatabaseService } from './database.service';

@Injectable()
export class HealthRepository {
  constructor(private readonly db: DatabaseService) {}

  async checkConnection(): Promise<boolean> {
    // DQL – verify database connectivity using Oracle's built-in DUAL table
    const result = await this.db.execute<{ OK: number }>('SELECT 1 AS ok FROM dual');
    return (result.rows?.length ?? 0) > 0 && result.rows![0].OK === 1;
  }
}
