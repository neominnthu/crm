import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

/**
 * AuditController
 * 
 * REST API endpoints for audit trail queries:
 * - GET /audit/history/:entityType/:entityId: Get change history for an entity
 * - GET /audit/user/:userId: Get activities by a specific user
 * - GET /audit/changes/:entityType/:entityId/:field: Get changes to a specific field
 * - GET /audit/export: Export audit trail
 * - GET /audit/stats: Get audit statistics
 */
@Controller('audit')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditController {
  private readonly logger = new Logger('AuditController');

  constructor(private readonly auditService: AuditService) {}

  /**
   * GET /audit/history/:entityType/:entityId
   * Get change history for a specific entity
   */
  @Get('history/:entityType/:entityId')
  @Roles('admin', 'user')
  async getEntityHistory(
    @Param('entityType') entityType: string,
    @Param('entityId') entityId: string,
    @Query('limit') limit: string = '100',
  ) {
    try {
      const history = await this.auditService.getEntityHistory(
        entityType,
        entityId,
        Number.parseInt(limit, 10),
      );

      return {
        success: true,
        data: history,
        count: history.length,
        entity: {
          type: entityType,
          id: entityId,
        },
      };
    } catch (err: unknown) {
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(
        `Error fetching history for ${entityType}:${entityId}: ${error}`,
      );
      throw new HttpException(
        `Failed to fetch entity history: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * GET /audit/user/:userId
   * Get activities performed by a specific user
   */
  @Get('user/:userId')
  @Roles('admin')
  async getUserActivity(
    @Param('userId') userId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    try {
      const start = startDate ? new Date(startDate) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // Default: last 7 days
      const end = endDate ? new Date(endDate) : new Date();

      // Validate dates
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        throw new HttpException(
          'Invalid date format. Use ISO 8601 format (YYYY-MM-DD)',
          HttpStatus.BAD_REQUEST,
        );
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
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error fetching user activity for ${userId}: ${error}`);
      throw new HttpException(
        `Failed to fetch user activity: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * GET /audit/logs
   * Get audit logs with filters for entity type or user
   */
  @Get('logs')
  @Roles('admin', 'user')
  async getAuditLogs(
    @Query('entityType') entityType?: string,
    @Query('userId') userId?: string,
    @Query('limit') limit: string = '100',
  ) {
    try {
      const logs = await this.auditService.getAuditLogs(
        entityType,
        userId,
        Number.parseInt(limit, 10),
      );

      return {
        success: true,
        data: logs,
        count: logs.length,
        filters: {
          entityType: entityType || 'all',
          userId: userId || 'all',
        },
      };
    } catch (err: unknown) {
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error fetching audit logs: ${error}`);
      throw new HttpException(
        `Failed to fetch audit logs: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * GET /audit/changes/:entityType/:field
   * Get all changes to a specific field
   */
  @Get('changes/:entityType/:field')
  @Roles('admin', 'user')
  async getFieldChanges(
    @Param('entityType') entityType: string,
    @Param('field') field: string,
    @Query('limit') limit: string = '50',
  ) {
    try {
      const changes = await this.auditService.getFieldChanges(
        entityType,
        field,
        Number.parseInt(limit, 10),
      );

      return {
        success: true,
        data: changes,
        count: changes.length,
        entity_type: entityType,
        field,
      };
    } catch (err: unknown) {
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(
        `Error fetching field changes for ${entityType}.${field}: ${error}`,
      );
      throw new HttpException(
        `Failed to fetch field changes: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * GET /audit/export
   * Export audit trail
   */
  @Get('export')
  @Roles('admin')
  async exportAuditTrail(
    @Query('entityType') entityType?: string,
    @Query('limit') limit: string = '10000',
  ) {
    try {
      const logs = await this.auditService.exportAuditTrail(
        entityType,
        Number.parseInt(limit, 10),
      );

      return {
        success: true,
        data: logs,
        count: logs.length,
        format: 'json',
        filters: {
          entityType: entityType || 'all',
        },
      };
    } catch (err: unknown) {
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error exporting audit trail: ${error}`);
      throw new HttpException(
        `Failed to export audit trail: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * GET /audit/stats
   * Get audit trail statistics
   */
  @Get('stats')
  @Roles('admin')
  async getAuditStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    try {
      const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Default: last 30 days
      const end = endDate ? new Date(endDate) : new Date();

      // Validate dates
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        throw new HttpException(
          'Invalid date format. Use ISO 8601 format (YYYY-MM-DD)',
          HttpStatus.BAD_REQUEST,
        );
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
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error fetching audit stats: ${error}`);
      throw new HttpException(
        `Failed to fetch audit statistics: ${error}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
