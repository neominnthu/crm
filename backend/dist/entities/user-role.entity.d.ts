import { User } from './user.entity';
import { Role } from './role.entity';
export declare class UserRole {
    id: string;
    user: User;
    role: Role;
    date_from: Date;
    date_to?: Date;
    created_at: Date;
}
