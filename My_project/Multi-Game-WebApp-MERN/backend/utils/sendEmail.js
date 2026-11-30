const nodemailer = require('nodemailer');

let cachedTestTransporterPromise = null;

/** Escapes HTML special characters to prevent markup injection in email templates. */
const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

/**
 * Creates and returns a nodemailer transporter based on environment config
 */
const getTransporter = async () => {
  // If real SMTP credentials are provided in .env
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const isGmail = (process.env.SMTP_HOST && process.env.SMTP_HOST.includes('gmail')) ||
      (process.env.SMTP_USER && process.env.SMTP_USER.includes('@gmail.com'));

    if (isGmail) {
      return nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_USER.trim(),
          pass: process.env.SMTP_PASS.replace(/\s+/g, '') // auto-strips spaces if copied from Google
        }
      });
    }

    return nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 465,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER.trim(),
        pass: process.env.SMTP_PASS.replace(/\s+/g, '')
      }
    });
  }

  // Fallback to cached test ethereal account for development
  if (!cachedTestTransporterPromise) {
    cachedTestTransporterPromise = nodemailer.createTestAccount()
      .then((testAccount) => nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: { user: testAccount.user, pass: testAccount.pass }
      }))
      .catch((err) => {
        console.warn('Ethereal test account unavailable, using fallback mock transport:', err.message);
        cachedTestTransporterPromise = null;
        return null;
      });
  }
  return cachedTestTransporterPromise;
};

/**
 * Sends a contact message notification to the platform inbox
 */
const sendContactEmail = async ({ name, email, subject, message }) => {
  const recipientInbox = process.env.CONTACT_INBOX_EMAIL || 'dhvanitcshah172006@gmail.com';
  const transporter = await getTransporter();
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message);

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>New Contact Message</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; margin: 0; padding: 20px; background-color: #f8fafc; }
        .card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); border: 1px solid #e2e8f0; }
        .card-header { background: linear-gradient(135deg, #b01ba5 0%, #771680 100%); padding: 24px; color: #ffffff; }
        .card-header h2 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: -0.5px; }
        .card-header p { margin: 6px 0 0; opacity: 0.85; font-size: 13px; }
        .card-body { padding: 24px; }
        .info-row { margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid #f1f5f9; }
        .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 700; color: #64748b; margin-bottom: 4px; }
        .value { font-size: 15px; color: #0f172a; font-weight: 500; }
        .message-box { background: #f8fafc; border-left: 4px solid #b01ba5; padding: 16px; border-radius: 6px; font-size: 14px; color: #334155; line-height: 1.6; white-space: pre-wrap; margin-top: 6px; }
        .footer { padding: 16px 24px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="card-header">
          <h2>📩 New Message from ENDGAME Contact Form</h2>
          <p>You received a new inquiry from a platform visitor.</p>
        </div>
        <div class="card-body">
          <div class="info-row">
            <div class="label">Sender Name</div>
            <div class="value">${safeName}</div>
          </div>
          <div class="info-row">
            <div class="label">Sender Email</div>
            <div class="value"><a href="mailto:${safeEmail}" style="color: #b01ba5; text-decoration: none;">${safeEmail}</a></div>
          </div>
          <div class="info-row">
            <div class="label">Subject</div>
            <div class="value">${safeSubject}</div>
          </div>
          <div class="info-row" style="border-bottom: none; margin-bottom: 0; padding-bottom: 0;">
            <div class="label">Message</div>
            <div class="message-box">${safeMessage}</div>
          </div>
        </div>
        <div class="footer">
          This message was sent from the ENDGAME Gaming Platform Contact page. You can reply directly to this email to contact <strong>${safeName}</strong>.
        </div>
      </div>
    </body>
    </html>
  `;

  if (!transporter) {
    console.log(`[CONTACT EMAIL STORED] (No SMTP active) To: ${recipientInbox}, From: ${name} <${email}>, Subject: ${subject}`);
    return { success: true, simulated: true };
  }

  const mailOptions = {
    from: `"ENDGAME Platform" <${process.env.SMTP_USER || 'no-reply@endgame.com'}>`,
    replyTo: `"${name}" <${email}>`,
    to: recipientInbox,
    subject: `New Contact Message: ${subject}`,
    html: htmlContent,
    text: `New message from: ${name} (${email})\nSubject: ${subject}\n\nMessage:\n${message}`
  };

  const info = await transporter.sendMail(mailOptions);
  console.log('Contact email dispatched:', info.messageId);

  // If ethereal was used, log the preview url
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    console.log('Preview test email at:', previewUrl);
  }

  return { success: true, messageId: info.messageId, previewUrl };
};

/**
 * Sends a direct reply email from Admin to a user's contact message
 */
const sendReplyEmail = async ({ to, toName, subject, replyMessage, originalMessage }) => {
  const transporter = await getTransporter();
  const safeToName = escapeHtml(toName || 'there');
  const safeSubject = escapeHtml(subject);
  const safeReply = escapeHtml(replyMessage);
  const safeOriginal = escapeHtml(originalMessage);

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${safeSubject}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; margin: 0; padding: 20px; background-color: #f8fafc; }
        .card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); border: 1px solid #e2e8f0; }
        .card-header { background: linear-gradient(135deg, #b01ba5 0%, #771680 100%); padding: 24px; color: #ffffff; }
        .card-header h2 { margin: 0; font-size: 20px; font-weight: 700; }
        .card-header p { margin: 6px 0 0; opacity: 0.85; font-size: 13px; }
        .card-body { padding: 24px; }
        .reply-text { font-size: 15px; color: #0f172a; line-height: 1.7; white-space: pre-wrap; margin-bottom: 24px; }
        .quote-header { font-size: 12px; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 700; color: #64748b; margin-bottom: 6px; }
        .quote-box { background: #f1f5f9; border-left: 4px solid #94a3b8; padding: 14px 16px; border-radius: 6px; font-size: 13px; color: #475569; font-style: italic; white-space: pre-wrap; }
        .footer { padding: 16px 24px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="card-header">
          <h2>🎮 ENDGAME Platform Support</h2>
          <p>Response to your recent inquiry</p>
        </div>
        <div class="card-body">
          <p style="font-weight: 600; color: #0f172a; margin-top: 0;">Hello ${safeToName},</p>
          <div class="reply-text">${safeReply}</div>
          
          <div class="quote-header">Your Original Message:</div>
          <div class="quote-box">${safeOriginal}</div>
        </div>
        <div class="footer">
          Sent by ENDGAME Support Team • <a href="http://localhost:5173" style="color: #b01ba5; text-decoration: none;">Visit ENDGAME</a>
        </div>
      </div>
    </body>
    </html>
  `;

  if (!transporter) {
    console.log(`[REPLY SIMULATED] To: ${to}, Subject: ${subject}`);
    return { success: true, simulated: true };
  }

  const mailOptions = {
    from: `"ENDGAME Support" <${process.env.SMTP_USER || 'no-reply@endgame.com'}>`,
    to: to,
    subject: subject || 'Response from ENDGAME Support',
    html: htmlContent,
    text: `Hello ${toName},\n\n${replyMessage}\n\n--- Your Original Message ---\n${originalMessage}`
  };

  const info = await transporter.sendMail(mailOptions);
  console.log('Reply email successfully dispatched to:', to, 'ID:', info.messageId);

  return { success: true, messageId: info.messageId };
};

/**
 * Sends an automatic confirmation/receipt email to the person who submitted the inquiry
 */
const sendContactConfirmationEmail = async ({ name, email, subject, message }) => {
  const transporter = await getTransporter();
  const safeName = escapeHtml(name);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message);

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Thank You for Contacting ENDGAME</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; margin: 0; padding: 20px; background-color: #0f0728; }
        .card { max-width: 600px; margin: 0 auto; background: #1a0b36; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5); border: 1px solid rgba(217, 70, 239, 0.3); color: #e2e8f0; }
        .card-header { background: linear-gradient(135deg, #b01ba5 0%, #771680 100%); padding: 30px 24px; text-align: center; }
        .card-header h1 { margin: 0; font-size: 24px; font-weight: 800; color: #ffffff; letter-spacing: 1px; font-family: 'Orbitron', sans-serif, sans-serif; }
        .card-header p { margin: 8px 0 0; color: #fdf4ff; font-size: 14px; opacity: 0.9; }
        .card-body { padding: 28px 24px; }
        .greeting { font-size: 16px; font-weight: 600; color: #f8fafc; margin-top: 0; }
        .intro-text { font-size: 14px; color: #cbd5e1; line-height: 1.7; margin-bottom: 20px; }
        .summary-box { background: rgba(255, 255, 255, 0.04); border-left: 4px solid #d946ef; border-radius: 8px; padding: 16px; margin: 20px 0; }
        .summary-title { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #d946ef; font-weight: 700; margin-bottom: 6px; }
        .summary-subject { font-size: 14px; font-weight: 700; color: #ffffff; margin-bottom: 8px; }
        .summary-message { font-size: 13px; color: #94a3b8; font-style: italic; white-space: pre-wrap; line-height: 1.5; }
        .btn-container { text-align: center; margin: 28px 0 16px; }
        .action-btn { display: inline-block; background: linear-gradient(90deg, #d946ef, #8b5cf6); color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 30px; font-weight: 700; font-size: 14px; box-shadow: 0 4px 15px rgba(217, 70, 239, 0.4); }
        .footer { padding: 20px 24px; background: rgba(0, 0, 0, 0.2); border-top: 1px solid rgba(255, 255, 255, 0.05); font-size: 12px; color: #64748b; text-align: center; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="card-header">
          <h1>🎮 ENDGAME GAMING</h1>
          <p>Inquiry Receipt Confirmation</p>
        </div>
        <div class="card-body">
          <p class="greeting">Hello ${safeName},</p>
          <p class="intro-text">
            Thank you for reaching out to <strong>ENDGAME</strong>. We have successfully received your message, and our administrative & support team is reviewing it. We usually respond within 24-48 hours.
          </p>

          <div class="summary-box">
            <div class="summary-title">Summary of Your Inquiry</div>
            <div class="summary-subject">Subject: ${safeSubject}</div>
            <div class="summary-message">"${safeMessage}"</div>
          </div>

          <p class="intro-text" style="margin-bottom: 10px;">
            In the meantime, feel free to explore our games, participate in tournaments, or browse our developer portal!
          </p>

          <div class="btn-container">
            <a href="http://localhost:5173/games" class="action-btn">Explore Games Now</a>
          </div>
        </div>
        <div class="footer">
          © ${new Date().getFullYear()} ENDGAME Gaming Inc. All rights reserved.<br>
          Sent automatically from our contact portal.
        </div>
      </div>
    </body>
    </html>
  `;

  if (!transporter) {
    console.log(`[ACKNOWLEDGMENT SIMULATED] To: ${email}, Subject: Acknowledgment - ${subject}`);
    return { success: true, simulated: true };
  }

  const mailOptions = {
    from: `"ENDGAME Platform" <${process.env.SMTP_USER || 'no-reply@endgame.com'}>`,
    to: email,
    subject: `We've received your message: "${subject}" - ENDGAME`,
    html: htmlContent,
    text: `Hello ${name},\n\nThank you for reaching out to ENDGAME. We have received your message regarding "${subject}". Our team will get back to you shortly.\n\nBest regards,\nENDGAME Support`
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Acknowledgment email dispatched to user:', email, 'ID:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.warn('Could not dispatch acknowledgment email to inquirer:', err.message);
    return { success: false, error: err.message };
  }
};

// Password reset email
const sendPasswordResetEmail = async (email, token, urls = {}) => {
  const transporter = await getTransporter();
  const safeEmail = escapeHtml(email);
  const resetLink = urls.primaryUrl || `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${token}`;
  const localLink = urls.localUrl || null;
  const safeResetLink = escapeHtml(resetLink);
  const safeLocalLink = localLink ? escapeHtml(localLink) : null;

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>Password Reset Request</title>
    </head>
    <body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#f8fafc;color:#1e293b;padding:20px;margin:0;">
      <div style="max-width:600px;margin:auto;background:#ffffff;border-radius:12px;box-shadow:0 4px 20px rgba(0,0,0,0.08);overflow:hidden;border:1px solid #e2e8f0;">
        <div style="background:#b01ba5;color:#ffffff;padding:24px;text-align:center;">
          <h2 style="margin:0;">Password Reset</h2>
        </div>
        <div style="padding:24px;">
          <p>Hello,</p>
          <p>You requested a password reset for your ENDGAME account. Click the button below to set a new password. This link will expire in <strong>1 hour</strong>.</p>
          <p style="text-align:center;margin:28px 0;">
            <a href="${safeResetLink}" style="display:inline-block;background:#b01ba5;color:#ffffff;padding:13px 28px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px;">Reset Password</a>
          </p>
          <p style="font-size:13px;color:#475569;word-break:break-all;">
            Or copy &amp; open this link:<br/>
            <a href="${safeResetLink}" style="color:#b01ba5;">${safeResetLink}</a>
          </p>
          ${safeLocalLink ? `
          <p style="font-size:12px;color:#64748b;background:#f8fafc;padding:10px 12px;border-radius:6px;word-break:break-all;">
            <strong>Opening directly on the host PC?</strong> Use:
            <a href="${safeLocalLink}" style="color:#b01ba5;">${safeLocalLink}</a>
          </p>` : ''}
          <p style="font-size:13px;color:#64748b;margin-top:20px;">If you did not request this, you can safely ignore this email.</p>
        </div>
        <div style="padding:16px;text-align:center;color:#94a3b8;font-size:12px;background:#f8fafc;border-top:1px solid #e2e8f0;">
          © ${new Date().getFullYear()} ENDGAME Gaming Inc.
        </div>
      </div>
    </body>
    </html>`;

  if (!transporter) {
    console.log(`[PASSWORD RESET EMAIL SIMULATED] To: ${safeEmail}, Link: ${resetLink}`);
    return { success: true, simulated: true };
  }

  const mailOptions = {
    from: `"ENDGAME Platform" <${process.env.SMTP_USER || 'no-reply@endgame.com'}>`,
    to: email,
    subject: 'ENDGAME Password Reset Request',
    html: htmlContent,
    text: `Password reset request.\n\nOpen: ${resetLink}${localLink ? `\nHost PC link: ${localLink}` : ''}`
  };
  const info = await transporter.sendMail(mailOptions);
  console.log('Password reset email sent:', info.messageId);
  return { success: true, messageId: info.messageId };
};

/** Sends developer status alert email when a game is approved, rejected, or removed by an admin. */
const sendDeveloperStatusEmail = async ({ to, developerName, gameTitle, type, reason }) => {
  if (!to || !isValidEmailFallback(to)) return { success: false, skipped: true };
  const transporter = await getTransporter();
  const safeDev = escapeHtml(developerName || 'Developer');
  const safeTitle = escapeHtml(gameTitle || 'Your Game');
  const safeReason = reason ? escapeHtml(reason) : '';

  const meta = {
    approved: {
      subject: `Game Approved: "${gameTitle}" is now live on ENDGAME`,
      heading: '🎉 Game Submission Approved!',
      color: '#10b981',
      body: `Great news! Your game <strong>"${safeTitle}"</strong> has been approved and is now playable on ENDGAME.`
    },
    rejected: {
      subject: `Submission Update: "${gameTitle}" was not approved`,
      heading: '⚠️ Game Submission Rejected',
      color: '#f59e0b',
      body: `Your submission <strong>"${safeTitle}"</strong> was reviewed by our admin team and was not approved at this time.`
    },
    removed: {
      subject: `Notice: "${gameTitle}" was removed from ENDGAME`,
      heading: '🗑️ Game Removed by Admin',
      color: '#ef4444',
      body: `Your published game <strong>"${safeTitle}"</strong> has been removed from the ENDGAME platform by an administrator.`
    }
  }[type] || {
    subject: `Update regarding "${gameTitle}"`,
    heading: 'Game Status Update',
    color: '#b01ba5',
    body: `There is an update regarding <strong>"${safeTitle}"</strong>.`
  };

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8" /></head>
    <body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f8fafc;color:#1e293b;padding:20px;margin:0;">
      <div style="max-width:600px;margin:auto;background:#ffffff;border-radius:12px;box-shadow:0 4px 20px rgba(0,0,0,0.08);overflow:hidden;border:1px solid #e2e8f0;">
        <div style="background:${meta.color};color:#ffffff;padding:24px;">
          <h2 style="margin:0;">${meta.heading}</h2>
        </div>
        <div style="padding:24px;">
          <p style="margin-top:0;">Hello ${safeDev},</p>
          <p style="line-height:1.6;">${meta.body}</p>
          ${safeReason ? `<div style="background:#f8fafc;border-left:4px solid ${meta.color};padding:14px 16px;border-radius:6px;margin:16px 0;font-size:14px;"><strong>Admin Note:</strong><br/>${safeReason}</div>` : ''}
          <p style="font-size:13px;color:#64748b;">Check your Developer Dashboard on ENDGAME for all notifications and updates.</p>
        </div>
      </div>
    </body>
    </html>`;

  if (!transporter) {
    console.log(`[DEV STATUS EMAIL SIMULATED] To: ${to}, Type: ${type}, Game: ${gameTitle}`);
    return { success: true, simulated: true };
  }

  const info = await transporter.sendMail({
    from: `"ENDGAME Admin" <${process.env.SMTP_USER || 'no-reply@endgame.com'}>`,
    to,
    subject: meta.subject,
    html: htmlContent,
    text: `Hello ${developerName || 'Developer'},\n\n${meta.heading}\nGame: ${gameTitle}${reason ? `\nNote: ${reason}` : ''}`
  });
  return { success: true, messageId: info.messageId };
};

function isValidEmailFallback(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

module.exports = {
  sendContactEmail,
  sendReplyEmail,
  sendContactConfirmationEmail,
  sendPasswordResetEmail,
  sendDeveloperStatusEmail
};
