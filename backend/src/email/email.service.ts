import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface EmailData {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

export interface TemplateEmailData {
  to: string | string[];
  subject: string;
  template: string;
  data: Record<string, any>;
}

export interface BulkEmailData {
  recipients: string[];
  subject: string;
  text?: string;
  html?: string;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface BulkEmailResult {
  success: boolean;
  totalSent: number;
  totalFailed: number;
  results: EmailResult[];
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly configService: ConfigService) {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const smtpConfig = {
      host: this.configService.get<string>('EMAIL_SMTP_HOST'),
      port: this.configService.get<number>('EMAIL_SMTP_PORT', 587),
      secure: this.configService.get<number>('EMAIL_SMTP_PORT') === 465,
      auth: {
        user: this.configService.get<string>('EMAIL_SMTP_USER'),
        pass: this.configService.get<string>('EMAIL_SMTP_PASS'),
      },
    };

    this.transporter = nodemailer.createTransport(smtpConfig);

    // Verify connection
    this.transporter.verify((error, _success) => {
      if (error) {
        this.logger.error('SMTP connection failed:', error);
      } else {
        this.logger.log('SMTP server is ready to take messages');
      }
    });
  }

  async sendEmail(emailData: EmailData): Promise<EmailResult> {
    try {
      this.validateEmailData(emailData);

      const mailOptions: nodemailer.SendMailOptions = {
        from: this.configService.get<string>('EMAIL_FROM', 'noreply@crm.local'),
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
    } catch (error) {
      this.logger.error('Failed to send email:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async sendTemplateEmail(templateData: TemplateEmailData): Promise<EmailResult> {
    try {
      const html = this.renderTemplate(templateData.template, templateData.data);
      const text = this.stripHtml(html);

      const emailData: EmailData = {
        to: templateData.to,
        subject: templateData.subject,
        html,
        text,
      };

      return await this.sendEmail(emailData);
    } catch (error) {
      this.logger.error('Failed to send template email:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async sendBulkEmail(bulkData: BulkEmailData): Promise<BulkEmailResult> {
    const results: EmailResult[] = [];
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
        } else {
          failureCount++;
        }

        // Add small delay to avoid overwhelming SMTP server
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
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

  private validateEmailData(emailData: EmailData): void {
    if (!emailData.to || (!emailData.text && !emailData.html)) {
      throw new Error('Email must have recipient and content');
    }

    if (!emailData.subject || emailData.subject.trim().length === 0) {
      throw new Error('Email subject is required');
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const recipients = Array.isArray(emailData.to) ? emailData.to : [emailData.to];

    for (const recipient of recipients) {
      if (!emailRegex.test(recipient)) {
        throw new Error(`Invalid email address: ${recipient}`);
      }
    }
  }

  private renderTemplate(templateName: string, data: Record<string, any>): string {
    // Template rendering with variable substitution and basic conditionals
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

    // Process conditionals first: {{#if variable}}content{{/if}}
    template = this.processConditionals(template, data);

    // Then process variable substitutions: {{variable}}
    for (const [key, value] of Object.entries(data)) {
      if (value !== null && value !== undefined) {
        template = template.replaceAll(`{{${key}}}`, String(value));
      }
    }

    // Clean up any remaining unparsed variables to empty string
    template = template.replaceAll(/\{\{[^}]+\}\}/g, '');

    return template;
  }

  private processConditionals(template: string, data: Record<string, any>): string {
    // Process {{#if variable}}...{{/if}} conditionals
    const conditionalRegex = /\{\{#if\s+([\w.]+)\}\}([^]*?)\{\{\/if\}\}/g;
    return template.replaceAll(conditionalRegex, (match, variable, content) => {
      // Support nested properties like {{#if user.active}}
      const value = variable.split('.').reduce((obj, prop) => obj?.[prop], data);
      return value ? content : '';
    });
  }

  private stripHtml(html: string): string {
    // Simple HTML to text conversion
    return html
      .replaceAll(/<[^>]*>/g, '')
      .replaceAll(/\s+/g, ' ')
      .trim();
  }
}