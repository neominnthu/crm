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
exports.AuditService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const typeorm_2 = require("@nestjs/typeorm");
const event_bus_service_1 = require("../events/event-bus.service");
const audit_log_entity_1 = require("../entities/audit-log.entity");
let AuditService = class AuditService {
    constructor(eventBus, auditLogRepo) {
        this.eventBus = eventBus;
        this.auditLogRepo = auditLogRepo;
        this.logger = new common_1.Logger('AuditService');
    }
    onModuleInit() {
        this.logger.log('Audit service initialized');
        this.eventBus.on(event_bus_service_1.LifecycleEvent.AFTER_CREATE, this.onEntityCreate.bind(this));
        this.eventBus.on(event_bus_service_1.LifecycleEvent.AFTER_UPDATE, this.onEntityUpdate.bind(this));
        this.eventBus.on(event_bus_service_1.LifecycleEvent.AFTER_DELETE, this.onEntityDelete.bind(this));
        this.logger.debug('Subscribed to AFTER_CREATE, AFTER_UPDATE, AFTER_DELETE events');
    }
    async onEntityCreate(event) {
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
            this.logger.debug(`Audit: ${event.userId} created ${event.entityType}:${event.recordId}`);
        }
        catch (err) {
            this.logger.error(`Error creating audit log for CREATE: ${err.message}`);
        }
    }
    async onEntityUpdate(event) {
        try {
            const changedFields = Object.keys(event.data).filter((key) => {
                return event.oldData && event.oldData[key] !== event.data[key];
            });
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
                this.logger.debug(`Audit: ${event.userId} updated ${event.entityType}:${event.recordId} (fields: ${changedFields.join(', ')})`);
            }
        }
        catch (err) {
            this.logger.error(`Error creating audit log for UPDATE: ${err.message}`);
        }
    }
    async onEntityDelete(event) {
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
            this.logger.debug(`Audit: ${event.userId} deleted ${event.entityType}:${event.recordId}`);
        }
        catch (err) {
            this.logger.error(`Error creating audit log for DELETE: ${err.message}`);
        }
    }
    async createAuditLog(data) {
        try {
            await this.auditLogRepo.save({
                ...data,
                created_at: new Date(),
            });
        }
        catch (err) {
            this.logger.error(`Error saving audit log: ${err.message}`);
            throw err;
        }
    }
    async getEntityHistory(entityType, entityId, limit = 50) {
        const logs = await this.auditLogRepo
            .createQueryBuilder('al')
            .where('al.entity_type = :entityType', { entityType })
            .andWhere('al.entity_id = :entityId', { entityId })
            .orderBy('al.created_at', 'DESC')
            .limit(limit)
            .getMany();
        return logs;
    }
    async getUserActivity(userId, startDate, endDate, limit = 100) {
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
    async getAuditLogs(entityType, userId, limit = 100) {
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
    async getFieldChanges(entityType, fieldName, limit = 50) {
        const logs = await this.auditLogRepo
            .createQueryBuilder('al')
            .where('al.entity_type = :entityType', { entityType })
            .andWhere('al.changed_fields @> :field', { field: [fieldName] })
            .orderBy('al.created_at', 'DESC')
            .limit(limit)
            .getMany();
        return logs;
    }
    async compareVersions(entityType, entityId, version1, version2) {
        const logs = await this.getEntityHistory(entityType, entityId, 100);
        if (version1 >= logs.length || version2 >= logs.length) {
            throw new Error('Version index out of range');
        }
        const log1 = logs[version1];
        const log2 = logs[version2];
        const changes = Object.keys(log2.after_values).filter((key) => log1.after_values[key] !== log2.after_values[key]);
        return {
            before: log1.after_values,
            after: log2.after_values,
            changes,
        };
    }
    async exportAuditTrail(entityType, limit = 10000) {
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
    async getAuditStats(startDate, endDate) {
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
    getTopUsers(logs) {
        const userCounts = logs.reduce((acc, log) => {
            const userId = log.user?.id || 'system';
            acc[userId] = (acc[userId] || 0) + 1;
            return acc;
        }, {});
        return Object.entries(userCounts)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 10);
    }
    getTopEntities(logs) {
        const entityCounts = logs.reduce((acc, log) => {
            acc[log.entity_type] = (acc[log.entity_type] || 0) + 1;
            return acc;
        }, {});
        return Object.entries(entityCounts)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 10);
    }
};
exports.AuditService = AuditService;
exports.AuditService = AuditService = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, typeorm_2.InjectRepository)(audit_log_entity_1.AuditLog)),
    __metadata("design:paramtypes", [event_bus_service_1.EventBusService,
        typeorm_1.Repository])
], AuditService);
//# sourceMappingURL=audit.service.js.map