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
exports.WorkflowController = void 0;
const common_1 = require("@nestjs/common");
const workflow_service_1 = require("./workflow.service");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const roles_guard_1 = require("../auth/roles.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
let WorkflowController = class WorkflowController {
    constructor(workflowService) {
        this.workflowService = workflowService;
        this.logger = new common_1.Logger('WorkflowController');
    }
    async getWorkflows(req) {
        try {
            const tenantId = req.user?.tenantId || req.tenantId;
            if (!tenantId) {
                throw new common_1.HttpException('Tenant ID not found in request', common_1.HttpStatus.UNAUTHORIZED);
            }
            const workflows = await this.workflowService.getWorkflows(tenantId);
            return {
                success: true,
                data: workflows,
                count: workflows.length,
            };
        }
        catch (err) {
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error fetching workflows: ${error}`);
            throw new common_1.HttpException(`Failed to fetch workflows: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getWorkflow(id) {
        try {
            const workflow = await this.workflowService.getWorkflow(id);
            if (!workflow) {
                throw new common_1.HttpException('Workflow not found', common_1.HttpStatus.NOT_FOUND);
            }
            return {
                success: true,
                data: workflow,
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error fetching workflow ${id}: ${error}`);
            throw new common_1.HttpException(`Failed to fetch workflow: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async createWorkflow(workflowData, req) {
        try {
            const tenantId = req.user?.tenantId || req.tenantId;
            if (!tenantId) {
                throw new common_1.HttpException('Tenant ID not found in request', common_1.HttpStatus.UNAUTHORIZED);
            }
            if (!workflowData.name || !workflowData.entity_type || !workflowData.trigger_type) {
                throw new common_1.HttpException('Missing required fields: name, entity_type, trigger_type', common_1.HttpStatus.BAD_REQUEST);
            }
            const created = await this.workflowService.createWorkflow(tenantId, {
                ...workflowData,
                created_by: req.user?.sub,
            });
            this.logger.log(`Created workflow: ${created.id}`);
            return {
                success: true,
                data: created,
                message: `Workflow "${created.name}" created successfully`,
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error creating workflow: ${error}`);
            throw new common_1.HttpException(`Failed to create workflow: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async updateWorkflow(id, updates) {
        try {
            const existing = await this.workflowService.getWorkflow(id);
            if (!existing) {
                throw new common_1.HttpException('Workflow not found', common_1.HttpStatus.NOT_FOUND);
            }
            const updated = await this.workflowService.updateWorkflow(id, updates);
            this.logger.log(`Updated workflow: ${id}`);
            return {
                success: true,
                data: updated,
                message: `Workflow updated successfully`,
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error updating workflow ${id}: ${error}`);
            throw new common_1.HttpException(`Failed to update workflow: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async triggerWorkflow(id, body, req) {
        try {
            const tenantId = req.user?.tenantId || req.tenantId;
            if (!tenantId) {
                throw new common_1.HttpException('Tenant ID not found in request', common_1.HttpStatus.UNAUTHORIZED);
            }
            const execution = await this.workflowService.triggerWorkflow(id, {
                tenantId,
                entityId: body?.entityId,
                entityData: body?.entityData,
                userId: req.user?.sub,
            });
            return {
                success: true,
                data: execution,
                message: `Workflow triggered successfully`,
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error triggering workflow ${id}: ${error}`);
            throw new common_1.HttpException(`Failed to trigger workflow: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async deleteWorkflow(id) {
        try {
            const existing = await this.workflowService.getWorkflow(id);
            if (!existing) {
                throw new common_1.HttpException('Workflow not found', common_1.HttpStatus.NOT_FOUND);
            }
            await this.workflowService.deleteWorkflow(id);
            this.logger.log(`Deleted workflow: ${id}`);
            return {
                success: true,
                message: `Workflow "${existing.name}" deleted successfully`,
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error deleting workflow ${id}: ${error}`);
            throw new common_1.HttpException(`Failed to delete workflow: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getExecutionHistory(workflowId, limit = '50') {
        try {
            const workflow = await this.workflowService.getWorkflow(workflowId);
            if (!workflow) {
                throw new common_1.HttpException('Workflow not found', common_1.HttpStatus.NOT_FOUND);
            }
            const executions = await this.workflowService.getExecutionHistory(workflowId, parseInt(limit, 10));
            return {
                success: true,
                data: executions,
                count: executions.length,
                workflow_name: workflow.name,
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error fetching executions for ${workflowId}: ${error}`);
            throw new common_1.HttpException(`Failed to fetch execution history: ${error}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
};
exports.WorkflowController = WorkflowController;
__decorate([
    (0, common_1.Get)(),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], WorkflowController.prototype, "getWorkflows", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], WorkflowController.prototype, "getWorkflow", null);
__decorate([
    (0, common_1.Post)(),
    (0, roles_decorator_1.Roles)('admin'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], WorkflowController.prototype, "createWorkflow", null);
__decorate([
    (0, common_1.Put)(':id'),
    (0, roles_decorator_1.Roles)('admin'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], WorkflowController.prototype, "updateWorkflow", null);
__decorate([
    (0, common_1.Post)(':id/trigger'),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], WorkflowController.prototype, "triggerWorkflow", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, roles_decorator_1.Roles)('admin'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], WorkflowController.prototype, "deleteWorkflow", null);
__decorate([
    (0, common_1.Get)(':id/executions'),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], WorkflowController.prototype, "getExecutionHistory", null);
exports.WorkflowController = WorkflowController = __decorate([
    (0, common_1.Controller)('workflows'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [workflow_service_1.WorkflowService])
], WorkflowController);
//# sourceMappingURL=workflow.controller.js.map