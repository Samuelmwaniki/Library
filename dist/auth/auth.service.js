"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mongoose_1 = require("@nestjs/mongoose");
const jwt_1 = require("@nestjs/jwt");
const mongoose_2 = require("mongoose");
const crypto_1 = require("crypto");
const argon2 = __importStar(require("argon2"));
const user_schema_1 = require("../schemas/user.schema");
const session_schema_1 = require("../schemas/session.schema");
const audit_schema_1 = require("../schemas/audit.schema");
const REFRESH_COOKIE = 'foliopress_refresh';
let AuthService = class AuthService {
    users;
    sessionModel;
    audits;
    jwt;
    config;
    constructor(users, sessionModel, audits, jwt, config) {
        this.users = users;
        this.sessionModel = sessionModel;
        this.audits = audits;
        this.jwt = jwt;
        this.config = config;
    }
    hashToken(token) { return (0, crypto_1.createHash)('sha256').update(token).digest('hex'); }
    accessSecret() { return this.config.get('JWT_ACCESS_SECRET') || 'development-access-secret-change-me'; }
    setRefreshCookie(res, token, expiresAt) {
        res.cookie(REFRESH_COOKIE, token, {
            httpOnly: true,
            secure: this.config.get('NODE_ENV') === 'production',
            sameSite: 'lax',
            expires: expiresAt,
            path: '/api/auth',
        });
    }
    clearRefreshCookie(res) {
        res.clearCookie(REFRESH_COOKIE, { httpOnly: true, secure: this.config.get('NODE_ENV') === 'production', sameSite: 'lax', path: '/api/auth' });
    }
    bearer(req) {
        const auth = req.headers.authorization;
        if (!auth?.startsWith('Bearer '))
            throw new common_1.UnauthorizedException('Authentication required');
        try {
            return this.jwt.verify(auth.slice(7), { secret: this.accessSecret() });
        }
        catch {
            throw new common_1.UnauthorizedException('Invalid or expired access token');
        }
    }
    async userFromRequest(req) {
        const payload = this.bearer(req);
        const user = await this.users.findById(payload.sub);
        if (!user)
            throw new common_1.UnauthorizedException('Authentication required');
        return user;
    }
    publicUser(user) {
        return { id: String(user._id), displayName: user.displayName, email: user.email, bio: user.bio, roles: user.roles, permissions: user.permissions, emailVerified: user.emailVerified };
    }
    async createSession(user, req, res) {
        const raw = (0, crypto_1.randomBytes)(48).toString('base64url');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await this.sessionModel.create({ userId: user._id, refreshTokenHash: this.hashToken(raw), expiresAt, userAgent: req.headers['user-agent'] || '', ipAddress: req.ip || '' });
        this.setRefreshCookie(res, raw, expiresAt);
        const accessToken = await this.jwt.signAsync({ sub: String(user._id), roles: user.roles, permissions: user.permissions }, { secret: this.accessSecret(), expiresIn: '15m' });
        return { accessToken, user: this.publicUser(user) };
    }
    async register(dto) {
        const email = dto.email.trim().toLowerCase();
        const existing = await this.users.findOne({ email });
        if (existing)
            throw new common_1.ConflictException('An account with this email already exists');
        const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
        const rawToken = (0, crypto_1.randomBytes)(32).toString('base64url');
        const user = await this.users.create({ displayName: dto.displayName.trim(), email, passwordHash, roles: ['READER'], permissions: [], emailVerified: false, verificationTokenHash: this.hashToken(rawToken), verificationExpiresAt: new Date(Date.now() + 60 * 60 * 1000) });
        await this.audits.create({ userId: user._id, action: 'AUTH_REGISTER', metadata: 'registration' });
        return { message: 'Account created. Check your email to verify it.', verificationToken: process.env.NODE_ENV === 'production' ? undefined : rawToken };
    }
    async verifyEmail(rawToken) {
        const hash = this.hashToken(rawToken);
        const user = await this.users.findOne({ verificationTokenHash: hash }).select('+verificationExpiresAt');
        if (!user || !user.verificationExpiresAt || user.verificationExpiresAt.getTime() < Date.now())
            throw new common_1.BadRequestException('The verification link is invalid or has expired');
        user.emailVerified = true;
        user.verificationTokenHash = undefined;
        user.verificationExpiresAt = undefined;
        await user.save();
        await this.audits.create({ userId: user._id, action: 'EMAIL_VERIFIED' });
        return { message: 'Email verified' };
    }
    async login(dto, req, res) {
        const user = await this.users.findOne({ email: dto.email.trim().toLowerCase() }).select('+passwordHash');
        const valid = user ? await argon2.verify(user.passwordHash, dto.password).catch(() => false) : false;
        if (!user || !valid)
            throw new common_1.UnauthorizedException('Invalid email or password');
        if (!user.emailVerified)
            throw new common_1.ForbiddenException('Email verification is required');
        await this.audits.create({ userId: user._id, action: 'AUTH_LOGIN', ipAddress: req.ip || '' });
        return this.createSession(user, req, res);
    }
    async refresh(req, res) {
        const raw = req.cookies?.[REFRESH_COOKIE];
        if (!raw)
            throw new common_1.UnauthorizedException('No active session');
        const hash = this.hashToken(raw);
        const session = await this.sessionModel.findOne({ refreshTokenHash: hash });
        if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now()) {
            if (session?.replacedByHash)
                await this.sessionModel.updateMany({ userId: session.userId }, { $set: { revokedAt: new Date() } });
            throw new common_1.UnauthorizedException('Session expired or refresh token reused');
        }
        const user = await this.users.findById(session.userId);
        if (!user)
            throw new common_1.UnauthorizedException('Authentication required');
        session.revokedAt = new Date();
        const rawReplacement = (0, crypto_1.randomBytes)(48).toString('base64url');
        const replacementHash = this.hashToken(rawReplacement);
        session.replacedByHash = replacementHash;
        await session.save();
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await this.sessionModel.create({ userId: user._id, refreshTokenHash: replacementHash, expiresAt, userAgent: req.headers['user-agent'] || '', ipAddress: req.ip || '' });
        this.setRefreshCookie(res, rawReplacement, expiresAt);
        const accessToken = await this.jwt.signAsync({ sub: String(user._id), roles: user.roles, permissions: user.permissions }, { secret: this.accessSecret(), expiresIn: '15m' });
        return { accessToken, user: this.publicUser(user) };
    }
    async logout(req, res) {
        const raw = req.cookies?.[REFRESH_COOKIE];
        if (raw)
            await this.sessionModel.updateOne({ refreshTokenHash: this.hashToken(raw) }, { $set: { revokedAt: new Date() } });
        this.clearRefreshCookie(res);
        return { message: 'Signed out' };
    }
    async logoutAll(req, res) {
        const raw = req.cookies?.[REFRESH_COOKIE];
        if (raw) {
            const session = await this.sessionModel.findOne({ refreshTokenHash: this.hashToken(raw) });
            if (session)
                await this.sessionModel.updateMany({ userId: session.userId }, { $set: { revokedAt: new Date() } });
        }
        this.clearRefreshCookie(res);
        return { message: 'All sessions signed out' };
    }
    async forgotPassword(email) {
        const user = await this.users.findOne({ email: email.trim().toLowerCase() });
        if (user) {
            const raw = (0, crypto_1.randomBytes)(32).toString('base64url');
            user.passwordResetTokenHash = this.hashToken(raw);
            user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
            await user.save();
        }
        return { message: 'If an account exists for that email, a reset link has been sent.' };
    }
    async resetPassword(rawToken, password) {
        const hash = this.hashToken(rawToken);
        const user = await this.users.findOne({ passwordResetTokenHash: hash }).select('+passwordResetExpiresAt');
        if (!user || !user.passwordResetExpiresAt || user.passwordResetExpiresAt.getTime() < Date.now())
            throw new common_1.BadRequestException('The reset link is invalid or has expired');
        user.passwordHash = await argon2.hash(password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
        user.passwordResetTokenHash = undefined;
        user.passwordResetExpiresAt = undefined;
        await user.save();
        await this.sessionModel.updateMany({ userId: user._id }, { $set: { revokedAt: new Date() } });
        await this.audits.create({ userId: user._id, action: 'PASSWORD_RESET' });
        return { message: 'Password updated' };
    }
    async me(req) { return this.publicUser(await this.userFromRequest(req)); }
    async updateMe(req, dto) {
        const user = await this.userFromRequest(req);
        if (dto.displayName)
            user.displayName = dto.displayName.trim();
        if (typeof dto.bio === 'string')
            user.bio = dto.bio;
        await user.save();
        await this.audits.create({ userId: user._id, action: 'PROFILE_UPDATED' });
        return this.publicUser(user);
    }
    async changePassword(req, dto) {
        const requestingUser = await this.userFromRequest(req);
        const account = await this.users.findById(requestingUser._id).select('+passwordHash');
        if (!account || !(await argon2.verify(account.passwordHash, dto.currentPassword).catch(() => false)))
            throw new common_1.BadRequestException('Current password is incorrect');
        account.passwordHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
        await account.save();
        await this.sessionModel.updateMany({ userId: account._id }, { $set: { revokedAt: new Date() } });
        return { message: 'Password changed. Sign in again.' };
    }
    async sessions(req) {
        const user = await this.userFromRequest(req);
        const active = await this.sessionModel.find({ userId: user._id, revokedAt: null, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 });
        return active.map((session) => ({ id: String(session._id), userAgent: session.userAgent, ipAddress: session.ipAddress, createdAt: new Date(), isCurrent: false }));
    }
    async terminateSession(req, id) {
        const user = await this.userFromRequest(req);
        const result = await this.sessionModel.updateOne({ _id: id, userId: user._id }, { $set: { revokedAt: new Date() } });
        if (result.matchedCount === 0)
            throw new common_1.ForbiddenException('Session not found');
        return { message: 'Session terminated' };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(1, (0, mongoose_1.InjectModel)(session_schema_1.Session.name)),
    __param(2, (0, mongoose_1.InjectModel)(audit_schema_1.AuditEntry.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        jwt_1.JwtService,
        config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map