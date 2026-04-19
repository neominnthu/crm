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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const config_1 = require("@nestjs/config");
const throttler_1 = require("@nestjs/throttler");
const tenant_entity_1 = require("./entities/tenant.entity");
const user_entity_1 = require("./entities/user.entity");
const metadata_entity_entity_1 = require("./entities/metadata-entity.entity");
const metadata_field_entity_1 = require("./entities/metadata-field.entity");
const metadata_relationship_entity_1 = require("./entities/metadata-relationship.entity");
const dynamic_entity_entity_1 = require("./entities/dynamic-entity.entity");
const workflow_entity_1 = require("./entities/workflow.entity");
const workflow_execution_entity_1 = require("./entities/workflow-execution.entity");
const role_entity_1 = require("./entities/role.entity");
const permission_entity_1 = require("./entities/permission.entity");
const role_permission_entity_1 = require("./entities/role-permission.entity");
const user_role_entity_1 = require("./entities/user-role.entity");
const audit_log_entity_1 = require("./entities/audit-log.entity");
const metadata_controller_1 = require("./controllers/metadata.controller");
const dynamic_entity_controller_1 = require("./controllers/dynamic-entity.controller");
const auth_module_1 = require("./auth/auth.module");
const tenant_middleware_1 = require("./auth/tenant.middleware");
const session_context_middleware_1 = require("./auth/session-context.middleware");
const orm_module_1 = require("./orm/orm.module");
const events_module_1 = require("./events/events.module");
const rbac_module_1 = require("./rbac/rbac.module");
const audit_module_1 = require("./audit/audit.module");
const workflow_module_1 = require("./workflows/workflow.module");
const shared_module_1 = require("./shared/shared.module");
const advanced_orm_service_1 = require("./orm/advanced-orm.service");
const row_level_security_service_1 = require("./security/row-level-security.service");
const ai_module_1 = require("./ai/ai.module");
const studio_module_1 = require("./studio/studio.module");
const health_controller_1 = require("./health.controller");
const startup_service_1 = require("./startup/startup.service");
const email_module_1 = require("./email/email.module");
const DB_TYPE = (process.env.TEST_DB_TYPE || (process.env.NODE_ENV === 'test' ? 'sqlite' : 'postgres'));
const isSqlite = DB_TYPE === 'sqlite';
const typeOrmDriverConfig = isSqlite
    ? {
        type: 'sqlite',
        database: process.env.DB_DATABASE || ':memory:',
        synchronize: true,
        dropSchema: true,
        logging: false,
    }
    : {
        type: 'postgres',
        url: process.env.DATABASE_URL || undefined,
        host: process.env.DB_HOST || 'localhost',
        port: Number.parseInt(process.env.DB_PORT, 10) || 5432,
        username: process.env.DB_USERNAME || 'postgres',
        password: process.env.DB_PASSWORD || 'password',
        database: process.env.DB_DATABASE || 'crm',
        synchronize: process.env.TYPEORM_SYNCHRONIZE !== 'false',
        logging: process.env.TYPEORM_LOGGING === 'true',
    };
let AppModule = class AppModule {
    constructor(rlsService, startupService) {
        this.rlsService = rlsService;
        this.startupService = startupService;
        this.logger = new common_1.Logger('AppModule');
    }
    configure(consumer) {
        consumer
            .apply(tenant_middleware_1.TenantMiddleware, session_context_middleware_1.SessionContextMiddleware)
            .forRoutes('*');
    }
    async onModuleInit() {
        try {
            await this.startupService.initializeDatabase();
            await this.rlsService.initializeRLS();
            this.logger.log('Application startup sequence completed');
        }
        catch (err) {
            this.logger.error(`Startup initialization failed: ${err.message}`);
        }
    }
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
            throttler_1.ThrottlerModule.forRoot({
                ttl: 60,
                limit: 10,
            }),
            typeorm_1.TypeOrmModule.forRoot({
                ...typeOrmDriverConfig,
                entities: [
                    tenant_entity_1.Tenant,
                    user_entity_1.User,
                    metadata_entity_entity_1.MetadataEntity,
                    metadata_field_entity_1.MetadataField,
                    metadata_relationship_entity_1.MetadataRelationship,
                    dynamic_entity_entity_1.DynamicEntity,
                    workflow_entity_1.Workflow,
                    workflow_execution_entity_1.WorkflowExecution,
                    role_entity_1.Role,
                    permission_entity_1.Permission,
                    role_permission_entity_1.RolePermission,
                    user_role_entity_1.UserRole,
                    audit_log_entity_1.AuditLog,
                ],
            }),
            typeorm_1.TypeOrmModule.forFeature([tenant_entity_1.Tenant, user_entity_1.User, metadata_entity_entity_1.MetadataEntity, metadata_field_entity_1.MetadataField, metadata_relationship_entity_1.MetadataRelationship, dynamic_entity_entity_1.DynamicEntity, workflow_entity_1.Workflow, workflow_execution_entity_1.WorkflowExecution, role_entity_1.Role, permission_entity_1.Permission, role_permission_entity_1.RolePermission, user_role_entity_1.UserRole, audit_log_entity_1.AuditLog]),
            shared_module_1.SharedModule,
            auth_module_1.AuthModule,
            orm_module_1.OrmModule,
            events_module_1.EventsModule,
            rbac_module_1.RBACModule,
            audit_module_1.AuditModule,
            workflow_module_1.WorkflowModule,
            ai_module_1.AiModule,
            studio_module_1.StudioModule,
            email_module_1.EmailModule,
        ],
        controllers: [metadata_controller_1.MetadataController, dynamic_entity_controller_1.DynamicEntityController, health_controller_1.HealthController],
        providers: [
            advanced_orm_service_1.AdvancedOrmService,
            row_level_security_service_1.RowLevelSecurityService,
            startup_service_1.StartupService,
        ],
    }),
    __metadata("design:paramtypes", [row_level_security_service_1.RowLevelSecurityService,
        startup_service_1.StartupService])
], AppModule);
//# sourceMappingURL=app.module.js.map