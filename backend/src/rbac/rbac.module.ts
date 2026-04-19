// File: backend/src/rbac/rbac.module.ts
// Purpose: Module to provide RBAC services to other modules

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermissionService } from './permission.service';
import { Permission } from '../entities/permission.entity';
import { Role } from '../entities/role.entity';
import { UserRole } from '../entities/user-role.entity';

/**
 * RBACModule
 * 
 * Provides:
 * - PermissionService: Check user permissions
 * - RoleService: Manage roles and assignments
 * - Database entities: Permission, Role, UserRole
 * 
 * Inject via:
 * @Injectable()
 * export class MyService {
 *   constructor(private permissionService: PermissionService) {}
 * }
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Permission, Role, UserRole]),
  ],
  providers: [PermissionService],
  exports: [PermissionService],
})
export class RBACModule {}
