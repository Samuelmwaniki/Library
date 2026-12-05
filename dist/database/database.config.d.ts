export type EnvironmentName = 'development' | 'testing' | 'production';
export declare function validateDatabaseEnvironment(environment: Record<string, unknown>): Record<string, unknown>;
export declare function databaseEnvironmentFile(nodeEnv: string): string[];
