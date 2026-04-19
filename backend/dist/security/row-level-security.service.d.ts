import { DataSource } from 'typeorm';
export declare class RowLevelSecurityService {
    private readonly dataSource;
    private readonly logger;
    constructor(dataSource: DataSource);
    private isPostgres;
    initializeRLS(): Promise<void>;
    setSecurityContext(userId: string, tenantId: string, roles?: string[]): Promise<void>;
    private createTenantIsolationPolicy;
    private createRoleBasedPolicy;
    private createAuditLogPolicy;
    private createStatusFieldPolicy;
    getPolicyStatus(tableName: string): Promise<{
        table: string;
        rls_enabled: boolean;
        policy_count: number;
        policies: string[];
    }>;
    createCustomPolicy(tableName: string, policyName: string, policyDefinition: string): Promise<void>;
    testRLSContext(query: string, userId: string, tenantId: string, roles?: string[]): Promise<any[]>;
}
