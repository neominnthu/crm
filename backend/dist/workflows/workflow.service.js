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
exports.WorkflowService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const typeorm_2 = require("@nestjs/typeorm");
const event_bus_service_1 = require("../events/event-bus.service");
const dynamic_entity_service_1 = require("../services/dynamic-entity.service");
const workflow_entity_1 = require("../entities/workflow.entity");
const workflow_execution_entity_1 = require("../entities/workflow-execution.entity");
const node_http_1 = require("node:http");
const node_https_1 = require("node:https");
const node_crypto_1 = require("node:crypto");
const node_url_1 = require("node:url");
let WorkflowService = class WorkflowService {
    constructor(eventBus, dynamicEntityService, workflowRepo, executionRepo) {
        this.eventBus = eventBus;
        this.dynamicEntityService = dynamicEntityService;
        this.workflowRepo = workflowRepo;
        this.executionRepo = executionRepo;
        this.logger = new common_1.Logger('WorkflowService');
        this.executionQueue = [];
        this.isProcessing = false;
        this.MAX_EXECUTION_DEPTH = 10;
        this.MAX_QUEUE_SIZE = 1000;
    }
    onModuleInit() {
        this.logger.log('Workflow service initialized');
        this.eventBus.on(event_bus_service_1.LifecycleEvent.AFTER_CREATE, (event) => this.handleEntityEvent(event, 'on_create'));
        this.eventBus.on(event_bus_service_1.LifecycleEvent.AFTER_UPDATE, (event) => this.handleEntityEvent(event, 'on_update'));
        this.eventBus.on(event_bus_service_1.LifecycleEvent.AFTER_DELETE, (event) => this.handleEntityEvent(event, 'on_delete'));
        this.processExecutionQueue();
    }
    async handleEntityEvent(event, triggerType) {
        try {
            const workflows = await this.workflowRepo.find({
                where: {
                    tenant: { id: event.tenantId },
                    entity_type: event.entityType,
                    trigger_type: triggerType,
                    is_active: true,
                },
            });
            this.logger.debug(`Found ${workflows.length} workflows for ${event.entityType} ${triggerType}`);
            for (const workflow of workflows) {
                const savedExecution = await this.executionRepo.save({
                    tenant: { id: event.tenantId },
                    workflow: { id: workflow.id },
                    entity_id: event.recordId || (0, node_crypto_1.randomUUID)(),
                    triggered_at: new Date(),
                    status: 'queued',
                    execution_log: [],
                });
                const execution = {
                    id: savedExecution.id,
                    workflow_id: workflow.id,
                    entity_id: savedExecution.entity_id,
                    triggered_at: savedExecution.triggered_at,
                    status: 'queued',
                    execution_log: [],
                    context: {
                        tenantId: event.tenantId,
                        userId: event.userId,
                        entityData: event.data || {},
                        oldData: event.oldData,
                    },
                };
                this.executionQueue.push(execution);
                this.logger.debug(`Queued workflow ${workflow.name} for entity ${event.recordId}`);
            }
        }
        catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error handling entity event: ${errorMsg}`);
        }
    }
    async processExecutionQueue() {
        setInterval(async () => {
            if (this.isProcessing || this.executionQueue.length === 0) {
                return;
            }
            this.isProcessing = true;
            try {
                const execution = this.executionQueue.shift();
                if (!execution) {
                    return;
                }
                await this.executeWorkflow(execution);
            }
            catch (err) {
                const errorMsg = err instanceof Error ? err.message : 'Unknown error';
                this.logger.error(`Error processing execution: ${errorMsg}`);
            }
            finally {
                this.isProcessing = false;
            }
        }, 1000);
    }
    async triggerWorkflow(workflowId, payload) {
        if (this.executionQueue.length >= this.MAX_QUEUE_SIZE) {
            throw new Error(`Workflow queue is full (max: ${this.MAX_QUEUE_SIZE})`);
        }
        const workflow = await this.workflowRepo.findOne({
            where: { id: workflowId },
            relations: ['tenant'],
        });
        if (!workflow) {
            throw new Error(`Workflow ${workflowId} not found`);
        }
        const entityId = payload.entityId || (0, node_crypto_1.randomUUID)();
        const savedExecution = await this.executionRepo.save({
            tenant: { id: workflow.tenant.id },
            workflow: { id: workflow.id },
            entity_id: entityId,
            triggered_at: new Date(),
            status: 'queued',
            execution_log: [],
        });
        const execution = {
            id: savedExecution.id,
            workflow_id: workflow.id,
            entity_id: entityId,
            triggered_at: savedExecution.triggered_at,
            status: 'queued',
            execution_log: [],
            context: {
                tenantId: payload.tenantId,
                userId: payload.userId,
                entityData: payload.entityData || {},
            },
        };
        this.executionQueue.push(execution);
        this.logger.log(`Manually queued workflow ${workflow.name}`);
        return savedExecution;
    }
    async executeWorkflow(execution) {
        let retries = 0;
        const maxRetries = 3;
        while (retries < maxRetries) {
            try {
                await this.performExecution(execution);
                break;
            }
            catch (err) {
                retries++;
                const error = err instanceof Error ? err.message : 'Unknown error';
                this.logger.warn(`Workflow execution failed (attempt ${retries}/${maxRetries}): ${error}`);
                if (retries >= maxRetries) {
                    execution.status = 'failed';
                    execution.error = error;
                    execution.completed_at = new Date();
                }
            }
        }
        await this.saveExecutionToDb(execution);
    }
    async performExecution(execution) {
        execution.status = 'running';
        execution.started_at = new Date();
        const workflow = await this.workflowRepo.findOne({
            where: { id: execution.workflow_id },
        });
        if (!workflow) {
            throw new Error(`Workflow ${execution.workflow_id} not found`);
        }
        const entityData = execution.context?.entityData || {};
        const oldData = execution.context?.oldData;
        const conditionsMet = this.evaluateConditions(workflow.conditions || [], entityData, oldData);
        if (!conditionsMet) {
            execution.status = 'success';
            execution.completed_at = new Date();
            return;
        }
        await this.executeWorkflowActions(workflow, execution, entityData);
        execution.status = 'success';
        execution.completed_at = new Date();
    }
    async executeWorkflowActions(workflow, execution, entityData, depth = 0) {
        if (depth > this.MAX_EXECUTION_DEPTH) {
            const error = `Workflow execution depth exceeded (max: ${this.MAX_EXECUTION_DEPTH})`;
            this.logger.error(`RECURSION LIMIT: ${error}`);
            execution.error = error;
            throw new Error(error);
        }
        for (const action of workflow.actions || []) {
            const start = Date.now();
            try {
                await this.executeAction(action, entityData, execution.context);
                execution.execution_log.push({
                    action: `${action.type}:${action.id || 'inline'}`,
                    result: 'success',
                    duration_ms: Date.now() - start,
                    timestamp: new Date().toISOString(),
                });
            }
            catch (err) {
                const error = err instanceof Error ? err.message : 'Unknown error';
                execution.execution_log.push({
                    action: `${action.type}:${action.id || 'inline'}`,
                    result: `error: ${error}`,
                    duration_ms: Date.now() - start,
                    timestamp: new Date().toISOString(),
                });
                if (workflow.error_handling === 'stop') {
                    throw err;
                }
                else if (workflow.error_handling === 'continue') {
                    this.logger.warn(`Continuing workflow after error in action ${action.type}: ${error}`);
                }
            }
        }
    }
    async saveExecutionToDb(execution) {
        try {
            const dbExecution = {
                id: execution.id,
                status: execution.status,
                error_message: execution.error,
                execution_log: execution.execution_log,
                started_at: execution.started_at,
                completed_at: execution.completed_at,
            };
            await this.executionRepo.save(dbExecution);
        }
        catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`Error saving execution: ${errorMsg}`);
        }
    }
    async executeAction(action, entityData, context) {
        const { type, config } = action;
        switch (type) {
            case 'create_record':
                return await this.actionCreateRecord(config, entityData, context);
            case 'update_record':
                return await this.actionUpdateRecord(config, entityData, context);
            case 'send_email':
                return await this.actionSendEmail(config, entityData);
            case 'call_webhook':
                return await this.actionCallWebhook(config, entityData);
            case 'log_activity':
                return await this.actionLogActivity(config, entityData, context);
            default:
                throw new Error(`Unknown action type: ${type}`);
        }
    }
    async actionCreateRecord(config, entityData, context) {
        const targetEntity = config.target_entity || config.entity_type;
        if (!targetEntity) {
            throw new Error('Workflow create_record action requires target_entity');
        }
        const record = this.templateSubstitute(config.data || {}, entityData);
        const created = await this.dynamicEntityService.createEntity(context?.tenantId, targetEntity, record, context?.userId);
        this.logger.debug(`Created record for ${targetEntity}: ${JSON.stringify(created)}`);
        return { created: true, data: created };
    }
    async actionUpdateRecord(config, entityData, context) {
        const targetEntity = config.target_entity || context?.entityType || entityData.entityType;
        const recordId = config.record_id || context?.entityId || entityData.id;
        if (!targetEntity || !recordId) {
            throw new Error('Workflow update_record action requires target_entity and record_id');
        }
        const updates = this.templateSubstitute(config.updates || {}, entityData);
        const updated = await this.dynamicEntityService.updateEntity(context?.tenantId, targetEntity, recordId, updates, context?.userId);
        this.logger.debug(`Updated record ${recordId} for ${targetEntity}: ${JSON.stringify(updated)}`);
        return { updated: true, data: updated };
    }
    async actionSendEmail(config, entityData) {
        const to = this.templateSubstitute(config.to, entityData);
        const subject = this.templateSubstitute(config.subject, entityData);
        const body = this.templateSubstitute(config.body, entityData);
        this.logger.debug(`Sending email to ${to}: "${subject}"`);
        return { sent: true, to, subject, body };
    }
    validateWebhookUrl(urlString) {
        const blockedPatterns = [
            'localhost',
            '127.0.0.1',
            '::1',
            '169.254.169.254',
            /^192\.168\./,
            /^10\./,
            /^172\.(1[6-9]|2\d|3[01])\./,
            'metadata.google.internal',
            'metadata.gstatic.com',
        ];
        const parsedUrl = new node_url_1.URL(urlString);
        const hostname = parsedUrl.hostname?.toLowerCase() || '';
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
            throw new Error(`SSRF BLOCKED: Invalid protocol '${parsedUrl.protocol}'. Only http/https allowed.`);
        }
        for (const pattern of blockedPatterns) {
            if (typeof pattern === 'string') {
                if (hostname === pattern || hostname.endsWith('.' + pattern)) {
                    throw new Error(`SSRF BLOCKED: Access to '${hostname}' is not allowed (internal service).`);
                }
            }
            else if (pattern instanceof RegExp) {
                if (pattern.test(hostname)) {
                    throw new Error(`SSRF BLOCKED: Access to private IP range '${hostname}' is not allowed.`);
                }
            }
        }
    }
    async actionCallWebhook(config, entityData) {
        const url = this.templateSubstitute(config.url, entityData);
        const method = (config.method || 'POST').toUpperCase();
        const payload = this.templateSubstitute(config.payload || entityData, entityData);
        try {
            this.validateWebhookUrl(url);
        }
        catch (error) {
            this.logger.error(`Webhook validation failed: ${error.message}`);
            throw error;
        }
        const parsedUrl = new node_url_1.URL(url);
        const requestFn = parsedUrl.protocol === 'https:' ? node_https_1.request : node_http_1.request;
        const body = method === 'GET' ? undefined : JSON.stringify(payload);
        this.logger.debug(`Calling webhook ${method} ${url}`);
        const responseBody = await new Promise((resolve, reject) => {
            const req = requestFn({
                method,
                hostname: parsedUrl.hostname,
                port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
                path: `${parsedUrl.pathname}${parsedUrl.search}`,
                headers: {
                    'Content-Type': 'application/json',
                    ...(body ? { 'Content-Length': Buffer.byteLength(body) } : {}),
                },
            }, (res) => {
                let data = '';
                res.on('data', (chunk) => {
                    data += chunk;
                });
                res.on('end', () => resolve(data));
            });
            req.on('error', (err) => reject(err));
            if (body) {
                req.write(body);
            }
            req.end();
        });
        return { called: true, url, method, body: responseBody };
    }
    async actionLogActivity(config, entityData, _context) {
        const message = this.templateSubstitute(config.message || config, entityData);
        this.logger.debug(`Would log activity: ${message}`);
        return { logged: true, message };
    }
    evaluateConditions(conditions, data, oldData) {
        if (!conditions || conditions.length === 0) {
            return true;
        }
        return conditions.every((cond) => {
            if (cond.type === 'field_change') {
                return (oldData?.[cond.config.field] === cond.config.old_value &&
                    data[cond.config.field] === cond.config.new_value);
            }
            else if (cond.type === 'domain') {
                return this.evaluateDomain(cond.config.domain, data);
            }
            return false;
        });
    }
    evaluateDomain(domain, data) {
        const domainRegex = /(\w+)\s*([=><]+)\s*'?([^']+)'?/;
        const match = domainRegex.exec(domain);
        if (!match) {
            this.logger.warn(`Invalid domain: ${domain}`);
            return false;
        }
        const [, field, operator, value] = match;
        const fieldValue = data[field];
        switch (operator) {
            case '=':
            case '==':
                return fieldValue === value;
            case '!=':
            case '<>':
                return fieldValue !== value;
            case '>':
                return fieldValue > value;
            case '>=':
                return fieldValue >= value;
            case '<':
                return fieldValue < value;
            case '<=':
                return fieldValue <= value;
            default:
                return false;
        }
    }
    templateSubstitute(template, data) {
        if (typeof template === 'string') {
            return template.replaceAll(/\{\{([^}]+)\}\}/g, (_, field) => {
                const value = data[field.trim()];
                return value === undefined ? '' : String(value);
            });
        }
        if (typeof template === 'object' && template !== null) {
            if (Array.isArray(template)) {
                return template.map((item) => this.templateSubstitute(item, data));
            }
            return Object.entries(template).reduce((acc, [k, v]) => ({
                ...acc,
                [k]: this.templateSubstitute(v, data),
            }), {});
        }
        return template;
    }
    generateId() {
        return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
    }
    async createWorkflow(tenantId, workflow) {
        const newWorkflow = await this.workflowRepo.save({
            ...workflow,
            tenant: { id: tenantId },
            created_at: new Date(),
        });
        this.logger.debug(`Created workflow: ${newWorkflow.name}`);
        return newWorkflow;
    }
    async getWorkflows(tenantId) {
        return await this.workflowRepo.find({
            where: { tenant: { id: tenantId } },
            order: { priority: 'DESC', created_at: 'DESC' },
        });
    }
    async getWorkflow(id) {
        return await this.workflowRepo.findOne({ where: { id } });
    }
    async updateWorkflow(id, updates) {
        await this.workflowRepo.update(id, updates);
        return await this.getWorkflow(id);
    }
    async deleteWorkflow(id) {
        await this.workflowRepo.delete(id);
    }
    async getExecutionHistory(workflowId, limit = 50) {
        return await this.executionRepo.find({
            where: { workflow: { id: workflowId } },
            order: { triggered_at: 'DESC' },
            take: limit,
        });
    }
};
exports.WorkflowService = WorkflowService;
exports.WorkflowService = WorkflowService = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, typeorm_2.InjectRepository)(workflow_entity_1.Workflow)),
    __param(3, (0, typeorm_2.InjectRepository)(workflow_execution_entity_1.WorkflowExecution)),
    __metadata("design:paramtypes", [event_bus_service_1.EventBusService,
        dynamic_entity_service_1.DynamicEntityService,
        typeorm_1.Repository,
        typeorm_1.Repository])
], WorkflowService);
//# sourceMappingURL=workflow.service.js.map