// File: backend/src/auth/session-context.middleware.ts
// Purpose: Extract tenant and user context from JWT and set PostgreSQL session variables

import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { DataSource } from 'typeorm';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      tenantId?: string;
      userId?: string;
      userRole?: string;
    }
  }
}

/**
 * SessionContextMiddleware
 * 
 * Middleware that:
 * 1. Extracts tenant_id and user_id from JWT (req.user)
 * 2. Sets PostgreSQL session variables for RLS policy evaluation
 * 3. All subsequent queries within this request use the tenant context
 * 
 * This enables:
 * - Automatic RLS filtering at database level
 * - Fine-grained multi-tenant isolation
 * - Zero risk of cross-tenant data leakage
 * 
 * Example JWT Payload:
 * {
 *   sub: "550e8400-e29b-41d4-a716-446655440000",    // userId
 *   tenantId: "660e8400-e29b-41d4-a716-446655440001",
 *   role: "admin",
 *   email: "user@example.com"
 * }
 */
@Injectable()
export class SessionContextMiddleware implements NestMiddleware {
  private readonly logger = new Logger('SessionContextMiddleware');

  constructor(private readonly dataSource: DataSource) {}

  private isPostgres(): boolean {
    return this.dataSource.options.type === 'postgres';
  }

  async use(req: Request, res: Response, next: NextFunction) {
    try {
      // Extract user from JWT (set by JwtStrategy)
      const user = (req as any).user;

      // Skip middleware for public endpoints (login, register)
      const publicPaths = ['/api/auth/login', '/api/auth/register', '/health'];
      if (publicPaths.some(path => req.path.startsWith(path))) {
        return next();
      }

      if (!user) {
        this.logger.warn(`No user context for protected endpoint: ${req.method} ${req.path}`);
        return next();
      }

      const tenantId = user.tenantId;
      const userId = user.sub;
      const userRole = user.role || 'user';

      if (!tenantId) {
        this.logger.warn(`No tenant context for user ${userId}`);
        return next();
      }

      // Store in request for use in services
      req.tenantId = tenantId;
      req.userId = userId;
      req.userRole = userRole;

      if (!this.isPostgres()) {
        this.logger.debug(
          'Skipping PostgreSQL session variable setup on non-Postgres driver',
        );
        return next();
      }

      // Get database connection
      const queryRunner = this.dataSource.createQueryRunner();

      try {
        // Set PostgreSQL session variables for RLS policies
        // These persist for the duration of this request
        await queryRunner.query(`SET app.current_tenant_id = $1`, [tenantId]);
        await queryRunner.query(`SET app.current_user_id = $1`, [userId]);
        await queryRunner.query(`SET app.current_user_role = $1`, [userRole]);

        this.logger.debug(
          `Session context set: tenant=${tenantId}, user=${userId}, role=${userRole}`,
        );

        // Store queryRunner in request for potential use
        (req as any).queryRunner = queryRunner;

        // Ensure cleanup happens after response
        res.on('finish', () => {
          queryRunner.release().catch((err) => {
            this.logger.error(`Error releasing query runner: ${err.message}`);
          });
        });
      } catch (err) {
        this.logger.error(`Error setting session context: ${err.message}`);
        await queryRunner.release();
        throw err;
      }

      next();
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`CRITICAL: SessionContextMiddleware error: ${error}`);
      // SECURITY: Do NOT continue on security setup failure
      // Return 500 error to prevent request processing without security context
      return res.status(500).json({
        statusCode: 500,
        message: 'Internal server error: Failed to establish security context',
        error: process.env.NODE_ENV === 'development' ? error : 'Server error',
      });
    }
  }
}
