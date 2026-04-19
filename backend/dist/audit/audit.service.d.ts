import { OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { EventBusService } from '../events/event-bus.service';
import { AuditLog } from '../entities/audit-log.entity';
export declare class AuditService implements OnModuleInit {
    private readonly eventBus;
    private readonly auditLogRepo;
    private readonly logger;
    constructor(eventBus: EventBusService, auditLogRepo: Repository<AuditLog>);
    onModuleInit(): void;
    private onEntityCreate;
    private onEntityUpdate;
    private onEntityDelete;
    private createAuditLog;
    getEntityHistory(entityType: string, entityId: string, limit?: number): Promise<AuditLog[]>;
    getUserActivity(userId: string, startDate?: Date, endDate?: Date, limit?: number): Promise<AuditLog[]>;
    getAuditLogs(entityType?: string, userId?: string, limit?: number): Promise<AuditLog[]>;
    getFieldChanges(entityType: string, fieldName: string, limit?: number): Promise<AuditLog[]>;
    compareVersions(entityType: string, entityId: string, version1: number, version2: number): Promise<{
        before: any;
        after: any;
        changes: string[];
    }>;
    exportAuditTrail(entityType?: string, limit?: number): Promise<AuditLog[]>;
    getAuditStats(startDate: Date, endDate: Date): Promise<{
        total_changes: number;
        creates: number;
        updates: number;
        deletes: number;
        top_users: [string, number][];
        top_entities: [string, number][];
    }>;
    private getTopUsers;
    private getTopEntities;
}
