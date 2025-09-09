import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, UpdateUserDto, CreateRouteDto } from './dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ==== USERS CRUD ====
  async getUsers() {
    try {
      return await this.prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      this.logger.error(`Error getting users: ${error.message}`, error.stack);
      throw error;
    }
  }

  async createUser(createUserDto: CreateUserDto) {
    try {
      const { email, name, role, password, color } = createUserDto;
      
      if (!email) {
        throw new BadRequestException('Email is required');
      }

      const data: any = {
        email: email.toLowerCase(),
        name: name || null,
        role: role || 'USER',
        status: 'PENDING',
        color: color || '#00BCD4'
      };

      // Если пароль указан, хешируем его
      if (password) {
        data.passwordHash = await bcrypt.hash(password, 10);
        data.status = 'ACTIVE'; // Активируем пользователя, так как пароль установлен
      }

      return await this.prisma.user.create({ data });
    } catch (error) {
      this.logger.error(`Error creating user: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getUser(id: string) {
    try {
      this.logger.log(`Getting user with ID: ${id}`);
      
      const user = await this.prisma.user.findUnique({ 
        where: { id },
        select: {
          id: true,
          email: true,
          name: true,
          nickname: true,
          avatarUrl: true,
          role: true,
          status: true,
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
        this.logger.warn(`User not found: ${id}`);
        throw new NotFoundException('User not found');
      }
      
      this.logger.debug(`User found: ${JSON.stringify(user)}`);
      return user;
    } catch (error) {
      this.logger.error(`Error getting user ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }
  
  async updateUser(id: string, updateUserDto: UpdateUserDto) {
    try {
      this.logger.log(`Updating user ${id}: ${JSON.stringify(updateUserDto)}`);
      
      const { name, nickname, role, status, avatarUrl, color, level, xp, territoriesCount, territoriesArea, lastTerritories } = updateUserDto;

      const user = await this.prisma.user.findUnique({ where: { id } });
      if (!user) {
        throw new NotFoundException('User not found');
      }

      const updatedUser = await this.prisma.user.update({
        where: { id },
        data: {
          name: name ?? undefined,
          nickname: nickname ?? undefined,
          avatarUrl: avatarUrl ?? undefined,
          role: role ?? undefined,
          status: status ?? undefined,
          color: color ?? undefined,
          level: level ?? undefined,
          xp: xp ?? undefined,
          territoriesCount: territoriesCount ?? undefined,
          territoriesArea: territoriesArea ?? undefined,
          lastTerritories: lastTerritories ?? undefined,
        },
        select: {
          id: true,
          email: true,
          name: true,
          nickname: true,
          avatarUrl: true,
          role: true,
          status: true,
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
      
      this.logger.debug(`User updated: ${JSON.stringify(updatedUser)}`);
      return updatedUser;
    } catch (error) {
      this.logger.error(`Error updating user ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async deleteUser(id: string) {
    try {
      const user = await this.prisma.user.findUnique({ 
        where: { id },
      });
      
      if (!user) {
        throw new NotFoundException('User not found');
      }

      await this.prisma.user.delete({ where: { id } });
      return { ok: true };
    } catch (error) {
      this.logger.error(`Error deleting user ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  // ==== ДОПОЛНИТЕЛЬНЫЕ МЕТОДЫ ====
  
  async setUserPassword(id: string, password: string) {
    try {
      const user = await this.prisma.user.findUnique({ where: { id } });
      if (!user) {
        throw new NotFoundException('User not found');
      }
      
      const passwordHash = await bcrypt.hash(password, 10);
      
      return await this.prisma.user.update({
        where: { id },
        data: {
          passwordHash,
          status: 'ACTIVE', // Активируем пользователя, так как пароль установлен
        }
      });
    } catch (error) {
      this.logger.error(`Error setting password for user ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }
}