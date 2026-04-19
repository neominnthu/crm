"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const email_service_1 = require("../src/email/email.service");
const config_1 = require("@nestjs/config");
const nodemailer = require("nodemailer");
jest.mock('nodemailer');
describe('EmailService', () => {
    let service;
    let _configService;
    let mockTransporter;
    const mockConfigService = {
        get: jest.fn(),
    };
    beforeEach(async () => {
        mockTransporter = {
            verify: jest.fn((callback) => callback(null, true)),
            sendMail: jest.fn(),
        };
        nodemailer.createTransport.mockReturnValue(mockTransporter);
        const module = await testing_1.Test.createTestingModule({
            providers: [
                email_service_1.EmailService,
                {
                    provide: config_1.ConfigService,
                    useValue: mockConfigService,
                },
            ],
        }).compile();
        service = module.get(email_service_1.EmailService);
    });
    afterEach(() => {
        jest.clearAllMocks();
    });
    it('should be defined', () => {
        expect(service).toBeDefined();
    });
    describe('sendEmail', () => {
        it('should send a basic email successfully', async () => {
            mockConfigService.get.mockImplementation((key) => {
                const config = {
                    EMAIL_SMTP_HOST: 'smtp.gmail.com',
                    EMAIL_SMTP_PORT: '587',
                    EMAIL_SMTP_USER: 'test@example.com',
                    EMAIL_SMTP_PASS: 'password',
                    EMAIL_FROM: 'noreply@crm.local',
                };
                return config[key];
            });
            const emailData = {
                to: 'recipient@example.com',
                subject: 'Test Email',
                text: 'This is a test email',
                html: '<p>This is a test email</p>',
            };
            mockTransporter.sendMail.mockResolvedValue({ messageId: '12345' });
            const result = await service.sendEmail(emailData);
            expect(result).toBeDefined();
            expect(result.success).toBe(true);
            expect(result.messageId).toBe('12345');
        });
        it('should handle email sending failure', async () => {
            mockConfigService.get.mockImplementation((key) => {
                const config = {
                    EMAIL_SMTP_HOST: 'smtp.gmail.com',
                    EMAIL_SMTP_PORT: '587',
                    EMAIL_SMTP_USER: 'test@example.com',
                    EMAIL_SMTP_PASS: 'password',
                    EMAIL_FROM: 'noreply@crm.local',
                };
                return config[key];
            });
            const emailData = {
                to: 'recipient@example.com',
                subject: 'Test Email',
                text: 'This is a test email',
                html: '<p>This is a test email</p>',
            };
            mockTransporter.sendMail.mockRejectedValue(new Error('SMTP connection failed'));
            const result = await service.sendEmail(emailData);
            expect(result).toBeDefined();
            expect(result.success).toBe(false);
            expect(result.error).toContain('SMTP connection failed');
        });
        it('should validate email data', async () => {
            const invalidEmailData = {
                to: 'invalid-email',
                subject: '',
                text: 'Test',
            };
            const result = await service.sendEmail(invalidEmailData);
            expect(result.success).toBe(false);
            expect(result.error).toContain('Email subject is required');
        });
    });
    describe('sendTemplateEmail', () => {
        it('should send a templated email', async () => {
            mockConfigService.get.mockImplementation((key) => {
                const config = {
                    EMAIL_SMTP_HOST: 'smtp.gmail.com',
                    EMAIL_SMTP_PORT: '587',
                    EMAIL_SMTP_USER: 'test@example.com',
                    EMAIL_SMTP_PASS: 'password',
                    EMAIL_FROM: 'noreply@crm.local',
                };
                return config[key];
            });
            const templateData = {
                to: 'user@example.com',
                subject: 'Welcome to CRM',
                template: 'welcome',
                data: {
                    firstName: 'John',
                    companyName: 'ACME Corp',
                },
            };
            mockTransporter.sendMail.mockResolvedValue({ messageId: '67890' });
            const result = await service.sendTemplateEmail(templateData);
            expect(result).toBeDefined();
            expect(result.success).toBe(true);
            expect(result.messageId).toBe('67890');
        });
    });
    describe('sendBulkEmail', () => {
        it('should send emails to multiple recipients', async () => {
            mockConfigService.get.mockImplementation((key) => {
                const config = {
                    EMAIL_SMTP_HOST: 'smtp.gmail.com',
                    EMAIL_SMTP_PORT: '587',
                    EMAIL_SMTP_USER: 'test@example.com',
                    EMAIL_SMTP_PASS: 'password',
                    EMAIL_FROM: 'noreply@crm.local',
                };
                return config[key];
            });
            const bulkEmailData = {
                recipients: ['user1@example.com', 'user2@example.com'],
                subject: 'Bulk Email Test',
                text: 'This is a bulk email',
            };
            mockTransporter.sendMail.mockResolvedValue({ messageId: 'bulk-123' });
            const result = await service.sendBulkEmail(bulkEmailData);
            expect(result).toBeDefined();
            expect(result.success).toBe(true);
            expect(result.totalSent).toBe(2);
        });
    });
});
//# sourceMappingURL=email.service.spec.js.map