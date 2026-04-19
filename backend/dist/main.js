"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
const global_exception_filter_1 = require("./global-exception.filter");
const common_1 = require("@nestjs/common");
const express = require("express");
async function bootstrap() {
    if (process.env.NODE_ENV !== 'test' && !process.env.JEST_WORKER_ID) {
        const app = await core_1.NestFactory.create(app_module_1.AppModule);
        const corsOrigins = (process.env.CORS_ORIGINS || 'http://localhost').split(',');
        app.enableCors({
            origin: corsOrigins.map((origin) => origin.trim()),
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
        });
        app.use(express.json({ limit: '10kb' }));
        app.use(express.urlencoded({ limit: '10kb', extended: true }));
        app.useGlobalFilters(new global_exception_filter_1.GlobalExceptionFilter());
        app.useGlobalPipes(new common_1.ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
        app.setGlobalPrefix('api');
        await app.listen(3000);
        common_1.Logger.log('Application is running on: http://localhost:3000');
    }
}
bootstrap();
//# sourceMappingURL=main.js.map