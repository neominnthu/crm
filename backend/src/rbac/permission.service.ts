// File: backend/src/rbac/permission.service.ts
// Purpose: RBAC (Role-Based Access Control) enforcement with attribute-based conditions

import { Injectable, Logger, ForbiddenException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Permission } from '../entities/permission.entity';
import { Role } from '../entities/role.entity';
import { UserRole } from '../entities/user-role.entity';

/**
 * PermissionService
 * 
 * Implements fine-grained access control with:
 * - Role-based permissions (RBAC)
 * - Attribute-based conditions (ABAC)
 * - Time-bounded role assignments
 * - Permission caching for performance
 * 
 * Usage:
 * 1. Check if user can perform action:
 *    canAccess = await permissionService.checkPermission(userId, 'Contact', 'create')
 * 
 * 2. Check with attribute conditions:
 *    canAccess = await permissionService.checkPermission(userId, 'Contact', 'update', {
 *      status: 'draft', // Only allow update if status is 'draft'
 *      owner_id: userId  // Only allow update if owner is current user
 *    })
 * 
 * 3. List all permissions for user:
 *    userPermissions = await permissionService.getUserPermissions(userId)
 * 
 * 4. Check multiple permissions (all must be true):
 *    canAccess = await permissionService.checkPermissions(userId, [
 *      { resource: 'Contact', action: 'create' },
 *      { resource: 'Deal', action: 'read' }
 *    ])
 */

@Injectable()
export class PermissionService {
  private readonly logger = new Logger('PermissionService');
  private readonly permissionCache: Map<string, Permission[]> = new Map();
  private readonly roleCache: Map<string, Role> = new Map();

  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,

    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,

    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
  ) {}

  /**
   * Check if user has permission to perform action on resource
   * 
   * @param userId UUID of user
   * @param resource Resource name (e.g., 'Contact', 'Deal')
   * @param action Action (create, read, update, delete)
   * @param context Optional context for attribute-based conditions
   * @returns true if user has permission, false otherwise
   */
  async checkPermission(
    userId: string,
    resource: string,
    action: string,
    context?: Record<string, any>,
  ): Promise<boolean> {
    try {
      // Get user's active roles (considering date_from/date_to)
      const userRoles = await this.getActiveUserRoles(userId);
      
      if (userRoles.length === 0) {
        this.logger.warn(`User ${userId} has no active roles`);
        return false;
      }

      // Get all permissions for these roles
      const permissions = await this.getRolePermissions(userRoles);

      // Find matching permission
      const matching = permissions.find(
        (p) => p.resource === resource && p.action === action
      );

      if (!matching) {
        this.logger.debug(
          `Permission denied: user=${userId}, resource=${resource}, action=${action}`
        );
        return false;
      }

      // Evaluate attribute-based conditions if present
      if (matching.condition && !this.evaluateCondition(matching.condition, context || {})) {
        this.logger.debug(
          `Permission denied by condition: ${JSON.stringify(matching.condition)}`
        );
        return false;
      }

      this.logger.debug(
        `Permission granted: user=${userId}, resource=${resource}, action=${action}`
      );
      return true;
    } catch (err) {
      this.logger.error(`Error checking permission: ${err.message}`);
      // Fail closed - deny access on error
      return false;
    }
  }

  /**
   * Check multiple permissions (all must be true)
   * 
   * @param userId User ID
   * @param checks Array of {resource, action} to check
   * @returns true if user has ALL permissions
   */
  async checkPermissions(
    userId: string,
    checks: Array<{ resource: string; action: string; context?: Record<string, any> }>,
  ): Promise<boolean> {
    const results = await Promise.all(
      checks.map((check) =>
        this.checkPermission(userId, check.resource, check.action, check.context)
      )
    );
    return results.every((result) => result === true);
  }

  /**
   * Throw ForbiddenException if user doesn't have permission
   * 
   * @param userId User ID
   * @param resource Resource name
   * @param action Action (create, read, update, delete)
   * @param context Optional context for conditions
   */
  async requirePermission(
    userId: string,
    resource: string,
    action: string,
    context?: Record<string, any>,
  ): Promise<void> {
    const hasPermission = await this.checkPermission(
      userId,
      resource,
      action,
      context
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `User ${userId} does not have ${action} permission on ${resource}`
      );
    }
  }

  /**
   * Get all permissions for a user
   * 
   * @param userId User ID
   * @returns Array of user's permissions
   */
  async getUserPermissions(userId: string): Promise<Permission[]> {
    const cacheKey = `user_permissions:${userId}`;
    
    // Check cache
    if (this.permissionCache.has(cacheKey)) {
      const cached = this.permissionCache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      // Get user's active roles
      const userRoles = await this.getActiveUserRoles(userId);
      
      // Get all permissions for these roles
      const permissions = await this.getRolePermissions(userRoles);

      // Cache for 5 minutes
      this.permissionCache.set(cacheKey, permissions);
      setTimeout(() => this.permissionCache.delete(cacheKey), 5 * 60 * 1000);

      return permissions;
    } catch (err) {
      this.logger.error(`Error getting user permissions: ${err.message}`);
      return [];
    }
  }

  /**
   * Invalidate permission cache (call when role/permission assigned)
   * 
   * @param userId User ID
   */
  invalidateUserCache(userId: string): void {
    const cacheKey = `user_permissions:${userId}`;
    this.permissionCache.delete(cacheKey);
    this.logger.debug(`Invalidated permission cache for user ${userId}`);
  }

  /**
   * Get active roles for user (considering date_from and date_to)
   * @private
   * @param userId User ID
   * @returns Array of active roles
   */
  private async getActiveUserRoles(userId: string): Promise<Role[]> {
    const now = new Date();

    const userRoles = await this.userRoleRepo.find({
      where: {
        user: { id: userId },
      },
      relations: ['role'],
    });

    // Filter for active roles (date_from <= now AND (date_to is null OR date_to > now))
    return userRoles
      .filter((ur) => {
        const isAfterStart = ur.date_from <= now;
        const isBeforeEnd = !ur.date_to || new Date(ur.date_to) > now;
        return isAfterStart && isBeforeEnd;
      })
      .map((ur) => ur.role);
  }

  /**
   * Get all permissions for given roles
   * @private
   * @param roles Array of roles
   * @returns Array of permissions
   */
  private async getRolePermissions(roles: Role[]): Promise<Permission[]> {
    if (roles.length === 0) {
      return [];
    }

    const roleIds = roles.map((r) => r.id);
    const permissions = await this.permissionRepo
      .createQueryBuilder('p')
      .innerJoinAndSelect(
        'p.rolePermissions',
        'rp',
        'rp.role.id IN (:...roleIds)',
        { roleIds }
      )
      .getMany();

    return permissions;
  }

  /**
   * Evaluate attribute-based condition against context
   * @private
   */
  private evaluateCondition(condition: any, context: Record<string, any>): boolean {
    if (!condition) {
      return true;
    }

    return Object.entries(condition).every(([key, expectedValue]) => {
      const actualValue = context[key];

      if (typeof expectedValue === 'object' && expectedValue !== null) {
        const exp = expectedValue as any;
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

  /**
   * Create a new permission
   */
  async createPermission(
    tenantId: string,
    resource: string,
    action: string,
    condition?: any
  ): Promise<Permission> {
    const permission = await this.permissionRepo.save({
      resource,
      action,
      condition,
    });

    this.permissionCache.clear();
    return permission;
  }

  /**
   * Assign role to user (with optional time boundaries)
   */
  async assignRole(userId: string, roleId: string, dateFrom?: Date, dateTo?: Date): Promise<void> {
    await this.userRoleRepo.save({
      user: { id: userId },
      role: { id: roleId },
      date_from: dateFrom || new Date(),
      date_to: dateTo,
    });

    this.invalidateUserCache(userId);
    this.logger.debug(`Role ${roleId} assigned to user ${userId}`);
  }

  /**
   * Remove role from user
   */
  async removeRole(userId: string, roleId: string): Promise<void> {
    await this.userRoleRepo.delete({
      user: { id: userId },
      role: { id: roleId },
    });

    this.invalidateUserCache(userId);
    this.logger.debug(`Role ${roleId} removed from user ${userId}`);
  }
}
