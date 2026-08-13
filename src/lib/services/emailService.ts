import "server-only";

/**
 * Abstraction over whatever real transactional email provider eventually
 * backs account emails (Resend, SES, Postmark, etc). Every implementation
 * must satisfy this interface so callers never change when a real provider
 * is wired in — only the implementation swapped in `emailService` below
 * does.
 *
 * The current implementation just logs to the server console: no real
 * emails are sent. This is why password reset links are retrievable from
 * server logs rather than an inbox in this demo environment.
 */
export interface EmailService {
  sendPasswordResetEmail(params: { to: string; resetUrl: string }): Promise<void>;
}

class MockEmailService implements EmailService {
  async sendPasswordResetEmail({ to, resetUrl }: { to: string; resetUrl: string }) {
    console.log(
      [
        "",
        "📧 [DEMO EMAIL — no real email provider is configured]",
        `To: ${to}`,
        "Subject: Reset your Aurum password",
        `Reset link: ${resetUrl}`,
        "(This link is only logged here, not actually emailed.)",
        "",
      ].join("\n"),
    );
  }
}

export const emailService: EmailService = new MockEmailService();
