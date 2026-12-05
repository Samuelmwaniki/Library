import { DatabaseService } from './database.service';
export declare class DatabaseController {
    private readonly database;
    constructor(database: DatabaseService);
    databaseHealth(): Promise<{
        status: string;
        service: string;
    }>;
}
