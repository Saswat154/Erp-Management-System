const nodemailer = require('nodemailer');

function createTransporter() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendEmail({ to, subject, html, attachments = [] }) {
  const transporter = createTransporter();
  if (!transporter) {
    console.log(`[Email Skipped - SMTP not configured] To: ${to} | Subject: ${subject}`);
    return { sent: false, reason: 'SMTP credentials not configured in .env' };
  }

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'Nexora ERP <noreply@nexoraerp.local>',
    to,
    subject,
    html,
    attachments,
  });

  return { sent: true, messageId: info.messageId };
}

module.exports = { sendEmail };
