"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mongoose_1 = require("@nestjs/mongoose");
const throttler_1 = require("@nestjs/throttler");
const core_1 = require("@nestjs/core");
const auth_module_1 = require("./auth/auth.module");
const http_exception_filter_1 = require("./common/http-exception.filter");
const database_module_1 = require("./database/database.module");
const database_controller_1 = require("./database/database.controller");
const database_config_1 = require("./database/database.config");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: (0, database_config_1.databaseEnvironmentFile)(process.env.NODE_ENV || 'development'),
                validate: database_config_1.validateDatabaseEnvironment,
            }),
            mongoose_1.MongooseModule.forRootAsync({
                inject: [config_1.ConfigService],
                useFactory: (config) => ({
                    uri: config.getOrThrow('MONGODB_URI'),
                    serverSelectionTimeoutMS: 5000,
                    connectTimeoutMS: 5000,
                    retryWrites: true,
                    retryReads: true,
                }),
            }),
            throttler_1.ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }]),
            database_module_1.DatabaseModule,
            auth_module_1.AuthModule,
        ],
        controllers: [database_controller_1.DatabaseController],
        providers: [{ provide: core_1.APP_FILTER, useClass: http_exception_filter_1.HttpExceptionFilter }],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map