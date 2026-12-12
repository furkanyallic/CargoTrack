import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { HealthController } from './health.controller';
import { HealthRepository } from './health.repository';

@Global()
@Module({
  controllers: [HealthController],
  providers: [DatabaseService, HealthRepository],
  exports: [DatabaseService],
})
export class DatabaseModule {}
