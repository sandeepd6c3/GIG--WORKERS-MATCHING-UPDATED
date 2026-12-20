import nodemailer from 'nodemailer';



/**
 * Production-grade email delivery service for OTPs.
 * Supports Brevo and Resend REST APIs and Nodemailer (SMTP).
 * Reads all credentials strictly from environment variables.
 */
export const sendOTPEmail = async ({ to, otp, purpose = 'authentication' }) => {
  const emailProvider = (process.env.EMAIL_PROVIDER || 'nodemailer').toLowerCase();
  const fromAddress = process.env.EMAIL_FROM || 'GigMatch AI <no-reply@gigmatch.com>';
  const subject = purpose === 'signup' 
    ? 'Verify your email - GigMatch Registration' 
    : 'Your GigMatch Login Code';

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0f172a; margin-bottom: 8px;">GigMatch Verification</h2>
      <p style="color: #475569; font-size: 15px;">Use the following verification code to complete your ${purpose}:</p>
      <div style="background-color: #f1f5f9; padding: 16px; text-align: center; border-radius: 6px; margin: 20px 0;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #10b981;">${otp}</span>
      </div>
      <p style="color: #64748b; font-size: 13px;">This code will expire in <strong>5 minutes</strong>. If you did not request this, please disregard this email.</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="color: #94a3b8; font-size: 12px;">GigMatch AI Platform &bull; Security & Verification</p>
    </div>
  `;

  // Brevo HTTPS API works on hosts that block outbound SMTP.
  if (emailProvider === 'brevo') {
    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.BREVO_SENDER_EMAIL;
    if (!apiKey || !senderEmail) {
      throw new Error('EMAIL_SERVICE_NOT_CONFIGURED: Brevo credentials are missing');
    }
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: 'GigMatch AI', email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent,
        textContent: 'Your GigMatch verification code is '+otp+'. It expires in 5 minutes. Do not share this code.'
      })
    });
    // Never expose provider response details, OTP contents, or credentials.
    if (!response.ok) throw new Error('Brevo email delivery failed: '+response.status);
    const payload = await response.json();
    if (typeof payload.messageId !== 'string' || !payload.messageId) throw new Error('Brevo did not confirm message acceptance');
    return { success: true, provider: 'brevo' };
  }

  // 2. Resend Provider
  if (emailProvider === 'resend' || process.env.RESEND_API_KEY) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error('EMAIL_SERVICE_NOT_CONFIGURED: Missing RESEND_API_KEY in environment variables');
    }

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [to],
        subject,
        html: htmlContent
      })
    });

    if (!resendRes.ok) {
      throw new Error(`Resend email delivery failed: ${resendRes.status}`);
    }

    return { success: true, provider: 'resend' };
  }

  // 3. SMTP / Nodemailer Provider
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    await transporter.sendMail({
      from: fromAddress,
      to,
      subject,
      html: htmlContent
    });

    return { success: true, provider: 'smtp' };
  }

  // If no email credentials configured, report configuration error safely
  throw new Error('EMAIL_SERVICE_NOT_CONFIGURED: No email credentials found (RESEND_API_KEY or SMTP_HOST/SMTP_USER). Please configure environment variables.');
};
