import { MiddlewareConsumer, OnModuleInit } from '@nestjs/common';
import { RowLevelSecurityService } from './security/row-level-security.service';
import { StartupService } from './startup/startup.service';
export declare class AppModule implements OnModuleInit {
    private readonly rlsService;
    private readonly startupService;
    private readonly logger;
    constructor(rlsService: RowLevelSecurityService, startupService: StartupService);
    configure(consumer: MiddlewareConsumer): void;
    onModuleInit(): Promise<void>;
}
