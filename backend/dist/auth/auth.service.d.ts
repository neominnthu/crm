import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
export interface AuthPayload {
    sub: string;
    tenantId: string;
    role: string;
    email: string;
}
export declare class AuthService {
    private readonly userRepo;
    private readonly jwtService;
    constructor(userRepo: Repository<User>, jwtService: JwtService);
    validateUser(email: string, password: string): Promise<User | null>;
    login(user: User): Promise<{
        access_token: string;
    }>;
    register(data: {
        email: string;
        password: string;
        firstName?: string;
        lastName?: string;
        tenantId: string;
    }): Promise<User>;
}
