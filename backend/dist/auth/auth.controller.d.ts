import { AuthService } from './auth.service';
import { LoginDto } from '../dtos/login.dto';
import { RegisterDto } from '../dtos/register.dto';
export declare class AuthController {
    private authService;
    constructor(authService: AuthService);
    login(req: any, _body: LoginDto): Promise<{
        access_token: string;
    }>;
    register(body: RegisterDto): Promise<{
        message: string;
        user: {
            id: string;
            email: string;
        };
    }>;
}
