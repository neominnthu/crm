import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { EmailService, EmailData, TemplateEmailData, BulkEmailData } from './email.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('email')
@UseGuards(JwtAuthGuard)
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Post('send')
  async sendEmail(@Body() emailData: EmailData) {
    return await this.emailService.sendEmail(emailData);
  }

  @Post('send-template')
  async sendTemplateEmail(@Body() templateData: TemplateEmailData) {
    return await this.emailService.sendTemplateEmail(templateData);
  }

  @Post('send-bulk')
  async sendBulkEmail(@Body() bulkData: BulkEmailData) {
    return await this.emailService.sendBulkEmail(bulkData);
  }
}