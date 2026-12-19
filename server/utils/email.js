import nodemailer from 'nodemailer';

export const isEmailConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

export const sendPasswordResetEmail = async ({ to, fullName, resetUrl }) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'SMTP credentials not configured' };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"FitZone" <${process.env.SMTP_USER}>`,
    to,
    subject: 'FitZone — Password Reset Request',
    html: `
      <div style="font-family: Arial, sans-serif; background:#0A0A0A; color:#FFFFFF; padding:32px; border-radius:12px;">
        <h2 style="color:#C6FF00; margin-top:0;">FITZONE PASSWORD RESET</h2>
        <p>Hi ${fullName || 'Member'},</p>
        <p>We received a request to reset your FitZone account password. Click the button below within 15 minutes:</p>
        <p style="margin:24px 0;">
          <a href="${resetUrl}" style="background:#C6FF00; color:#0A0A0A; padding:12px 24px; border-radius:8px; font-weight:bold; text-decoration:none;">
            Reset Password
          </a>
        </p>
        <p style="color:#ADABAA; font-size:12px;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { sent: true };
};
