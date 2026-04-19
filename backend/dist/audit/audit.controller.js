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
exports.AuditController = void 0;
const common_1 = require("@nestjs/common");
const audit_service_1 = require("./audit.service");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const roles_guard_1 = require("../auth/roles.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
let AuditController = class AuditController {
    constructor(auditService) {
        this.auditService = auditService;
        this.logger = new common_1.Logger('AuditController');
    }
    async getEntityHistory(entityType, entityId, limit = '100') {
        try {
            const history = await this.auditService.getEntityHistory(entityType, entityId, Number.parseInt(limit, 10));
            return {
                success: true,
                data: history,
                count: history.length,
                entity: {
                    type: entityType,
                    id: entityId,
                },
            };
        }
        catch (err) {
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error fetching history for ${entityType}:${entityId}: ${error}`);
            throw new common_1.HttpException(`Failed to fetch entity history: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getUserActivity(userId, startDate, endDate) {
        try {
            const start = startDate ? new Date(startDate) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            const end = endDate ? new Date(endDate) : new Date();
            if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
                throw new common_1.HttpException('Invalid date format. Use ISO 8601 format (YYYY-MM-DD)', common_1.HttpStatus.BAD_REQUEST);
            }
            const activity = await this.auditService.getUserActivity(userId, start, end);
            return {
                success: true,
                data: activity,
                count: activity.length,
                user_id: userId,
                period: {
                    start: start.toISOString(),
                    end: end.toISOString(),
                },
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error fetching user activity for ${userId}: ${error}`);
            throw new common_1.HttpException(`Failed to fetch user activity: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getAuditLogs(entityType, userId, limit = '100') {
        try {
            const logs = await this.auditService.getAuditLogs(entityType, userId, Number.parseInt(limit, 10));
            return {
                success: true,
                data: logs,
                count: logs.length,
                filters: {
                    entityType: entityType || 'all',
                    userId: userId || 'all',
                },
            };
        }
        catch (err) {
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error fetching audit logs: ${error}`);
            throw new common_1.HttpException(`Failed to fetch audit logs: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getFieldChanges(entityType, field, limit = '50') {
        try {
            const changes = await this.auditService.getFieldChanges(entityType, field, Number.parseInt(limit, 10));
            return {
                success: true,
                data: changes,
                count: changes.length,
                entity_type: entityType,
                field,
            };
        }
        catch (err) {
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error fetching field changes for ${entityType}.${field}: ${error}`);
            throw new common_1.HttpException(`Failed to fetch field changes: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async exportAuditTrail(entityType, limit = '10000') {
        try {
            const logs = await this.auditService.exportAuditTrail(entityType, Number.parseInt(limit, 10));
            return {
                success: true,
                data: logs,
                count: logs.length,
                format: 'json',
                filters: {
                    entityType: entityType || 'all',
                },
            };
        }
        catch (err) {
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error exporting audit trail: ${error}`);
            throw new common_1.HttpException(`Failed to export audit trail: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getAuditStats(startDate, endDate) {
        try {
            const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            const end = endDate ? new Date(endDate) : new Date();
            if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
                throw new common_1.HttpException('Invalid date format. Use ISO 8601 format (YYYY-MM-DD)', common_1.HttpStatus.BAD_REQUEST);
            }
            const stats = await this.auditService.getAuditStats(start, end);
            return {
                success: true,
                data: stats,
                period: {
                    start: start.toISOString(),
                    end: end.toISOString(),
                },
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error fetching audit stats: ${error}`);
            throw new common_1.HttpException(`Failed to fetch audit statistics: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
};
exports.AuditController = AuditController;
__decorate([
    (0, common_1.Get)('history/:entityType/:entityId'),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Param)('entityId')),
    __param(2, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], AuditController.prototype, "getEntityHistory", null);
__decorate([
    (0, common_1.Get)('user/:userId'),
    (0, roles_decorator_1.Roles)('admin'),
    __param(0, (0, common_1.Param)('userId')),
    __param(1, (0, common_1.Query)('startDate')),
    __param(2, (0, common_1.Query)('endDate')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], AuditController.prototype, "getUserActivity", null);
__decorate([
    (0, common_1.Get)('logs'),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Query)('entityType')),
    __param(1, (0, common_1.Query)('userId')),
    __param(2, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], AuditController.prototype, "getAuditLogs", null);
__decorate([
    (0, common_1.Get)('changes/:entityType/:field'),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Param)('field')),
    __param(2, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], AuditController.prototype, "getFieldChanges", null);
__decorate([
    (0, common_1.Get)('export'),
    (0, roles_decorator_1.Roles)('admin'),
    __param(0, (0, common_1.Query)('entityType')),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AuditController.prototype, "exportAuditTrail", null);
__decorate([
    (0, common_1.Get)('stats'),
    (0, roles_decorator_1.Roles)('admin'),
    __param(0, (0, common_1.Query)('startDate')),
    __param(1, (0, common_1.Query)('endDate')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AuditController.prototype, "getAuditStats", null);
exports.AuditController = AuditController = __decorate([
    (0, common_1.Controller)('audit'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [audit_service_1.AuditService])
], AuditController);
//# sourceMappingURL=audit.controller.js.map