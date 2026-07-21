function int(value: string | undefined, fallback: number): number {
  const n = parseInt(value ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const env = {
  get appUrl() {
    return process.env.APP_URL ?? 'http://localhost:3000';
  },
  get authSecret() {
    return process.env.AUTH_SECRET ?? 'insecure-dev-secret';
  },
  get trialDays() {
    return int(process.env.TRIAL_DAYS, 14);
  },
  get graceDays() {
    return int(process.env.GRACE_DAYS, 7);
  },
  get emailDriver() {
    return process.env.EMAIL_DRIVER === 'smtp' ? 'smtp' : 'console';
  },
  get emailFrom() {
    return process.env.EMAIL_FROM ?? 'Amlaki <no-reply@localhost>';
  },
  get smtp() {
    return {
      host: process.env.SMTP_HOST ?? '',
      port: int(process.env.SMTP_PORT, 587),
      user: process.env.SMTP_USER ?? '',
      pass: process.env.SMTP_PASS ?? ''
    };
  },
  get uploadsDir() {
    return process.env.UPLOADS_DIR ?? './uploads';
  },
  /** Shared secret for the Google Forms maintenance webhook. */
  get maintenanceWebhookSecret() {
    return process.env.GOOGLE_FORMS_MAINTENANCE_WEBHOOK_SECRET ?? '';
  },
  /** Default country code applied to bare local phone numbers (Oman). */
  get defaultCountryCode() {
    return process.env.DEFAULT_COUNTRY_CODE ?? '+968';
  }
};
