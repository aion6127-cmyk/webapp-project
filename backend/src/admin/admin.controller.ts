import { Controller, Get, Post, Patch, Delete, Param, Body } from '@nestjs/common';
import { AdminService } from './admin.service';
import { CreateUserDto, UpdateUserDto, SetPasswordDto } from './dto';

@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ==== USERS CRUD ====
  @Get('users')
  async getUsers() {
    return this.adminService.getUsers();
  }
  
  @Get('users/:id')
  async getUser(@Param('id') id: string) {
    return this.adminService.getUser(id);
  }

  @Post('users')
  async createUser(@Body() createUserDto: CreateUserDto) {
    return this.adminService.createUser(createUserDto);
  }

  @Patch('users/:id')
  async updateUser(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.adminService.updateUser(id, updateUserDto);
  }

  @Delete('users/:id')
  async deleteUser(@Param('id') id: string) {
    return this.adminService.deleteUser(id);
  }
  
  @Patch('users/:id/password')
  async setUserPassword(@Param('id') id: string, @Body() dto: SetPasswordDto) {
    return this.adminService.setUserPassword(id, dto.password);
  }
}
