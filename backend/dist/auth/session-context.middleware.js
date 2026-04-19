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
exports.SessionContextMiddleware = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
let SessionContextMiddleware = class SessionContextMiddleware {
    constructor(dataSource) {
        this.dataSource = dataSource;
        this.logger = new common_1.Logger('SessionContextMiddleware');
    }
    isPostgres() {
        return this.dataSource.options.type === 'postgres';
    }
    async use(req, res, next) {
        try {
            const user = req.user;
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
            req.tenantId = tenantId;
            req.userId = userId;
            req.userRole = userRole;
            if (!this.isPostgres()) {
                this.logger.debug('Skipping PostgreSQL session variable setup on non-Postgres driver');
                return next();
            }
            const queryRunner = this.dataSource.createQueryRunner();
            try {
                await queryRunner.query(`SET app.current_tenant_id = $1`, [tenantId]);
                await queryRunner.query(`SET app.current_user_id = $1`, [userId]);
                await queryRunner.query(`SET app.current_user_role = $1`, [userRole]);
                this.logger.debug(`Session context set: tenant=${tenantId}, user=${userId}, role=${userRole}`);
                req.queryRunner = queryRunner;
                res.on('finish', () => {
                    queryRunner.release().catch((err) => {
                        this.logger.error(`Error releasing query runner: ${err.message}`);
                    });
                });
            }
            catch (err) {
                this.logger.error(`Error setting session context: ${err.message}`);
                await queryRunner.release();
                throw err;
            }
            next();
        }
        catch (err) {
            const error = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(`CRITICAL: SessionContextMiddleware error: ${error}`);
            return res.status(500).json({
                statusCode: 500,
                message: 'Internal server error: Failed to establish security context',
                error: process.env.NODE_ENV === 'development' ? error : 'Server error',
            });
        }
    }
};
exports.SessionContextMiddleware = SessionContextMiddleware;
exports.SessionContextMiddleware = SessionContextMiddleware = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], SessionContextMiddleware);
//# sourceMappingURL=session-context.middleware.js.map