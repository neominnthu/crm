import { EmailService, EmailData, TemplateEmailData, BulkEmailData } from './email.service';
export declare class EmailController {
    private readonly emailService;
    constructor(emailService: EmailService);
    sendEmail(emailData: EmailData): Promise<import("./email.service").EmailResult>;
    sendTemplateEmail(templateData: TemplateEmailData): Promise<import("./email.service").EmailResult>;
    sendBulkEmail(bulkData: BulkEmailData): Promise<import("./email.service").BulkEmailResult>;
}
