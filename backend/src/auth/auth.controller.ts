import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { IsEmail, IsString } from 'class-validator';
import { AuthService } from './auth.service';

class LoginDto { @IsEmail() email!: string; @IsString() password!: string; }
class GoogleDto { @IsString() idToken!: string; }
class RefreshDto { @IsString() refreshToken!: string; }

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('login')
  login(@Body() dto: LoginDto) { 
    return this.auth.login(dto.email, dto.password); 
  }

  @Post('google')
  @HttpCode(201)
  google(@Body() dto: GoogleDto) { 
    return this.auth.googleLogin(dto.idToken); 
  }

  @Post('refresh')
  @HttpCode(200)
  refresh(@Body() dto: RefreshDto) { 
    return this.auth.refresh(dto.refreshToken); 
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Body() dto: RefreshDto) { 
    await this.auth.logout(dto.refreshToken); 
    return; 
  }
}
