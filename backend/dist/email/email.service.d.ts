import { ConfigService } from '@nestjs/config';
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
export declare class EmailService {
    private readonly configService;
    private readonly logger;
    private transporter;
    constructor(configService: ConfigService);
    private initializeTransporter;
    sendEmail(emailData: EmailData): Promise<EmailResult>;
    sendTemplateEmail(templateData: TemplateEmailData): Promise<EmailResult>;
    sendBulkEmail(bulkData: BulkEmailData): Promise<BulkEmailResult>;
    private validateEmailData;
    private renderTemplate;
    private processConditionals;
    private stripHtml;
}
