import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import type { Request, Response } from 'express';
import { User } from '../schemas/user.schema';
import { Session } from '../schemas/session.schema';
import { AuditEntry } from '../schemas/audit.schema';
export declare class AuthService {
    private readonly users;
    private readonly sessionModel;
    private readonly audits;
    private readonly jwt;
    private readonly config;
    constructor(users: Model<User>, sessionModel: Model<Session>, audits: Model<AuditEntry>, jwt: JwtService, config: ConfigService);
    private hashToken;
    private accessSecret;
    private setRefreshCookie;
    private clearRefreshCookie;
    private bearer;
    private userFromRequest;
    private publicUser;
    private createSession;
    register(dto: {
        displayName: string;
        email: string;
        password: string;
    }): Promise<{
        message: string;
        verificationToken: string | undefined;
    }>;
    verifyEmail(rawToken: string): Promise<{
        message: string;
    }>;
    login(dto: {
        email: string;
        password: string;
    }, req: Request, res: Response): Promise<{
        accessToken: string;
        user: {
            id: string;
            displayName: string;
            email: string;
            bio: string;
            roles: string[];
            permissions: string[];
            emailVerified: boolean;
        };
    }>;
    refresh(req: Request, res: Response): Promise<{
        accessToken: string;
        user: {
            id: string;
            displayName: string;
            email: string;
            bio: string;
            roles: string[];
            permissions: string[];
            emailVerified: boolean;
        };
    }>;
    logout(req: Request, res: Response): Promise<{
        message: string;
    }>;
    logoutAll(req: Request, res: Response): Promise<{
        message: string;
    }>;
    forgotPassword(email: string): Promise<{
        message: string;
    }>;
    resetPassword(rawToken: string, password: string): Promise<{
        message: string;
    }>;
    me(req: Request): Promise<{
        id: string;
        displayName: string;
        email: string;
        bio: string;
        roles: string[];
        permissions: string[];
        emailVerified: boolean;
    }>;
    updateMe(req: Request, dto: {
        displayName: string;
        bio: string;
    }): Promise<{
        id: string;
        displayName: string;
        email: string;
        bio: string;
        roles: string[];
        permissions: string[];
        emailVerified: boolean;
    }>;
    changePassword(req: Request, dto: {
        currentPassword: string;
        newPassword: string;
    }): Promise<{
        message: string;
    }>;
    sessions(req: Request): Promise<{
        id: string;
        userAgent: string;
        ipAddress: string;
        createdAt: Date;
        isCurrent: boolean;
    }[]>;
    terminateSession(req: Request, id: string): Promise<{
        message: string;
    }>;
}
