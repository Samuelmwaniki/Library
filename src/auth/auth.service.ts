import { BadRequestException, ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import { randomBytes, createHash } from 'crypto';
import * as argon2 from 'argon2';
import type { Request, Response } from 'express';
import { User, UserDocument } from '../schemas/user.schema';
import { Session, SessionDocument } from '../schemas/session.schema';
import { AuditEntry } from '../schemas/audit.schema';

const REFRESH_COOKIE = 'foliopress_refresh';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(Session.name) private readonly sessionModel: Model<Session>,
    @InjectModel(AuditEntry.name) private readonly audits: Model<AuditEntry>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private hashToken(token: string) { return createHash('sha256').update(token).digest('hex'); }
  private accessSecret() { return this.config.get('JWT_ACCESS_SECRET') || 'development-access-secret-change-me'; }

  private setRefreshCookie(res: Response, token: string, expiresAt: Date) {
    res.cookie(REFRESH_COOKIE, token, {
      httpOnly: true,
      secure: this.config.get('NODE_ENV') === 'production',
      sameSite: 'lax',
      expires: expiresAt,
      path: '/api/auth',
    });
  }

  private clearRefreshCookie(res: Response) {
    res.clearCookie(REFRESH_COOKIE, { httpOnly: true, secure: this.config.get('NODE_ENV') === 'production', sameSite: 'lax', path: '/api/auth' });
  }

  private bearer(req: Request) {
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) throw new UnauthorizedException('Authentication required');
    try { return this.jwt.verify(auth.slice(7), { secret: this.accessSecret() }) as { sub: string; roles: string[]; permissions: string[] }; }
    catch { throw new UnauthorizedException('Invalid or expired access token'); }
  }

  private async userFromRequest(req: Request) {
    const payload = this.bearer(req);
    const user = await this.users.findById(payload.sub);
    if (!user) throw new UnauthorizedException('Authentication required');
    return user;
  }

  private publicUser(user: UserDocument) {
    return { id: String(user._id), displayName: user.displayName, email: user.email, bio: user.bio, roles: user.roles, permissions: user.permissions, emailVerified: user.emailVerified };
  }

  private async createSession(user: UserDocument, req: Request, res: Response) {
    const raw = randomBytes(48).toString('base64url');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.sessionModel.create({ userId: user._id, refreshTokenHash: this.hashToken(raw), expiresAt, userAgent: req.headers['user-agent'] || '', ipAddress: req.ip || '' });
    this.setRefreshCookie(res, raw, expiresAt);
    const accessToken = await this.jwt.signAsync({ sub: String(user._id), roles: user.roles, permissions: user.permissions }, { secret: this.accessSecret(), expiresIn: '15m' });
    return { accessToken, user: this.publicUser(user) };
  }

  async register(dto: { displayName: string; email: string; password: string }) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.users.findOne({ email });
    if (existing) throw new ConflictException('An account with this email already exists');
    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    const rawToken = randomBytes(32).toString('base64url');
    const user = await this.users.create({ displayName: dto.displayName.trim(), email, passwordHash, roles: ['READER'], permissions: [], emailVerified: false, verificationTokenHash: this.hashToken(rawToken), verificationExpiresAt: new Date(Date.now() + 60 * 60 * 1000) });
    await this.audits.create({ userId: user._id, action: 'AUTH_REGISTER', metadata: 'registration' });
    return { message: 'Account created. Check your email to verify it.', verificationToken: process.env.NODE_ENV === 'production' ? undefined : rawToken };
  }

  async verifyEmail(rawToken: string) {
    const hash = this.hashToken(rawToken);
    const user = await this.users.findOne({ verificationTokenHash: hash }).select('+verificationExpiresAt');
    if (!user || !user.verificationExpiresAt || user.verificationExpiresAt.getTime() < Date.now()) throw new BadRequestException('The verification link is invalid or has expired');
    user.emailVerified = true;
    user.verificationTokenHash = undefined;
    user.verificationExpiresAt = undefined;
    await user.save();
    await this.audits.create({ userId: user._id, action: 'EMAIL_VERIFIED' });
    return { message: 'Email verified' };
  }

  async login(dto: { email: string; password: string }, req: Request, res: Response) {
    const user = await this.users.findOne({ email: dto.email.trim().toLowerCase() }).select('+passwordHash');
    const valid = user ? await argon2.verify(user.passwordHash, dto.password).catch(() => false) : false;
    if (!user || !valid) throw new UnauthorizedException('Invalid email or password');
    if (!user.emailVerified) throw new ForbiddenException('Email verification is required');
    await this.audits.create({ userId: user._id, action: 'AUTH_LOGIN', ipAddress: req.ip || '' });
    return this.createSession(user, req, res);
  }

  async refresh(req: Request, res: Response) {
    const raw = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (!raw) throw new UnauthorizedException('No active session');
    const hash = this.hashToken(raw);
    const session = await this.sessionModel.findOne({ refreshTokenHash: hash });
    if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now()) {
      if (session?.replacedByHash) await this.sessionModel.updateMany({ userId: session.userId }, { $set: { revokedAt: new Date() } });
      throw new UnauthorizedException('Session expired or refresh token reused');
    }
    const user = await this.users.findById(session.userId);
    if (!user) throw new UnauthorizedException('Authentication required');
    session.revokedAt = new Date();
    const rawReplacement = randomBytes(48).toString('base64url');
    const replacementHash = this.hashToken(rawReplacement);
    session.replacedByHash = replacementHash;
    await session.save();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.sessionModel.create({ userId: user._id, refreshTokenHash: replacementHash, expiresAt, userAgent: req.headers['user-agent'] || '', ipAddress: req.ip || '' });
    this.setRefreshCookie(res, rawReplacement, expiresAt);
    const accessToken = await this.jwt.signAsync({ sub: String(user._id), roles: user.roles, permissions: user.permissions }, { secret: this.accessSecret(), expiresIn: '15m' });
    return { accessToken, user: this.publicUser(user) };
  }

  async logout(req: Request, res: Response) {
    const raw = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (raw) await this.sessionModel.updateOne({ refreshTokenHash: this.hashToken(raw) }, { $set: { revokedAt: new Date() } });
    this.clearRefreshCookie(res);
    return { message: 'Signed out' };
  }

  async logoutAll(req: Request, res: Response) {
    const raw = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (raw) {
      const session = await this.sessionModel.findOne({ refreshTokenHash: this.hashToken(raw) });
      if (session) await this.sessionModel.updateMany({ userId: session.userId }, { $set: { revokedAt: new Date() } });
    }
    this.clearRefreshCookie(res);
    return { message: 'All sessions signed out' };
  }

  async forgotPassword(email: string) {
    const user = await this.users.findOne({ email: email.trim().toLowerCase() });
    if (user) {
      const raw = randomBytes(32).toString('base64url');
      user.passwordResetTokenHash = this.hashToken(raw);
      user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();
    }
    return { message: 'If an account exists for that email, a reset link has been sent.' };
  }

  async resetPassword(rawToken: string, password: string) {
    const hash = this.hashToken(rawToken);
    const user = await this.users.findOne({ passwordResetTokenHash: hash }).select('+passwordResetExpiresAt');
    if (!user || !user.passwordResetExpiresAt || user.passwordResetExpiresAt.getTime() < Date.now()) throw new BadRequestException('The reset link is invalid or has expired');
    user.passwordHash = await argon2.hash(password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    await user.save();
    await this.sessionModel.updateMany({ userId: user._id }, { $set: { revokedAt: new Date() } });
    await this.audits.create({ userId: user._id, action: 'PASSWORD_RESET' });
    return { message: 'Password updated' };
  }

  async me(req: Request) { return this.publicUser(await this.userFromRequest(req)); }

  async updateMe(req: Request, dto: { displayName: string; bio: string }) {
    const user = await this.userFromRequest(req);
    if (dto.displayName) user.displayName = dto.displayName.trim();
    if (typeof dto.bio === 'string') user.bio = dto.bio;
    await user.save();
    await this.audits.create({ userId: user._id, action: 'PROFILE_UPDATED' });
    return this.publicUser(user);
  }

  async changePassword(req: Request, dto: { currentPassword: string; newPassword: string }) {
    const requestingUser = await this.userFromRequest(req);
    const account = await this.users.findById(requestingUser._id).select('+passwordHash') as UserDocument | null;
    if (!account || !(await argon2.verify(account.passwordHash, dto.currentPassword).catch(() => false))) throw new BadRequestException('Current password is incorrect');
    account.passwordHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    await account.save();
    await this.sessionModel.updateMany({ userId: account._id }, { $set: { revokedAt: new Date() } });
    return { message: 'Password changed. Sign in again.' };
  }

  async sessions(req: Request) {
    const user = await this.userFromRequest(req);
    const active = await this.sessionModel.find({ userId: user._id, revokedAt: null, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 });
    return active.map((session) => ({ id: String(session._id), userAgent: session.userAgent, ipAddress: session.ipAddress, createdAt: new Date(), isCurrent: false }));
  }

  async terminateSession(req: Request, id: string) {
    const user = await this.userFromRequest(req);
    const result = await this.sessionModel.updateOne({ _id: id, userId: user._id }, { $set: { revokedAt: new Date() } });
    if (result.matchedCount === 0) throw new ForbiddenException('Session not found');
    return { message: 'Session terminated' };
  }
}
