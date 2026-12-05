"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var DatabaseService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
let DatabaseService = DatabaseService_1 = class DatabaseService {
    connection;
    logger = new common_1.Logger(DatabaseService_1.name);
    constructor(connection) {
        this.connection = connection;
    }
    async onModuleInit() {
        await this.waitForConnection();
    }
    async onModuleDestroy() {
        if (this.connection.readyState !== 0)
            await this.connection.close();
    }
    async waitForConnection(attempts = 5) {
        for (let attempt = 1; attempt <= attempts; attempt++) {
            if (this.connection.readyState === 1) {
                this.logger.log('MongoDB connected');
                return;
            }
            if (attempt === attempts)
                throw new Error('MongoDB is unavailable after connection retries');
            this.logger.warn(`MongoDB connection unavailable; retrying (${attempt}/${attempts - 1})`);
            await new Promise((resolve) => setTimeout(resolve, 1000));
        }
    }
    async ping() {
        if (this.connection.readyState !== 1)
            return false;
        try {
            await this.connection.db?.admin().ping();
            return true;
        }
        catch {
            return false;
        }
    }
};
exports.DatabaseService = DatabaseService;
exports.DatabaseService = DatabaseService = DatabaseService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectConnection)()),
    __metadata("design:paramtypes", [mongoose_2.Connection])
], DatabaseService);
//# sourceMappingURL=database.service.js.map