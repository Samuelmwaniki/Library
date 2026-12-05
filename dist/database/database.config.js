"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateDatabaseEnvironment = validateDatabaseEnvironment;
exports.databaseEnvironmentFile = databaseEnvironmentFile;
function validateDatabaseEnvironment(environment) {
    const nodeEnv = String(environment.NODE_ENV || 'development');
    if (!['development', 'testing', 'production'].includes(nodeEnv)) {
        throw new Error('NODE_ENV must be development, testing, or production');
    }
    const uri = String(environment.MONGODB_URI || '').trim();
    if (!uri)
        throw new Error('MONGODB_URI is required');
    if (!/^mongodb(?:\+srv)?:\/\//.test(uri))
        throw new Error('MONGODB_URI must be a valid MongoDB connection URI');
    if (nodeEnv === 'production' && !environment.JWT_ACCESS_SECRET) {
        throw new Error('JWT_ACCESS_SECRET is required in production');
    }
    return environment;
}
function databaseEnvironmentFile(nodeEnv) {
    const environment = nodeEnv;
    const files = {
        development: '.env.development',
        testing: '.env.testing',
        production: '.env.production',
    };
    return [`.env.${environment}.local`, files[environment], '.env'];
}
//# sourceMappingURL=database.config.js.map