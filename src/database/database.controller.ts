import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DatabaseService } from './database.service';

@ApiTags('Health')
@Controller('health')
export class DatabaseController {
  constructor(private readonly database: DatabaseService) {}

  @Get('database')
  async databaseHealth() {
    const available = await this.database.ping();
    return { status: available ? 'healthy' : 'unavailable', service: 'mongodb' };
  }
}
