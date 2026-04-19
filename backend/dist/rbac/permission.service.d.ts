import { Repository } from 'typeorm';
import { Permission } from '../entities/permission.entity';
import { Role } from '../entities/role.entity';
import { UserRole } from '../entities/user-role.entity';
export declare class PermissionService {
    private readonly permissionRepo;
    private readonly roleRepo;
    private readonly userRoleRepo;
    private readonly logger;
    private readonly permissionCache;
    private readonly roleCache;
    constructor(permissionRepo: Repository<Permission>, roleRepo: Repository<Role>, userRoleRepo: Repository<UserRole>);
    checkPermission(userId: string, resource: string, action: string, context?: Record<string, any>): Promise<boolean>;
    checkPermissions(userId: string, checks: Array<{
        resource: string;
        action: string;
        context?: Record<string, any>;
    }>): Promise<boolean>;
    requirePermission(userId: string, resource: string, action: string, context?: Record<string, any>): Promise<void>;
    getUserPermissions(userId: string): Promise<Permission[]>;
    invalidateUserCache(userId: string): void;
    private getActiveUserRoles;
    private getRolePermissions;
    private evaluateCondition;
    createPermission(tenantId: string, resource: string, action: string, condition?: any): Promise<Permission>;
    assignRole(userId: string, roleId: string, dateFrom?: Date, dateTo?: Date): Promise<void>;
    removeRole(userId: string, roleId: string): Promise<void>;
}
