import { Body, Controller, Delete, Get, Param, Patch, Post, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { ChangePasswordDto, LoginDto, RecoveryDto, RegisterDto, ResetPasswordDto, UpdateProfileDto } from './dtos';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register') register(@Body() dto: RegisterDto) { return this.auth.register(dto); }
  @Post('verify-email') verifyEmail(@Body('token') token: string) { return this.auth.verifyEmail(token); }
  @Post('login') login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) { return this.auth.login(dto, req, res); }
  @Post('refresh') refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) { return this.auth.refresh(req, res); }
  @Post('logout') logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) { return this.auth.logout(req, res); }
  @Post('logout-all') logoutAll(@Req() req: Request, @Res({ passthrough: true }) res: Response) { return this.auth.logoutAll(req, res); }
  @Post('forgot-password') forgotPassword(@Body() dto: RecoveryDto) { return this.auth.forgotPassword(dto.email); }
  @Post('reset-password') resetPassword(@Body() dto: ResetPasswordDto) { return this.auth.resetPassword(dto.token, dto.password); }

  @Get('me') me(@Req() req: Request) { return this.auth.me(req); }
  @Patch('me') updateMe(@Req() req: Request, @Body() dto: UpdateProfileDto) { return this.auth.updateMe(req, dto); }
  @Post('change-password') changePassword(@Req() req: Request, @Body() dto: ChangePasswordDto) { return this.auth.changePassword(req, dto); }
  @Get('sessions') sessions(@Req() req: Request) { return this.auth.sessions(req); }
  @Delete('sessions/:id') terminateSession(@Req() req: Request, @Param('id') id: string) { return this.auth.terminateSession(req, id); }
}
