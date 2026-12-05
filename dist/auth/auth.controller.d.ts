import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { ChangePasswordDto, LoginDto, RecoveryDto, RegisterDto, ResetPasswordDto, UpdateProfileDto } from './dtos';
export declare class AuthController {
    private readonly auth;
    constructor(auth: AuthService);
    register(dto: RegisterDto): Promise<{
        message: string;
        verificationToken: string | undefined;
    }>;
    verifyEmail(token: string): Promise<{
        message: string;
    }>;
    login(dto: LoginDto, req: Request, res: Response): Promise<{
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
    forgotPassword(dto: RecoveryDto): Promise<{
        message: string;
    }>;
    resetPassword(dto: ResetPasswordDto): Promise<{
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
    updateMe(req: Request, dto: UpdateProfileDto): Promise<{
        id: string;
        displayName: string;
        email: string;
        bio: string;
        roles: string[];
        permissions: string[];
        emailVerified: boolean;
    }>;
    changePassword(req: Request, dto: ChangePasswordDto): Promise<{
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
