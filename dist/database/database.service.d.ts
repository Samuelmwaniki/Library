import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Connection } from 'mongoose';
export declare class DatabaseService implements OnModuleInit, OnModuleDestroy {
    private readonly connection;
    private readonly logger;
    constructor(connection: Connection);
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    waitForConnection(attempts?: number): Promise<void>;
    ping(): Promise<boolean>;
}
