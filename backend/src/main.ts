import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './global-exception.filter';
import { Logger, ValidationPipe } from '@nestjs/common';
import * as express from 'express';

async function bootstrap() {
  if (process.env.NODE_ENV !== 'test' && !process.env.JEST_WORKER_ID) {
    const app = await NestFactory.create(AppModule);
    
    // SECURITY: Configure CORS with strict origin validation
    const corsOrigins = (process.env.CORS_ORIGINS || 'http://localhost').split(',');
    app.enableCors({
      origin: corsOrigins.map((origin) => origin.trim()),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    });
    
    // SECURITY: Add request body size limits to prevent DoS
    app.use(express.json({ limit: '10kb' }));
    app.use(express.urlencoded({ limit: '10kb', extended: true }));
    
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    app.setGlobalPrefix('api');
    await app.listen(3000);
    Logger.log('Application is running on: http://localhost:3000');
  }
}
bootstrap();