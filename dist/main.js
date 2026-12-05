"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const helmet_1 = __importDefault(require("helmet"));
const app_module_1 = require("./app.module");
const database_service_1 = require("./database/database.service");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.setGlobalPrefix('api');
    app.use((0, cookie_parser_1.default)());
    app.use((0, helmet_1.default)({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
    const configuredOrigins = (process.env.WEB_ORIGINS || process.env.WEB_ORIGIN || '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
    const allowedOrigins = new Set([
        ...configuredOrigins,
        ...(process.env.NODE_ENV !== 'production'
            ? ['http://localhost:5173', 'http://127.0.0.1:5173']
            : []),
    ]);
    app.enableCors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.has(origin)) {
                callback(null, true);
                return;
            }
            callback(null, false);
        },
        credentials: true,
        methods: ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    });
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
    }));
    const config = new swagger_1.DocumentBuilder()
        .setTitle('FolioPress Authentication API')
        .setDescription('Phase 01 authentication and user management')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
    swagger_1.SwaggerModule.setup('docs', app, swagger_1.SwaggerModule.createDocument(app, config));
    const database = app.get(database_service_1.DatabaseService);
    try {
        await database.waitForConnection();
    }
    catch (error) {
        common_1.Logger.error('Database startup check failed', error instanceof Error ? error.message : undefined, 'Bootstrap');
        await app.close();
        process.exit(1);
    }
    await app.listen(process.env.PORT || 3001);
}
bootstrap().catch((error) => {
    common_1.Logger.error('API startup failed', error instanceof Error ? error.message : undefined, 'Bootstrap');
    process.exit(1);
});
//# sourceMappingURL=main.js.map