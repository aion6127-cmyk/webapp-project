import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Logger,
  HttpException,
  HttpStatus,
  UseGuards,
  Request,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { ListUsersDto } from './dto/list-users.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { MobileGuard } from '../auth/mobile.guard';

@Controller('users')
export class UsersController {
  private readonly logger = new Logger(UsersController.name);

  constructor(private readonly users: UsersService) {}

  @Get()
  async list(@Query() q: ListUsersDto) {
    try {
      this.logger.log(`Listing users with query: ${JSON.stringify(q)}`);
      return await this.users.list(q);
    } catch (error) {
      this.logger.error(`Error listing users: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to list users',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('me')
  @UseGuards(MobileGuard)
  async getMe(@Request() req: any) {
    try {
      this.logger.log(`Getting current user for ID: ${req.user?.sub}`);
      // Получаем пользователя по ID из JWT токена
      if (req.user?.sub) {
        return await this.users.get(req.user.sub);
      }
      throw new HttpException('User not found in token', HttpStatus.UNAUTHORIZED);
    } catch (error) {
      this.logger.error(`Error getting current user: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to get current user',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post()
  async create(@Body() dto: CreateUserDto) {
    try {
      this.logger.log(`Creating user: ${JSON.stringify(dto)}`);
      return await this.users.create(dto);
    } catch (error) {
      this.logger.error(`Error creating user: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to create user',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    try {
      this.logger.log(`Getting user: ${id}`);
      return await this.users.get(id);
    } catch (error) {
      this.logger.error(`Error getting user ${id}: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to get user',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Patch(':id')
  async patch(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    try {
      this.logger.log(`Updating user ${id}: ${JSON.stringify(dto)}`);
      return await this.users.update(id, dto);
    } catch (error) {
      this.logger.error(`Error updating user ${id}: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to update user',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Delete(':id')
  async del(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting user: ${id}`);
      return await this.users.remove(id);
    } catch (error) {
      this.logger.error(`Error deleting user ${id}: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to delete user',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('admin/:id')
  async getAdmin(@Param('id') id: string) {
    try {
      this.logger.log(`Getting admin user: ${id}`);
      return await this.users.getAdmin(id);
    } catch (error) {
      this.logger.error(`Error getting admin user ${id}: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to get admin user',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Patch('admin/:id')
  async patchAdmin(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    try {
      this.logger.log(`Updating admin user ${id}: ${JSON.stringify(dto)}`);
      return await this.users.updateAdmin(id, dto);
    } catch (error) {
      this.logger.error(`Error updating admin user ${id}: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to update admin user',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}