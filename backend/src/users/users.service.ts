import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ListUsersDto } from './dto/list-users.dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private prisma: PrismaService) {}

  async list(q: ListUsersDto) {
    try {
      this.logger.log(`Listing users with query: ${JSON.stringify(q)}`);
      
      const where: any = {};
      
      if (q.search) {
        where.OR = [
          { email: { contains: q.search, mode: 'insensitive' } },
          { name: { contains: q.search, mode: 'insensitive' } },
        ];
      }
      
      if (q.provider && q.provider !== 'any') {
        if (q.provider === 'google') {
          where.googleId = { not: null };
          where.passwordHash = null;
        } else if (q.provider === 'local') {
          where.passwordHash = { not: null };
          where.googleId = null;
        } else if (q.provider === 'mixed') {
          where.googleId = { not: null };
          where.passwordHash = { not: null };
        }
      }

      const [total, raw] = await Promise.all([
        this.prisma.user.count({ where }),
        this.prisma.user.findMany({
          where,
          skip: (q.page - 1) * q.pageSize,
          take: q.pageSize,
          orderBy: { [q.sort]: q.order },
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            status: true,
            createdAt: true,
            lastLoginAt: true,
            googleId: true,
            passwordHash: true,
            color: true,
          },
        }),
      ]);

      const items = raw.map(u => ({
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role,
        status: u.status,
        color: u.color,
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt,
        provider: u.googleId && u.passwordHash ? 'MIXED' : u.googleId ? 'GOOGLE' : u.passwordHash ? 'LOCAL' : 'UNKNOWN',
      }));

      this.logger.log(`Found ${items.length} users out of ${total} total`);
      return { items, total, page: q.page, pageSize: q.pageSize };
    } catch (error) {
      this.logger.error(`Error listing users: ${error.message}`, error.stack);
      throw error;
    }
  }

  async create(dto: CreateUserDto) {
    try {
      this.logger.log(`Creating user: ${JSON.stringify(dto)}`);
      const randomColor = () => '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0').toUpperCase();
      return await this.prisma.user.upsert({
        where: { email: dto.email },
        update: {
          name: dto.name ?? undefined,
          role: dto.role ?? undefined,
          color: dto.color ?? undefined,
        },
        create: {
          email: dto.email,
          name: dto.name,
          role: dto.role ?? 'USER',
          status: 'PENDING',
          color: dto.color ?? randomColor(),
        },
      });
    } catch (error) {
      this.logger.error(`Error creating user: ${error.message}`, error.stack);
      throw error;
    }
  }

  async get(id: string) {
    try {
      this.logger.log(`Getting user with ID: ${id}`);
      const user = await this.prisma.user.findUnique({ where: { id } });
      if (!user) {
        this.logger.warn(`User not found: ${id}`);
      }
      return user;
    } catch (error) {
      this.logger.error(`Error getting user ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async update(id: string, dto: UpdateUserDto) {
    try {
      this.logger.log(`Updating user ${id}: ${JSON.stringify(dto)}`);
      return await this.prisma.user.update({ where: { id }, data: dto });
    } catch (error) {
      this.logger.error(`Error updating user ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async remove(id: string) {
    try {
      this.logger.log(`Removing user ${id}`);
      return await this.prisma.user.delete({ where: { id } });
    } catch (error) {
      this.logger.error(`Error removing user ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getAdmin(id: string) {
    try {
      this.logger.log(`Getting admin details for user ${id}`);
      const user = await this.prisma.user.findUnique({ 
        where: { id },
        select: {
          id: true,
          email: true,
          nickname: true,
          avatarUrl: true,
          color: true,
          level: true,
          xp: true,
          territoriesCount: true,
          territoriesArea: true,
          lastTerritories: true,
          createdAt: true,
          updatedAt: true
        }
      });
      
      if (!user) {
        this.logger.warn(`Admin user not found: ${id}`);
      }
      
      return user;
    } catch (error) {
      this.logger.error(`Error getting admin user ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async updateAdmin(id: string, dto: UpdateUserDto) {
    try {
      this.logger.log(`Updating admin user ${id}: ${JSON.stringify(dto)}`);
      return await this.prisma.user.update({ 
        where: { id }, 
        data: {
          nickname: dto.nickname,
          avatarUrl: dto.avatarUrl,
          color: dto.colorHex,
          level: dto.level,
          xp: dto.xp,
          territoriesCount: dto.territoriesCount,
          territoriesArea: dto.territoriesArea,
          lastTerritories: dto.lastTerritories
        }
      });
    } catch (error) {
      this.logger.error(`Error updating admin user ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }
}