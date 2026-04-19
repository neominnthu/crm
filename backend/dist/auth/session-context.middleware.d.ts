import { NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { DataSource } from 'typeorm';
declare global {
    namespace Express {
        interface Request {
            tenantId?: string;
            userId?: string;
            userRole?: string;
        }
    }
}
export declare class SessionContextMiddleware implements NestMiddleware {
    private readonly dataSource;
    private readonly logger;
    constructor(dataSource: DataSource);
    private isPostgres;
    use(req: Request, res: Response, next: NextFunction): Promise<void | Response<any, Record<string, any>>>;
}
