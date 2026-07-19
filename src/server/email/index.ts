// EmailService abstraction. "console" driver logs to stdout (dev); "smtp"
// sends through any SMTP provider (Resend, SES, Mailgun... all expose SMTP).
// Select with EMAIL_DRIVER env var.

import nodemailer from 'nodemailer';
import { env } from '../env';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailService {
  send(message: EmailMessage): Promise<void>;
}

class ConsoleEmailService implements EmailService {
  async send(message: EmailMessage): Promise<void> {
    console.log(
      [
        '',
        '========== EMAIL (console driver) ==========',
        `From:    ${env.emailFrom}`,
        `To:      ${message.to}`,
        `Subject: ${message.subject}`,
        '--------------------------------------------',
        message.text,
        '============================================',
        ''
      ].join('\n')
    );
  }
}

class SmtpEmailService implements EmailService {
  private transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined
  });

  async send(message: EmailMessage): Promise<void> {
    await this.transporter.sendMail({
      from: env.emailFrom,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html
    });
  }
}

let service: EmailService | null = null;

export function getEmailService(): EmailService {
  if (!service) {
    service = env.emailDriver === 'smtp' ? new SmtpEmailService() : new ConsoleEmailService();
  }
  return service;
}
