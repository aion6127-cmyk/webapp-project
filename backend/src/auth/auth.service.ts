import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { verifyGoogleIdToken } from './google.verify';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';

const ACCESS_TTL = process.env.ACCESS_TTL || '15m';
const REFRESH_TTL_DAYS = parseInt((process.env.REFRESH_TTL || '30d').replace('d','')) || 30;

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  private signAccess(u: { id: string; email: string | null; role: string }) {
    return this.jwt.sign(
      { sub: u.id, email: u.email || '', role: u.role },
      { expiresIn: ACCESS_TTL }
    );
  }

  private async issueRefresh(userId: string) {
    const token = crypto.randomBytes(32).toString('base64url');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 3600 * 1000);
    await this.prisma.refreshToken.create({ data: { userId, tokenHash, expiresAt } });
    return token;
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) throw new UnauthorizedException('invalid credentials');
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('invalid credentials');
    
    const token = this.signAccess({ id: user.id, email: user.email, role: user.role });
    const refreshToken = await this.issueRefresh(user.id);
    return { token, refreshToken, user: { id: user.id, email: user.email, name: user.name, role: user.role } };
  }

  async googleLogin(idToken: string) {
    // Для разработки: поддержка фейковых токенов
    if (idToken === 'fake-google-token' || idToken.startsWith('fake-')) {
      const fakeUser = {
        email: 'ivanzaec228@gmail.com',
        name: 'Иван Иванов',
        sub: '1756849774930',
        picture: 'https://lh3.googleusercontent.com/a/ACg8ocIkyIHONRE6orHasxCP4NGEDEgf9fUEl4rSLaIoQYhwJcLnKg=s96-c',
        email_verified: true
      };
      
      const user = await this.prisma.user.upsert({
        where: { email: fakeUser.email },
        update: {
          name: fakeUser.name,
          googleId: fakeUser.sub,
          avatarUrl: fakeUser.picture,
          emailVerified: true,
          status: 'ACTIVE',
          provider: 'GOOGLE',
          lastLoginAt: new Date(),
        },
        create: {
          email: fakeUser.email,
          name: fakeUser.name,
          googleId: fakeUser.sub,
          avatarUrl: fakeUser.picture,
          emailVerified: true,
          status: 'ACTIVE',
          role: 'USER',
          provider: 'GOOGLE',
          lastLoginAt: new Date(),
          color: '#9C0F62',
        },
      });

      const accessToken = this.signAccess({ id: user.id, email: user.email, role: user.role });
      const refreshToken = await this.issueRefresh(user.id);
      return { token: accessToken, refreshToken, user: { id: user.id, email: user.email, name: user.name, role: user.role } };
    }

    // Обычная логика для реальных Google токенов
    const g = await verifyGoogleIdToken(idToken);

    const randomColor = () => '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0').toUpperCase();

    // upsert по email (если уже был локальный пользователь — станет MIXED)
    const user = await this.prisma.user.upsert({
      where: { email: g.email! },
      update: {
        name: g.name ?? undefined,
        googleId: g.sub ?? undefined,
        avatarUrl: g.picture ?? undefined,
        emailVerified: !!g.email_verified,
        status: 'ACTIVE',
        provider: 'GOOGLE',
        lastLoginAt: new Date(),
      },
      create: {
        email: g.email!,
        name: g.name ?? null,
        googleId: g.sub ?? null,
        avatarUrl: g.picture ?? null,
        emailVerified: !!g.email_verified,
        status: 'ACTIVE',
        role: 'USER',
        provider: 'GOOGLE',
        lastLoginAt: new Date(),
        color: randomColor(),
      },
    });

    const accessToken = this.signAccess({ id: user.id, email: user.email, role: user.role });
    const refreshToken = await this.issueRefresh(user.id);
    return { token: accessToken, refreshToken, user: { id: user.id, email: user.email, name: user.name, role: user.role } };
  }

  async refresh(oldToken: string) {
    const tokenHash = crypto.createHash('sha256').update(oldToken).digest('hex');
    const rec = await this.prisma.refreshToken.findFirst({ where: { tokenHash, revokedAt: null } });
    if (!rec || rec.expiresAt < new Date()) throw new UnauthorizedException('invalid refresh');

    // ротация: помечаем старый, выдаём новый
    await this.prisma.refreshToken.update({ where: { id: rec.id }, data: { revokedAt: new Date() } });
    const user = await this.prisma.user.findUnique({ where: { id: rec.userId } });
    if (!user || user.status === 'DISABLED') throw new UnauthorizedException('user disabled');

    const token = this.signAccess({ id: user.id, email: user.email, role: user.role });
    const refreshToken = await this.issueRefresh(user.id);
    return { token, refreshToken };
  }

  async logout(refreshToken: string) {
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() }
    });
  }
}
