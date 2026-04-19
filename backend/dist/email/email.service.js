"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var EmailService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const nodemailer = require("nodemailer");
let EmailService = EmailService_1 = class EmailService {
    constructor(configService) {
        this.configService = configService;
        this.logger = new common_1.Logger(EmailService_1.name);
        this.initializeTransporter();
    }
    initializeTransporter() {
        const smtpConfig = {
            host: this.configService.get('EMAIL_SMTP_HOST'),
            port: this.configService.get('EMAIL_SMTP_PORT', 587),
            secure: this.configService.get('EMAIL_SMTP_PORT') === 465,
            auth: {
                user: this.configService.get('EMAIL_SMTP_USER'),
                pass: this.configService.get('EMAIL_SMTP_PASS'),
            },
        };
        this.transporter = nodemailer.createTransport(smtpConfig);
        this.transporter.verify((error, _success) => {
            if (error) {
                this.logger.error('SMTP connection failed:', error);
            }
            else {
                this.logger.log('SMTP server is ready to take messages');
            }
        });
    }
    async sendEmail(emailData) {
        try {
            this.validateEmailData(emailData);
            const mailOptions = {
                from: this.configService.get('EMAIL_FROM', 'noreply@crm.local'),
                to: emailData.to,
                subject: emailData.subject,
                text: emailData.text,
                html: emailData.html,
                cc: emailData.cc,
                bcc: emailData.bcc,
                attachments: emailData.attachments,
            };
            const info = await this.transporter.sendMail(mailOptions);
            this.logger.log(`Email sent successfully: ${info.messageId}`);
            return {
                success: true,
                messageId: info.messageId,
            };
        }
        catch (error) {
            this.logger.error('Failed to send email:', error);
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async sendTemplateEmail(templateData) {
        try {
            const html = this.renderTemplate(templateData.template, templateData.data);
            const text = this.stripHtml(html);
            const emailData = {
                to: templateData.to,
                subject: templateData.subject,
                html,
                text,
            };
            return await this.sendEmail(emailData);
        }
        catch (error) {
            this.logger.error('Failed to send template email:', error);
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async sendBulkEmail(bulkData) {
        const results = [];
        let successCount = 0;
        let failureCount = 0;
        for (const recipient of bulkData.recipients) {
            try {
                const result = await this.sendEmail({
                    to: recipient,
                    subject: bulkData.subject,
                    text: bulkData.text,
                    html: bulkData.html,
                });
                results.push(result);
                if (result.success) {
                    successCount++;
                }
                else {
                    failureCount++;
                }
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            catch (error) {
                this.logger.error(`Failed to send email to ${recipient}:`, error);
                results.push({
                    success: false,
                    error: error.message,
                });
                failureCount++;
            }
        }
        return {
            success: failureCount === 0,
            totalSent: successCount,
            totalFailed: failureCount,
            results,
        };
    }
    validateEmailData(emailData) {
        if (!emailData.to || (!emailData.text && !emailData.html)) {
            throw new Error('Email must have recipient and content');
        }
        if (!emailData.subject || emailData.subject.trim().length === 0) {
            throw new Error('Email subject is required');
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const recipients = Array.isArray(emailData.to) ? emailData.to : [emailData.to];
        for (const recipient of recipients) {
            if (!emailRegex.test(recipient)) {
                throw new Error(`Invalid email address: ${recipient}`);
            }
        }
    }
    renderTemplate(templateName, data) {
        const templates = {
            welcome: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1>Welcome to CRM, {{firstName}}!</h1>
          <p>Thank you for joining {{companyName}}. We're excited to have you on board.</p>
          <p>You can now start managing your customer relationships more effectively.</p>
          <div style="margin: 30px 0;">
            <a href="#" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Get Started</a>
          </div>
          <p>Best regards,<br>The CRM Team</p>
        </div>
      `,
            password_reset: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1>Password Reset Request</h1>
          <p>Hello {{firstName}},</p>
          <p>You requested a password reset for your CRM account.</p>
          <p>Click the link below to reset your password:</p>
          <div style="margin: 30px 0;">
            <a href="{{resetLink}}" style="background-color: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a>
          </div>
          <p>This link will expire in 1 hour.</p>
          <p>If you didn't request this reset, please ignore this email.</p>
          <p>Best regards,<br>The CRM Team</p>
        </div>
      `,
        };
        let template = templates[templateName];
        if (!template) {
            throw new Error(`Email template '${templateName}' not found`);
        }
        template = this.processConditionals(template, data);
        for (const [key, value] of Object.entries(data)) {
            if (value !== null && value !== undefined) {
                template = template.replaceAll(`{{${key}}}`, String(value));
            }
        }
        template = template.replaceAll(/\{\{[^}]+\}\}/g, '');
        return template;
    }
    processConditionals(template, data) {
        const conditionalRegex = /\{\{#if\s+([\w.]+)\}\}([^]*?)\{\{\/if\}\}/g;
        return template.replaceAll(conditionalRegex, (match, variable, content) => {
            const value = variable.split('.').reduce((obj, prop) => obj?.[prop], data);
            return value ? content : '';
        });
    }
    stripHtml(html) {
        return html
            .replaceAll(/<[^>]*>/g, '')
            .replaceAll(/\s+/g, ' ')
            .trim();
    }
};
exports.EmailService = EmailService;
exports.EmailService = EmailService = EmailService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], EmailService);
//# sourceMappingURL=email.service.js.map