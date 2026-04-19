export declare class HealthController {
    private readonly logger;
    getHealth(): {
        status: string;
        timestamp: string;
        service: string;
        version: string;
    };
    getReadiness(): {
        status: string;
        timestamp: string;
        checks: {
            database: string;
            cache: string;
            external_services: string;
        };
    };
}
