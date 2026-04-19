"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PermissionService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const typeorm_2 = require("@nestjs/typeorm");
const permission_entity_1 = require("../entities/permission.entity");
const role_entity_1 = require("../entities/role.entity");
const user_role_entity_1 = require("../entities/user-role.entity");
let PermissionService = class PermissionService {
    constructor(permissionRepo, roleRepo, userRoleRepo) {
        this.permissionRepo = permissionRepo;
        this.roleRepo = roleRepo;
        this.userRoleRepo = userRoleRepo;
        this.logger = new common_1.Logger('PermissionService');
        this.permissionCache = new Map();
        this.roleCache = new Map();
    }
    async checkPermission(userId, resource, action, context) {
        try {
            const userRoles = await this.getActiveUserRoles(userId);
            if (userRoles.length === 0) {
                this.logger.warn(`User ${userId} has no active roles`);
                return false;
            }
            const permissions = await this.getRolePermissions(userRoles);
            const matching = permissions.find((p) => p.resource === resource && p.action === action);
            if (!matching) {
                this.logger.debug(`Permission denied: user=${userId}, resource=${resource}, action=${action}`);
                return false;
            }
            if (matching.condition && !this.evaluateCondition(matching.condition, context || {})) {
                this.logger.debug(`Permission denied by condition: ${JSON.stringify(matching.condition)}`);
                return false;
            }
            this.logger.debug(`Permission granted: user=${userId}, resource=${resource}, action=${action}`);
            return true;
        }
        catch (err) {
            this.logger.error(`Error checking permission: ${err.message}`);
            return false;
        }
    }
    async checkPermissions(userId, checks) {
        const results = await Promise.all(checks.map((check) => this.checkPermission(userId, check.resource, check.action, check.context)));
        return results.every((result) => result === true);
    }
    async requirePermission(userId, resource, action, context) {
        const hasPermission = await this.checkPermission(userId, resource, action, context);
        if (!hasPermission) {
            throw new common_1.ForbiddenException(`User ${userId} does not have ${action} permission on ${resource}`);
        }
    }
    async getUserPermissions(userId) {
        const cacheKey = `user_permissions:${userId}`;
        if (this.permissionCache.has(cacheKey)) {
            const cached = this.permissionCache.get(cacheKey);
            if (cached) {
                return cached;
            }
        }
        try {
            const userRoles = await this.getActiveUserRoles(userId);
            const permissions = await this.getRolePermissions(userRoles);
            this.permissionCache.set(cacheKey, permissions);
            setTimeout(() => this.permissionCache.delete(cacheKey), 5 * 60 * 1000);
            return permissions;
        }
        catch (err) {
            this.logger.error(`Error getting user permissions: ${err.message}`);
            return [];
        }
    }
    invalidateUserCache(userId) {
        const cacheKey = `user_permissions:${userId}`;
        this.permissionCache.delete(cacheKey);
        this.logger.debug(`Invalidated permission cache for user ${userId}`);
    }
    async getActiveUserRoles(userId) {
        const now = new Date();
        const userRoles = await this.userRoleRepo.find({
            where: {
                user: { id: userId },
            },
            relations: ['role'],
        });
        return userRoles
            .filter((ur) => {
            const isAfterStart = ur.date_from <= now;
            const isBeforeEnd = !ur.date_to || new Date(ur.date_to) > now;
            return isAfterStart && isBeforeEnd;
        })
            .map((ur) => ur.role);
    }
    async getRolePermissions(roles) {
        if (roles.length === 0) {
            return [];
        }
        const roleIds = roles.map((r) => r.id);
        const permissions = await this.permissionRepo
            .createQueryBuilder('p')
            .innerJoinAndSelect('p.rolePermissions', 'rp', 'rp.role.id IN (:...roleIds)', { roleIds })
            .getMany();
        return permissions;
    }
    evaluateCondition(condition, context) {
        if (!condition) {
            return true;
        }
        return Object.entries(condition).every(([key, expectedValue]) => {
            const actualValue = context[key];
            if (typeof expectedValue === 'object' && expectedValue !== null) {
                const exp = expectedValue;
                if (exp.$in && Array.isArray(exp.$in)) {
                    return exp.$in.includes(actualValue);
                }
                if (exp.$gt !== undefined) {
                    return actualValue > exp.$gt;
                }
                if (exp.$gte !== undefined) {
                    return actualValue >= exp.$gte;
                }
                if (exp.$lt !== undefined) {
                    return actualValue < exp.$lt;
                }
                if (exp.$lte !== undefined) {
                    return actualValue <= exp.$lte;
                }
                if (exp.$ne !== undefined) {
                    return actualValue !== exp.$ne;
                }
            }
            return actualValue === expectedValue;
        });
    }
    async createPermission(tenantId, resource, action, condition) {
        const permission = await this.permissionRepo.save({
            resource,
            action,
            condition,
        });
        this.permissionCache.clear();
        return permission;
    }
    async assignRole(userId, roleId, dateFrom, dateTo) {
        await this.userRoleRepo.save({
            user: { id: userId },
            role: { id: roleId },
            date_from: dateFrom || new Date(),
            date_to: dateTo,
        });
        this.invalidateUserCache(userId);
        this.logger.debug(`Role ${roleId} assigned to user ${userId}`);
    }
    async removeRole(userId, roleId) {
        await this.userRoleRepo.delete({
            user: { id: userId },
            role: { id: roleId },
        });
        this.invalidateUserCache(userId);
        this.logger.debug(`Role ${roleId} removed from user ${userId}`);
    }
};
exports.PermissionService = PermissionService;
exports.PermissionService = PermissionService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_2.InjectRepository)(permission_entity_1.Permission)),
    __param(1, (0, typeorm_2.InjectRepository)(role_entity_1.Role)),
    __param(2, (0, typeorm_2.InjectRepository)(user_role_entity_1.UserRole)),
    __metadata("design:paramtypes", [typeorm_1.Repository,
        typeorm_1.Repository,
        typeorm_1.Repository])
], PermissionService);
//# sourceMappingURL=permission.service.js.map