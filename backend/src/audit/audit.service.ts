// File: backend/src/audit/audit.service.ts
// Purpose: Audit trail - log all entity changes for compliance and debugging

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { EventBusService, LifecycleEvent } from '../events/event-bus.service';
import { AuditLog } from '../entities/audit-log.entity';

/**
 * AuditService
 * 
 * Captures all entity CRUD operations and stores change history:
 * - WHO: Which user made the change
 * - WHAT: Which entity and fields were changed
 * - WHEN: Timestamp of change
 * - BEFORE/AFTER: Snapshots of data before and after
 * 
 * Usage:
 * 1. Query change history:
 *    history = await auditService.getEntityHistory('Contact', contactId)
 * 
 * 2. Query user activity:
 *    activity = await auditService.getUserActivity(userId, startDate, endDate)
 * 
 * 3. Export audit trail for compliance:
 *    csv = await auditService.exportAuditTrail()
 * 
 * Lifecycle:
 * - Service subscribes to EventBusService on module init
 * - Listens for AFTER_CREATE, AFTER_UPDATE, AFTER_DELETE events
 * - Logs each change to audit_logs table
 * - Includes IP address and user agent from request context
 */

interface EntityEvent {
  tenantId: string;
  userId: string;
  entityType: string;
  recordId: string;
  action: 'create' | 'update' | 'delete';
  data: Record<string, any>;
  oldData?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

// AuditLogPayload interface represents the structure of audit log records - intentionally unused as it's for documentation
// eslint-disable-next-line @typescript-eslint/no-unused-vars
type _AuditLogPayload = {
  id: string;
  tenant_id: string;
  user_id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  before_values: Record<string, any>;
  after_values: Record<string, any>;
  changed_fields: string[];
  comment?: string;
  ip_address?: string;
  user_agent?: string;
  created_at: Date;
};

@Injectable()
export class AuditService implements OnModuleInit {
  private readonly logger = new Logger('AuditService');

  constructor(
    private readonly eventBus: EventBusService,
    @InjectRepository(AuditLog)
    private readonly auditLogRepo: Repository<AuditLog>,
  ) {}

  /**
   * Initialize service - subscribe to all entity lifecycle events
   */
  onModuleInit() {
    this.logger.log('Audit service initialized');
    
    // Subscribe to entity lifecycle events
    this.eventBus.on(LifecycleEvent.AFTER_CREATE, this.onEntityCreate.bind(this));
    this.eventBus.on(LifecycleEvent.AFTER_UPDATE, this.onEntityUpdate.bind(this));
    this.eventBus.on(LifecycleEvent.AFTER_DELETE, this.onEntityDelete.bind(this));

    this.logger.debug('Subscribed to AFTER_CREATE, AFTER_UPDATE, AFTER_DELETE events');
  }

  /**
   * Handle entity creation
   * 
   * @private
   */
  private async onEntityCreate(event: EntityEvent) {
    try {
      await this.createAuditLog({
        tenant_id: event.tenantId,
        user_id: event.userId,
        entity_type: event.entityType,
        entity_id: event.recordId,
        action: 'create',
        before_values: {},
        after_values: event.data,
        changed_fields: Object.keys(event.data),
        ip_address: event.ipAddress,
        user_agent: event.userAgent,
      });

      this.logger.debug(
        `Audit: ${event.userId} created ${event.entityType}:${event.recordId}`
      );
    } catch (err) {
      this.logger.error(`Error creating audit log for CREATE: ${err.message}`);
    }
  }

  /**
   * Handle entity update
   * 
   * @private
   */
  private async onEntityUpdate(event: EntityEvent) {
    try {
      // Calculate which fields changed
      const changedFields = Object.keys(event.data).filter((key) => {
        return event.oldData && event.oldData[key] !== event.data[key];
      });

      // Only log if something actually changed
      if (changedFields.length > 0) {
        await this.createAuditLog({
          tenant_id: event.tenantId,
          user_id: event.userId,
          entity_type: event.entityType,
          entity_id: event.recordId,
          action: 'update',
          before_values: event.oldData || {},
          after_values: event.data,
          changed_fields: changedFields,
          ip_address: event.ipAddress,
          user_agent: event.userAgent,
        });

        this.logger.debug(
          `Audit: ${event.userId} updated ${event.entityType}:${event.recordId} (fields: ${changedFields.join(', ')})`
        );
      }
    } catch (err) {
      this.logger.error(`Error creating audit log for UPDATE: ${err.message}`);
    }
  }

  /**
   * Handle entity deletion
   * 
   * @private
   */
  private async onEntityDelete(event: EntityEvent) {
    try {
      await this.createAuditLog({
        tenant_id: event.tenantId,
        user_id: event.userId,
        entity_type: event.entityType,
        entity_id: event.recordId,
        action: 'delete',
        before_values: event.data,
        after_values: {},
        changed_fields: Object.keys(event.data),
        ip_address: event.ipAddress,
        user_agent: event.userAgent,
      });

      this.logger.debug(
        `Audit: ${event.userId} deleted ${event.entityType}:${event.recordId}`
      );
    } catch (err) {
      this.logger.error(`Error creating audit log for DELETE: ${err.message}`);
    }
  }

  /**
   * Create an audit log entry
   * 
   * @private
   */
  private async createAuditLog(data: any) {
    try {
      await this.auditLogRepo.save({
        ...data,
        created_at: new Date(),
      });
    } catch (err) {
      this.logger.error(`Error saving audit log: ${err.message}`);
      throw err;
    }
  }

  /**
   * Get change history for an entity
   * 
   * @param entityType Entity type (e.g., 'Contact', 'Deal')
   * @param entityId Entity ID
   * @param limit Max records to return (default 50)
   * @returns Array of audit logs in reverse chronological order
   */
  async getEntityHistory(
    entityType: string,
    entityId: string,
    limit: number = 50,
  ): Promise<AuditLog[]> {
    const logs = await this.auditLogRepo
      .createQueryBuilder('al')
      .where('al.entity_type = :entityType', { entityType })
      .andWhere('al.entity_id = :entityId', { entityId })
      .orderBy('al.created_at', 'DESC')
      .limit(limit)
      .getMany();

    return logs;
  }

  /**
   * Get activity for a user
   * 
   * @param userId User ID
   * @param startDate Start date for query
   * @param endDate End date for query
   * @param limit Max records (default 100)
   * @returns Array of audit logs
   */
  async getUserActivity(
    userId: string,
    startDate?: Date,
    endDate?: Date,
    limit: number = 100,
  ): Promise<AuditLog[]> {
    let query = this.auditLogRepo
      .createQueryBuilder('al')
      .where('al.user_id = :userId', { userId });

    if (startDate) {
      query = query.andWhere('al.created_at >= :startDate', { startDate });
    }

    if (endDate) {
      query = query.andWhere('al.created_at <= :endDate', { endDate });
    }

    const logs = await query
      .orderBy('al.created_at', 'DESC')
      .limit(limit)
      .getMany();

    return logs;
  }

  /**
   * Get audit logs with optional filters
   * 
   * @param entityType Optional entity type filter
   * @param userId Optional user ID filter
   * @param limit Max records to return
   */
  async getAuditLogs(
    entityType?: string,
    userId?: string,
    limit: number = 100,
  ): Promise<AuditLog[]> {
    let query = this.auditLogRepo.createQueryBuilder('al');

    if (entityType) {
      query = query.where('al.entity_type = :entityType', { entityType });
    }

    if (userId) {
      query = query.andWhere('al.user_id = :userId', { userId });
    }

    const logs = await query
      .orderBy('al.created_at', 'DESC')
      .limit(limit)
      .getMany();

    return logs;
  }

  /**
   * Get changes for a specific field across all records
   * 
   * @param entityType Entity type
   * @param fieldName Field name
   * @param limit Max records
   * @returns Array of audit logs where this field changed
   */
  async getFieldChanges(
    entityType: string,
    fieldName: string,
    limit: number = 50,
  ): Promise<AuditLog[]> {
    const logs = await this.auditLogRepo
      .createQueryBuilder('al')
      .where('al.entity_type = :entityType', { entityType })
      .andWhere('al.changed_fields @> :field', { field: [fieldName] })
      .orderBy('al.created_at', 'DESC')
      .limit(limit)
      .getMany();

    return logs;
  }

  /**
   * Compare two versions of an entity
   * 
   * @param entityType Entity type
   * @param entityId Entity ID
   * @param version1 First version index (0 = oldest)
   * @param version2 Second version index
   * @returns {before, after, changes} comparison object
   */
  async compareVersions(
    entityType: string,
    entityId: string,
    version1: number,
    version2: number,
  ): Promise<{ before: any; after: any; changes: string[] }> {
    const logs = await this.getEntityHistory(entityType, entityId, 100);

    if (version1 >= logs.length || version2 >= logs.length) {
      throw new Error('Version index out of range');
    }

    const log1 = logs[version1];
    const log2 = logs[version2];

    // Calculate changes
    const changes = Object.keys(log2.after_values).filter(
      (key) => log1.after_values[key] !== log2.after_values[key]
    );

    return {
      before: log1.after_values,
      after: log2.after_values,
      changes,
    };
  }

  /**
   * Export audit trail as JSON
   * 
   * @param entityType Optional filter by entity type
   * @param limit Max records (default 10000)
   * @returns Array of audit logs as JSON
   */
  async exportAuditTrail(
    entityType?: string,
    limit: number = 10000,
  ): Promise<AuditLog[]> {
    let query = this.auditLogRepo.createQueryBuilder('al');

    if (entityType) {
      query = query.where('al.entity_type = :entityType', { entityType });
    }

    const logs = await query
      .orderBy('al.created_at', 'DESC')
      .limit(limit)
      .getMany();

    return logs;
  }

  /**
   * Get audit stats for a date range
   * 
   * @param startDate Start date
   * @param endDate End date
   * @returns Statistics object
   */
  async getAuditStats(startDate: Date, endDate: Date) {
    const logs = await this.auditLogRepo
      .createQueryBuilder('al')
      .where('al.created_at BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getMany();

    const stats = {
      total_changes: logs.length,
      creates: logs.filter((l) => l.action === 'create').length,
      updates: logs.filter((l) => l.action === 'update').length,
      deletes: logs.filter((l) => l.action === 'delete').length,
      top_users: this.getTopUsers(logs),
      top_entities: this.getTopEntities(logs),
    };

    return stats;
  }

  private getTopUsers(logs: AuditLog[]) {
    const userCounts = logs.reduce((acc, log) => {
      const userId = log.user?.id || 'system';
      acc[userId] = (acc[userId] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(userCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10);
  }

  private getTopEntities(logs: AuditLog[]) {
    const entityCounts = logs.reduce((acc, log) => {
      acc[log.entity_type] = (acc[log.entity_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(entityCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10);
  }
}
