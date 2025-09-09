import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class JwtGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const auth = req.headers['authorization'] || '';
    const token = String(auth).replace(/^Bearer\s+/i, '').trim();
    if (!token) throw new UnauthorizedException();
    try {
      const payload: any = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');
      if (payload?.sub) req.user = payload;
      else throw new Error('bad jwt');
      if (req.user?.role === 'ADMIN_DISABLED') throw new ForbiddenException();
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
