import { Module, MiddlewareConsumer, OnModuleInit, Logger } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { Tenant } from './entities/tenant.entity';
import { User } from './entities/user.entity';
import { MetadataEntity } from './entities/metadata-entity.entity';
import { MetadataField } from './entities/metadata-field.entity';
import { MetadataRelationship } from './entities/metadata-relationship.entity';
import { DynamicEntity } from './entities/dynamic-entity.entity';
import { Workflow } from './entities/workflow.entity';
import { WorkflowExecution } from './entities/workflow-execution.entity';
import { Role } from './entities/role.entity';
import { Permission } from './entities/permission.entity';
import { RolePermission } from './entities/role-permission.entity';
import { UserRole } from './entities/user-role.entity';
import { AuditLog } from './entities/audit-log.entity';
import { MetadataController } from './controllers/metadata.controller';
import { DynamicEntityController } from './controllers/dynamic-entity.controller';
import { AuthModule } from './auth/auth.module';
import { TenantMiddleware } from './auth/tenant.middleware';
import { SessionContextMiddleware } from './auth/session-context.middleware';
import { OrmModule } from './orm/orm.module';
import { EventsModule } from './events/events.module';
import { RBACModule } from './rbac/rbac.module';
import { AuditModule } from './audit/audit.module';
import { WorkflowModule } from './workflows/workflow.module';
import { SharedModule } from './shared/shared.module';
import { AdvancedOrmService } from './orm/advanced-orm.service';
import { RowLevelSecurityService } from './security/row-level-security.service';
import { AiModule } from './ai/ai.module';
import { StudioModule } from './studio/studio.module';
import { HealthController } from './health.controller';
import { StartupService } from './startup/startup.service';
import { EmailModule } from './email/email.module';

const DB_TYPE = (process.env.TEST_DB_TYPE || (process.env.NODE_ENV === 'test' ? 'sqlite' : 'postgres')) as 'sqlite' | 'postgres';
const isSqlite = DB_TYPE === 'sqlite';
const typeOrmDriverConfig = isSqlite
  ? {
      type: 'sqlite' as const,
      database: process.env.DB_DATABASE || ':memory:',
      synchronize: true,
      dropSchema: true,
      logging: false,
    }
  : {
      type: 'postgres' as const,
      url: process.env.DATABASE_URL || undefined,
      host: process.env.DB_HOST || 'localhost',
      port: Number.parseInt(process.env.DB_PORT, 10) || 5432,
      username: process.env.DB_USERNAME || 'postgres',
      password: process.env.DB_PASSWORD || 'password',
      database: process.env.DB_DATABASE || 'crm',
      synchronize: process.env.TYPEORM_SYNCHRONIZE !== 'false',
      logging: process.env.TYPEORM_LOGGING === 'true',
    };

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    ThrottlerModule.forRoot({
      ttl: 60,
      limit: 10,
    }),
    TypeOrmModule.forRoot({
      ...typeOrmDriverConfig,
      entities: [
        Tenant,
        User,
        MetadataEntity,
        MetadataField,
        MetadataRelationship,
        DynamicEntity,
        Workflow,
        WorkflowExecution,
        Role,
        Permission,
        RolePermission,
        UserRole,
        AuditLog,
      ],
    }),
    TypeOrmModule.forFeature([Tenant, User, MetadataEntity, MetadataField, MetadataRelationship, DynamicEntity, Workflow, WorkflowExecution, Role, Permission, RolePermission, UserRole, AuditLog]),
    SharedModule,
    AuthModule,
    OrmModule,
    EventsModule,
    RBACModule,
    AuditModule,
    WorkflowModule,
    AiModule,
    StudioModule,
    EmailModule,
  ],
  controllers: [MetadataController, DynamicEntityController, HealthController],
  providers: [
    AdvancedOrmService,
    RowLevelSecurityService,
    StartupService,
  ],
})
export class AppModule implements OnModuleInit {
  private readonly logger = new Logger('AppModule');

  constructor(
    private readonly rlsService: RowLevelSecurityService,
    private readonly startupService: StartupService,
  ) {}

  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(TenantMiddleware, SessionContextMiddleware)
      .forRoutes('*');
  }

  /**
   * Initialize startup sequence and RLS policies on application startup
   */
  async onModuleInit() {
    try {
      await this.startupService.initializeDatabase();
      await this.rlsService.initializeRLS();
      this.logger.log('Application startup sequence completed');
    } catch (err) {
      this.logger.error(`Startup initialization failed: ${err.message}`);
    }
  }
}