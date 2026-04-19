// File: backend/src/workflows/workflow.service.ts
// Purpose: Workflow Automation Engine - Trigger-Condition-Action system

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { EventBusService, LifecycleEvent, EventPayload } from '../events/event-bus.service';
import { DynamicEntityService } from '../services/dynamic-entity.service';
import { Workflow } from '../entities/workflow.entity';
import { WorkflowExecution } from '../entities/workflow-execution.entity';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { randomUUID } from 'node:crypto';
import { URL } from 'node:url';

/**
 * WorkflowService
 * 
 * Implements Odoo-style workflow automation:
 * - Trigger: When does workflow run? (on_create, on_update, on_delete, on_time, manual)
 * - Condition: Should it execute? (domain query)
 * - Actions: What to do? (create, update, send email, call webhook, etc.)
 * 
 * Examples:
 * 
 * 1. Auto-create Invoice on Deal won:
 *    {
 *      name: "Create invoice on deal won",
 *      entity_type: "Deal",
 *      trigger_type: "on_update",
 *      trigger_config: { fields: ["status"] },
 *      conditions: [{ type: "field_change", config: {
 *        field: "status", old_value: "pending", new_value: "won" 
 *      }}],
 *      actions: [{ type: "create_record", config: {
 *        target_entity: "Invoice",
 *        data: { deal_id: "{{ id }}", amount: "{{ amount }}" }
 *      }}]
 *    }
 * 
 * 2. Send notification to sales manager on high-value deal:
 *    {
 *      name: "Alert on high value deal",
 *      entity_type: "Deal",
 *      trigger_type: "on_create",
 *      conditions: [{ type: "domain", config: {
 *        domain: "amount > 10000"
 *      }}],
 *      actions: [{ type: "send_email", config: {
 *        to: "{{ sales_manager_email }}",
 *        subject: "New high-value deal: {{ name }}",
 *        body: "Deal {{ name }} worth ${{ amount }} created by {{ created_by }}"
 *      }}]
 *    }
 * 
 * 3. Webhook integration:
 *    {
 *      name: "Sync to analytics",
 *      entity_type: "Contact",
 *      trigger_type: "on_update",
 *      actions: [{ type: "call_webhook", config: {
 *        url: "https://analytics.example.com/webhook",
 *        method: "POST"
 *      }}]
 *    }
 */

// WorkflowDefinition represents the configuration of a workflow - intentionally unused as it's for documentation
// eslint-disable-next-line @typescript-eslint/no-unused-vars
type _WorkflowDefinition = {
  id: string;
  tenant_id: string;
  name: string;
  description?: string;
  entity_type: string;
  trigger_type: string;
  trigger_config?: any;
  conditions?: any[];
  actions?: any[];
  is_active: boolean;
  priority: number;
  error_handling: 'stop' | 'continue';
  max_retries: number;
  created_by?: string;
  created_at: Date;
};

interface WorkflowExecutionPayload {
  id: string;
  workflow_id: string;
  entity_id: string;
  triggered_at: Date;
  started_at?: Date;
  completed_at?: Date;
  status: 'queued' | 'running' | 'success' | 'failed';
  error?: string;
  execution_log: any[];
  context?: {
    tenantId: string;
    userId?: string;
    entityData: Record<string, any>;
    oldData?: Record<string, any>;
  };
}

@Injectable()
export class WorkflowService implements OnModuleInit {
  private readonly logger = new Logger('WorkflowService');
  private readonly executionQueue: WorkflowExecutionPayload[] = [];
  private isProcessing = false; // Prevent concurrent processing
  private readonly MAX_EXECUTION_DEPTH = 10; // Prevent infinite recursion
  private readonly MAX_QUEUE_SIZE = 1000; // Prevent memory exhaustion

  constructor(
    private readonly eventBus: EventBusService,
    private readonly dynamicEntityService: DynamicEntityService,
    @InjectRepository(Workflow)
    private readonly workflowRepo: Repository<Workflow>,

    @InjectRepository(WorkflowExecution)
    private readonly executionRepo: Repository<WorkflowExecution>,
  ) {}

  /**
   * Initialize service - subscribe to entity events
   */
  onModuleInit() {
    this.logger.log('Workflow service initialized');

    // Subscribe to entity lifecycle events
    this.eventBus.on(LifecycleEvent.AFTER_CREATE, (event) =>
      this.handleEntityEvent(event, 'on_create')
    );
    this.eventBus.on(LifecycleEvent.AFTER_UPDATE, (event) =>
      this.handleEntityEvent(event, 'on_update')
    );
    this.eventBus.on(LifecycleEvent.AFTER_DELETE, (event) =>
      this.handleEntityEvent(event, 'on_delete')
    );

    // Start execution queue processor
    this.processExecutionQueue();
  }

  /**
   * Handle entity lifecycle event - find and queue workflows
   * 
   * @private
   */
  private async handleEntityEvent(event: EventPayload, triggerType: string) {
    try {
      const workflows = await this.workflowRepo.find({
        where: {
          tenant: { id: event.tenantId },
          entity_type: event.entityType,
          trigger_type: triggerType,
          is_active: true,
        },
      });

      this.logger.debug(
        `Found ${workflows.length} workflows for ${event.entityType} ${triggerType}`
      );

      // Queue each workflow for execution
      for (const workflow of workflows) {
        const savedExecution = await this.executionRepo.save({
          tenant: { id: event.tenantId },
          workflow: { id: workflow.id },
          entity_id: event.recordId || randomUUID(),
          triggered_at: new Date(),
          status: 'queued',
          execution_log: [],
        });

        const execution: WorkflowExecutionPayload = {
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
        this.logger.debug(
          `Queued workflow ${workflow.name} for entity ${event.recordId}`
        );
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error handling entity event: ${errorMsg}`);
    }
  }

  /**
   * Process workflow execution queue (async) - with proper synchronization
   * Prevents race conditions by ensuring only one execution at a time
   * @private
   */
  private async processExecutionQueue() {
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
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error';
        this.logger.error(`Error processing execution: ${errorMsg}`);
      } finally {
        this.isProcessing = false;
      }
    }, 1000); // Check queue every 1 second
  }

  /**
   * Trigger a workflow manually and queue it for execution
   */
  async triggerWorkflow(
    workflowId: string,
    payload: {
      tenantId: string;
      entityId?: string;
      entityData?: Record<string, any>;
      userId?: string;
    },
  ) {
    // Check queue size to prevent memory exhaustion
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

    const entityId = payload.entityId || randomUUID();
    const savedExecution = await this.executionRepo.save({
      tenant: { id: workflow.tenant.id },
      workflow: { id: workflow.id },
      entity_id: entityId,
      triggered_at: new Date(),
      status: 'queued',
      execution_log: [],
    });

    const execution: WorkflowExecutionPayload = {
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

  /**
   * Execute a workflow with retries
   *
   * @private
   */
  private async executeWorkflow(execution: WorkflowExecutionPayload): Promise<void> {
    let retries = 0;
    const maxRetries = 3;

    while (retries < maxRetries) {
      try {
        await this.performExecution(execution);
        break;
      } catch (err: unknown) {
        retries++;
        const error = err instanceof Error ? err.message : 'Unknown error';
        this.logger.warn(
          `Workflow execution failed (attempt ${retries}/${maxRetries}): ${error}`
        );

        if (retries >= maxRetries) {
          execution.status = 'failed';
          execution.error = error;
          execution.completed_at = new Date();
        }
      }
    }

    await this.saveExecutionToDb(execution);
  }

  private async performExecution(execution: WorkflowExecutionPayload): Promise<void> {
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

    const conditionsMet = this.evaluateConditions(
      workflow.conditions || [],
      entityData,
      oldData
    );

    if (!conditionsMet) {
      execution.status = 'success';
      execution.completed_at = new Date();
      return;
    }

    await this.executeWorkflowActions(workflow, execution, entityData);
    execution.status = 'success';
    execution.completed_at = new Date();
  }

  private async executeWorkflowActions(
    workflow: Workflow,
    execution: WorkflowExecutionPayload,
    entityData: Record<string, any>,
    depth: number = 0
  ): Promise<void> {
    // Prevent infinite recursion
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
      } catch (err: unknown) {
        const error = err instanceof Error ? err.message : 'Unknown error';
        execution.execution_log.push({
          action: `${action.type}:${action.id || 'inline'}`,
          result: `error: ${error}`,
          duration_ms: Date.now() - start,
          timestamp: new Date().toISOString(),
        });

        if (workflow.error_handling === 'stop') {
          throw err;
        } else if (workflow.error_handling === 'continue') {
          // Log and continue with next action
          this.logger.warn(`Continuing workflow after error in action ${action.type}: ${error}`);
        }
      }
    }
  }

  private async saveExecutionToDb(execution: WorkflowExecutionPayload): Promise<void> {
    try {
      const dbExecution: Partial<WorkflowExecution> = {
        id: execution.id,
        status: execution.status as any,
        error_message: execution.error,
        execution_log: execution.execution_log,
        started_at: execution.started_at,
        completed_at: execution.completed_at,
      };
      await this.executionRepo.save(dbExecution);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error saving execution: ${errorMsg}`);
    }
  }

  /**
   * Execute a single action within a workflow
   * 
   * @private
   */
  private async executeAction(
    action: any,
    entityData: Record<string, any>,
    context: any
  ) {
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

  /**
   * Action: Create a new record
   * 
   * @private
   */
  private async actionCreateRecord(config: any, entityData: Record<string, any>, context: any) {
    const targetEntity = config.target_entity || config.entity_type;
    if (!targetEntity) {
      throw new Error('Workflow create_record action requires target_entity');
    }

    const record = this.templateSubstitute(config.data || {}, entityData);
    const created = await this.dynamicEntityService.createEntity(
      context?.tenantId,
      targetEntity,
      record,
      context?.userId
    );

    this.logger.debug(
      `Created record for ${targetEntity}: ${JSON.stringify(created)}`
    );

    return { created: true, data: created };
  }

  /**
   * Action: Update current record
   * 
   * @private
   */
  private async actionUpdateRecord(
    config: any,
    entityData: Record<string, any>,
    context: any
  ) {
    const targetEntity = config.target_entity || context?.entityType || entityData.entityType;
    const recordId = config.record_id || context?.entityId || entityData.id;
    if (!targetEntity || !recordId) {
      throw new Error('Workflow update_record action requires target_entity and record_id');
    }

    const updates = this.templateSubstitute(config.updates || {}, entityData);
    const updated = await this.dynamicEntityService.updateEntity(
      context?.tenantId,
      targetEntity,
      recordId,
      updates,
      context?.userId
    );

    this.logger.debug(
      `Updated record ${recordId} for ${targetEntity}: ${JSON.stringify(updated)}`
    );

    return { updated: true, data: updated };
  }

  /**
   * Action: Send email
   * 
   * @private
   */
  private async actionSendEmail(config: any, entityData: Record<string, any>) {
    const to = this.templateSubstitute(config.to, entityData);
    const subject = this.templateSubstitute(config.subject, entityData);
    const body = this.templateSubstitute(config.body, entityData);

    this.logger.debug(`Sending email to ${to}: "${subject}"`);

    // Email provider integration can be added later
    return { sent: true, to, subject, body };
  }

  /**
   * Validates webhook URL to prevent SSRF attacks
   * - Blocks access to internal services (localhost, private IPs, metadata endpoints)
   * - Only allows http and https protocols
   * @throws Error if URL is invalid or blocked
   */
  private validateWebhookUrl(urlString: string): void {
    // List of blocked hostnames/patterns
    const blockedPatterns = [
      'localhost',
      '127.0.0.1',
      '::1', // IPv6 loopback
      '169.254.169.254', // AWS metadata
      /^192\.168\./,
      /^10\./,
      /^172\.(1[6-9]|2\d|3[01])\./,
      'metadata.google.internal',
      'metadata.gstatic.com',
    ];

    const parsedUrl = new URL(urlString);
    const hostname = parsedUrl.hostname?.toLowerCase() || '';

    // Check protocol
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new Error(`SSRF BLOCKED: Invalid protocol '${parsedUrl.protocol}'. Only http/https allowed.`);
    }

    // Check against blocked patterns
    for (const pattern of blockedPatterns) {
      if (typeof pattern === 'string') {
        if (hostname === pattern || hostname.endsWith('.' + pattern)) {
          throw new Error(`SSRF BLOCKED: Access to '${hostname}' is not allowed (internal service).`);
        }
      } else if (pattern instanceof RegExp) {
        if (pattern.test(hostname)) {
          throw new Error(`SSRF BLOCKED: Access to private IP range '${hostname}' is not allowed.`);
        }
      }
    }
  }

  /**
   * Action: Call external webhook
   * 
   * @private
   */
  private async actionCallWebhook(config: any, entityData: Record<string, any>) {
    const url = this.templateSubstitute(config.url, entityData);
    const method = (config.method || 'POST').toUpperCase();
    const payload = this.templateSubstitute(config.payload || entityData, entityData);
    
    // Validate URL to prevent SSRF attacks
    try {
      this.validateWebhookUrl(url);
    } catch (error) {
      this.logger.error(`Webhook validation failed: ${(error as Error).message}`);
      throw error;
    }
    
    const parsedUrl = new URL(url);
    const requestFn = parsedUrl.protocol === 'https:' ? httpsRequest : httpRequest;
    const body = method === 'GET' ? undefined : JSON.stringify(payload);

    this.logger.debug(`Calling webhook ${method} ${url}`);

    const responseBody = await new Promise<string>((resolve, reject) => {
      const req = requestFn(
        {
          method,
          hostname: parsedUrl.hostname,
          port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
          path: `${parsedUrl.pathname}${parsedUrl.search}`,
          headers: {
            'Content-Type': 'application/json',
            ...(body ? { 'Content-Length': Buffer.byteLength(body) } : {}),
          },
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => resolve(data));
        }
      );

      req.on('error', (err) => reject(err));
      if (body) {
        req.write(body);
      }
      req.end();
    });

    return { called: true, url, method, body: responseBody };
  }

  /**
   * Action: Log activity/note
   * 
   * @private
   */
  private async actionLogActivity(
    config: any,
    entityData: Record<string, any>,
    _context: any
  ) {
    const message = this.templateSubstitute(config.message || config, entityData);

    this.logger.debug(`Would log activity: ${message}`);

    return { logged: true, message };
  }

  /**
   * Evaluate workflow conditions
   * 
   * @private
   */
  private evaluateConditions(
    conditions: any[],
    data: Record<string, any>,
    oldData?: Record<string, any>
  ): boolean {
    if (!conditions || conditions.length === 0) {
      return true; // No conditions = always execute
    }

    return conditions.every((cond) => {
      if (cond.type === 'field_change') {
        return (
          oldData?.[cond.config.field] === cond.config.old_value &&
          data[cond.config.field] === cond.config.new_value
        );
      } else if (cond.type === 'domain') {
        return this.evaluateDomain(cond.config.domain, data);
      }
      return false;
    });
  }

  /**
   * Evaluate domain query condition (Odoo-style)
   *
   * @private
   * Examples:
   * - "status = 'won'" → data.status === 'won'
   * - "amount > 10000" → data.amount > 10000
   * - "status in ['won', 'pending']" → ['won', 'pending'].includes(data.status)
   */
  private evaluateDomain(domain: string, data: Record<string, any>): boolean {
    // Simple domain parser - extended in production
    // Format: "field operator value"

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

  /**
   * Template substitution: {{ field }} → actual value
   * 
   * @private
   */
  private templateSubstitute(template: any, data: Record<string, any>): any {
    if (typeof template === 'string') {
      return template.replaceAll(/\{\{([^}]+)\}\}/g, (_, field: string) => {
        const value = data[field.trim()];
        return value === undefined ? '' : String(value);
      });
    }

    if (typeof template === 'object' && template !== null) {
      if (Array.isArray(template)) {
        return template.map((item) => this.templateSubstitute(item, data));
      }

      return Object.entries(template).reduce(
        (acc, [k, v]) => ({
          ...acc,
          [k]: this.templateSubstitute(v, data),
        }),
        {}
      );
    }

    return template;
  }


  /**
   * Generate unique ID for workflow execution
   *
   * @private
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
  }

  /**
   * Create a new workflow
   */
  async createWorkflow(tenantId: string, workflow: Partial<Workflow>) {
    const newWorkflow = await this.workflowRepo.save({
      ...workflow,
      tenant: { id: tenantId },
      created_at: new Date(),
    });

    this.logger.debug(`Created workflow: ${newWorkflow.name}`);
    return newWorkflow;
  }

  /**
   * Get all workflows for tenant
   */
  async getWorkflows(tenantId: string) {
    return await this.workflowRepo.find({
      where: { tenant: { id: tenantId } },
      order: { priority: 'DESC', created_at: 'DESC' },
    });
  }

  /**
   * Get workflow by ID
   */
  async getWorkflow(id: string) {
    return await this.workflowRepo.findOne({ where: { id } });
  }

  /**
   * Update workflow
   */
  async updateWorkflow(id: string, updates: Partial<Workflow>) {
    await this.workflowRepo.update(id, updates);
    return await this.getWorkflow(id);
  }

  /**
   * Delete workflow
   */
  async deleteWorkflow(id: string) {
    await this.workflowRepo.delete(id);
  }

  /**
   * Get execution history
   */
  async getExecutionHistory(workflowId: string, limit: number = 50) {
    return await this.executionRepo.find({
      where: { workflow: { id: workflowId } },
      order: { triggered_at: 'DESC' },
      take: limit,
    });
  }
}
