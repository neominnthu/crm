import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Request,
  UseGuards,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { WorkflowService } from './workflow.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Workflow } from '../entities/workflow.entity';

/**
 * WorkflowController
 * 
 * REST API endpoints for workflow automation management:
 * - GET /workflows: List all workflows for tenant
 * - GET /workflows/:id: Get workflow details
 * - POST /workflows: Create new workflow
 * - PUT /workflows/:id: Update workflow
 * - DELETE /workflows/:id: Delete workflow
 * - GET /workflows/:id/executions: Get execution history
 */
@Controller('workflows')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WorkflowController {
  private readonly logger = new Logger('WorkflowController');

  constructor(private readonly workflowService: WorkflowService) {}

  /**
   * GET /workflows
   * List all workflows for the current tenant
   */
  @Get()
  @Roles('admin', 'user')
  async getWorkflows(@Request() req) {
    try {
      const tenantId = req.user?.tenantId || req.tenantId;
      if (!tenantId) {
        throw new HttpException(
          'Tenant ID not found in request',
          HttpStatus.UNAUTHORIZED,
        );
      }

      const workflows = await this.workflowService.getWorkflows(tenantId);
      return {
        success: true,
        data: workflows,
        count: workflows.length,
      };
    } catch (err: unknown) {
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error fetching workflows: ${error}`);
      throw new HttpException(
        `Failed to fetch workflows: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * GET /workflows/:id
   * Get workflow details by ID
   */
  @Get(':id')
  @Roles('admin', 'user')
  async getWorkflow(@Param('id') id: string) {
    try {
      const workflow = await this.workflowService.getWorkflow(id);
      if (!workflow) {
        throw new HttpException('Workflow not found', HttpStatus.NOT_FOUND);
      }

      return {
        success: true,
        data: workflow,
      };
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error fetching workflow ${id}: ${error}`);
      throw new HttpException(
        `Failed to fetch workflow: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * POST /workflows
   * Create a new workflow
   */
  @Post()
  @Roles('admin')
  async createWorkflow(
    @Body()
    workflowData: Partial<Workflow>,
    @Request() req,
  ) {
    try {
      const tenantId = req.user?.tenantId || req.tenantId;
      if (!tenantId) {
        throw new HttpException(
          'Tenant ID not found in request',
          HttpStatus.UNAUTHORIZED,
        );
      }

      // Validate required fields
      if (!workflowData.name || !workflowData.entity_type || !workflowData.trigger_type) {
        throw new HttpException(
          'Missing required fields: name, entity_type, trigger_type',
          HttpStatus.BAD_REQUEST,
        );
      }

      const created = await this.workflowService.createWorkflow(
        tenantId,
        {
          ...workflowData,
          created_by: req.user?.sub,
        },
      );

      this.logger.log(`Created workflow: ${created.id}`);
      return {
        success: true,
        data: created,
        message: `Workflow "${created.name}" created successfully`,
      };
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error creating workflow: ${error}`);
      throw new HttpException(
        `Failed to create workflow: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * PUT /workflows/:id
   * Update an existing workflow
   */
  @Put(':id')
  @Roles('admin')
  async updateWorkflow(
    @Param('id') id: string,
    @Body() updates: Partial<Workflow>,
  ) {
    try {
      const existing = await this.workflowService.getWorkflow(id);
      if (!existing) {
        throw new HttpException('Workflow not found', HttpStatus.NOT_FOUND);
      }

      const updated = await this.workflowService.updateWorkflow(id, updates);

      this.logger.log(`Updated workflow: ${id}`);
      return {
        success: true,
        data: updated,
        message: `Workflow updated successfully`,
      };
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error updating workflow ${id}: ${error}`);
      throw new HttpException(
        `Failed to update workflow: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * POST /workflows/:id/trigger
   * Trigger a workflow manually
   */
  @Post(':id/trigger')
  @Roles('admin', 'user')
  async triggerWorkflow(
    @Param('id') id: string,
    @Body() body: { entityId?: string; entityData?: Record<string, any> },
    @Request() req,
  ) {
    try {
      const tenantId = req.user?.tenantId || req.tenantId;
      if (!tenantId) {
        throw new HttpException(
          'Tenant ID not found in request',
          HttpStatus.UNAUTHORIZED,
        );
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
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error triggering workflow ${id}: ${error}`);
      throw new HttpException(
        `Failed to trigger workflow: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * DELETE /workflows/:id
   * Delete a workflow
   */
  @Delete(':id')
  @Roles('admin')
  async deleteWorkflow(@Param('id') id: string) {
    try {
      const existing = await this.workflowService.getWorkflow(id);
      if (!existing) {
        throw new HttpException('Workflow not found', HttpStatus.NOT_FOUND);
      }

      await this.workflowService.deleteWorkflow(id);

      this.logger.log(`Deleted workflow: ${id}`);
      return {
        success: true,
        message: `Workflow "${existing.name}" deleted successfully`,
      };
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error deleting workflow ${id}: ${error}`);
      throw new HttpException(
        `Failed to delete workflow: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * GET /workflows/:id/executions
   * Get execution history for a workflow
   */
  @Get(':id/executions')
  @Roles('admin', 'user')
  async getExecutionHistory(
    @Param('id') workflowId: string,
    @Query('limit') limit: string = '50',
  ) {
    try {
      const workflow = await this.workflowService.getWorkflow(workflowId);
      if (!workflow) {
        throw new HttpException('Workflow not found', HttpStatus.NOT_FOUND);
      }

      const executions = await this.workflowService.getExecutionHistory(
        workflowId,
        parseInt(limit, 10),
      );

      return {
        success: true,
        data: executions,
        count: executions.length,
        workflow_name: workflow.name,
      };
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error fetching executions for ${workflowId}: ${error}`);
      throw new HttpException(
        `Failed to fetch execution history: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
