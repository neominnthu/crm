import { Tenant } from './tenant.entity';
import { UserRole } from './user-role.entity';
export declare class User {
    id: string;
    tenant_id: string;
    tenant: Tenant;
    email: string;
    password_hash: string;
    first_name: string;
    last_name: string;
    role: string;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
    userRoles: UserRole[];
}
