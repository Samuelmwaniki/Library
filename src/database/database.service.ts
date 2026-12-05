import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);

  constructor(@InjectConnection() private readonly connection: Connection) {}

  async onModuleInit() {
    await this.waitForConnection();
  }

  async onModuleDestroy() {
    if (this.connection.readyState !== 0) await this.connection.close();
  }

  async waitForConnection(attempts = 5): Promise<void> {
    for (let attempt = 1; attempt <= attempts; attempt++) {
      if (this.connection.readyState === 1) {
        this.logger.log('MongoDB connected');
        return;
      }
      if (attempt === attempts) throw new Error('MongoDB is unavailable after connection retries');
      this.logger.warn(`MongoDB connection unavailable; retrying (${attempt}/${attempts - 1})`);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  async ping(): Promise<boolean> {
    if (this.connection.readyState !== 1) return false;
    try {
      await this.connection.db?.admin().ping();
      return true;
    } catch {
      return false;
    }
  }
}
