const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

const sendEmail = async ({ to, subject, html, text }) => {
    const mailOptions = {
        from: `"CampusArena" <${process.env.SMTP_USER}>`,
        to,
        subject,
        html,
        text: text || '',
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        return { success: true, messageId: info.messageId };
    } catch (err) {
        console.error('Email send failed:', err.message);
        return { success: false, error: err.message };
    }
};

const sendVerificationEmail = async (userEmail, verificationToken) => {
    const verifyUrl = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;

    return sendEmail({
        to: userEmail,
        subject: 'Verify Your CampusArena Account',
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #2563eb;">Welcome to CampusArena!</h2>
        <p>Thanks for signing up. Please verify your email address by clicking the button below:</p>
        <a href="${verifyUrl}" 
           style="display: inline-block; padding: 12px 32px; background-color: #2563eb; color: #fff; text-decoration: none; border-radius: 6px; margin: 16px 0;">
          Verify Email
        </a>
        <p style="color: #6b7280; font-size: 14px;">If you didn't create an account, you can safely ignore this email.</p>
      </div>
    `,
    });
};

const sendPasswordResetEmail = async (userEmail, resetToken) => {
    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;

    return sendEmail({
        to: userEmail,
        subject: 'Reset Your CampusArena Password',
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #2563eb;">Password Reset</h2>
        <p>You requested a password reset. Click the button below to set a new password:</p>
        <a href="${resetUrl}"
           style="display: inline-block; padding: 12px 32px; background-color: #2563eb; color: #fff; text-decoration: none; border-radius: 6px; margin: 16px 0;">
          Reset Password
        </a>
        <p style="color: #6b7280; font-size: 14px;">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
      </div>
    `,
    });
};

const sendRegistrationConfirmation = async (userEmail, eventTitle, registrationId) => {
    return sendEmail({
        to: userEmail,
        subject: `Registration Confirmed — ${eventTitle}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #16a34a;">Registration Confirmed! 🎉</h2>
        <p>You've successfully registered for <strong>${eventTitle}</strong>.</p>
        <p><strong>Registration ID:</strong> ${registrationId}</p>
        <p>Keep this ID safe — you'll need it for check-in and reference.</p>
        <a href="${process.env.CLIENT_URL}/dashboard"
           style="display: inline-block; padding: 12px 32px; background-color: #2563eb; color: #fff; text-decoration: none; border-radius: 6px; margin: 16px 0;">
          View Dashboard
        </a>
      </div>
    `,
    });
};

module.exports = {
    sendEmail,
    sendVerificationEmail,
    sendPasswordResetEmail,
    sendRegistrationConfirmation,
};
