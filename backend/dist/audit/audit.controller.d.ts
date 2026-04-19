import { AuditService } from './audit.service';
export declare class AuditController {
    private readonly auditService;
    private readonly logger;
    constructor(auditService: AuditService);
    getEntityHistory(entityType: string, entityId: string, limit?: string): Promise<{
        success: boolean;
        data: import("../entities/audit-log.entity").AuditLog[];
        count: number;
        entity: {
            type: string;
            id: string;
        };
    }>;
    getUserActivity(userId: string, startDate?: string, endDate?: string): Promise<{
        success: boolean;
        data: import("../entities/audit-log.entity").AuditLog[];
        count: number;
        user_id: string;
        period: {
            start: string;
            end: string;
        };
    }>;
    getAuditLogs(entityType?: string, userId?: string, limit?: string): Promise<{
        success: boolean;
        data: import("../entities/audit-log.entity").AuditLog[];
        count: number;
        filters: {
            entityType: string;
            userId: string;
        };
    }>;
    getFieldChanges(entityType: string, field: string, limit?: string): Promise<{
        success: boolean;
        data: import("../entities/audit-log.entity").AuditLog[];
        count: number;
        entity_type: string;
        field: string;
    }>;
    exportAuditTrail(entityType?: string, limit?: string): Promise<{
        success: boolean;
        data: import("../entities/audit-log.entity").AuditLog[];
        count: number;
        format: string;
        filters: {
            entityType: string;
        };
    }>;
    getAuditStats(startDate?: string, endDate?: string): Promise<{
        success: boolean;
        data: {
            total_changes: number;
            creates: number;
            updates: number;
            deletes: number;
            top_users: [string, number][];
            top_entities: [string, number][];
        };
        period: {
            start: string;
            end: string;
        };
    }>;
}
