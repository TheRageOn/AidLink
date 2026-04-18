const crypto = require('crypto');
const axios = require('axios');

// Google Apps Script Web App URL
const GOOGLE_SCRIPT_URL = process.env.GOOGLE_SCRIPT_URL || '';

/**
 * Send email using Google Apps Script
 * @param {Object} mailOptions - Email options (to, subject, html)
 * @returns {Promise<boolean>}
 */
const sendMailViaGoogleScript = async (mailOptions) => {
  if (!GOOGLE_SCRIPT_URL) {
    console.warn('Warning: GOOGLE_SCRIPT_URL is not defined in environment variables. Emails will not be sent.');
    return false;
  }
  
  try {
    await axios.post(GOOGLE_SCRIPT_URL, {
      recipient: mailOptions.to,
      subject: mailOptions.subject,
      body: mailOptions.html
    });
    
    return true;
  } catch (error) {
    console.error('Error sending email via Google Script:', error.message);
    return false;
  }
};

/**
 * Generate a 6-digit verification code
 * @returns {string} - 6-digit verification code
 */
const generateVerificationCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Send verification email with code
 * @param {string} email - Recipient email address
 * @param {string} code - 6-digit verification code
 * @param {string} name - User's name (for personalization)
 * @returns {Promise<boolean>} - Success status
 */
const sendVerificationEmail = async (email, code, name = 'User') => {
  try {
    const mailOptions = {
      to: email,
      subject: 'AidLink - Email Verification Code',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>AidLink - Email Verification</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
            .code-box { background: white; border: 2px solid #667eea; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }
            .code { font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 5px; font-family: monospace; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 14px; }
            .warning { background: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 15px; border-radius: 5px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🤝 AidLink</h1>
              <h2>Email Verification</h2>
            </div>
            <div class="content">
              <h3>Hello ${name}!</h3>
              <p>Thank you for registering with AidLink. To complete your account setup, please use the verification code below:</p>
              
              <div class="code-box">
                <div class="code">${code}</div>
              </div>
              
              <p>Enter this code in the verification form to complete your registration.</p>
              
              <div class="warning">
                <strong>⚠️ Security Notice:</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                  <li>This code will expire in 10 minutes</li>
                  <li>Never share this code with anyone</li>
                  <li>AidLink will never ask for this code via phone or other means</li>
                </ul>
              </div>
              
              <p>If you didn't request this verification, please ignore this email.</p>
              
              <p>Best regards,<br>The AidLink Team</p>
            </div>
            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
              <p>&copy; 2024 AidLink. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const success = await sendMailViaGoogleScript(mailOptions);
    if (success) {
      console.log('Verification email sent successfully');
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error sending verification email:', error);
    return false;
  }
};

/**
 * Send approval email to NGO
 * @param {string} email - Recipient email address
 * @param {string} name - NGO's organization name
 * @returns {Promise<boolean>} - Success status
 */
const sendNGOApprovalEmail = async (email, name = 'NGO') => {
  try {
    const mailOptions = {
      to: email,
      subject: 'Welcome to AidLink - Your NGO Account is Verified!',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>AidLink - NGO Account Verified</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #1a202c; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 40px 20px; text-align: center; border-radius: 20px 20px 0 0; }
            .content { background: #ffffff; padding: 40px; border: 1px solid #e2e8f0; border-radius: 0 0 20px 20px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
            .button { background-color: #10b981; color: white !important; padding: 16px 32px; text-decoration: none; border-radius: 12px; font-weight: bold; display: inline-block; margin: 30px 0; transition: background-color 0.3s; box-shadow: 0 4px 15px rgba(16, 185, 129, 0.3); }
            .footer { text-align: center; margin-top: 30px; color: #718096; font-size: 14px; }
            .feature-list { list-style: none; padding: 0; margin: 25px 0; }
            .feature-item { display: flex; align-items: center; margin-bottom: 15px; color: #4a5568; }
            .check { color: #10b981; font-weight: bold; margin-right: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; font-size: 32px;">🌱 Verified!</h1>
              <p style="opacity: 0.9; margin-top: 10px; font-weight: 500;">Welcome to the AidLink Partner Network</p>
            </div>
            <div class="content">
              <h2 style="color: #065f46; margin-top: 0;">Hello ${name},</h2>
              <p>Great news! Your NGO account has been carefully reviewed and <strong>officially verified</strong> by our administration team.</p>
              
              <p>You now have full access to the AidLink platform, where you can:</p>
              
              <div class="feature-list">
                <div class="feature-item"><span class="check">✓</span> Design and launch fundraising campaigns</div>
                <div class="feature-item"><span class="check">✓</span> Share impact stories with the donor community</div>
                <div class="feature-item"><span class="check">✓</span> Manage donations and donor engagements</div>
                <div class="feature-item"><span class="check">✓</span> Scale your organization's social impact</div>
              </div>
              
              <p style="text-align: center;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/login" class="button">Log in to Dashboard</a>
              </p>
              
              <p>We are excited to have you onboard and look forward to the amazing work we will do together for communities across Nepal.</p>
              
              <p>Best regards,<br><strong>The AidLink Team</strong></p>
            </div>
            <div class="footer">
              <p>You received this email because your NGO application was approved.</p>
              <p>&copy; 2024 AidLink. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const success = await sendMailViaGoogleScript(mailOptions);
    if (success) {
      console.log('NGO Approval email sent successfully');
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error sending NGO approval email:', error);
    return false;
  }
};

/**
 * Verify if the provided code matches the stored code
 * @param {string} providedCode - Code provided by user
 * @param {string} storedCode - Code stored in database/session
 * @param {Date} codeTimestamp - When the code was generated
 * @param {number} expiryMinutes - Code expiry time in minutes (default: 10)
 * @returns {boolean} - True if code is valid and not expired
 */
const verifyEmailCode = (providedCode, storedCode, codeTimestamp, expiryMinutes = 10) => {
  try {
    // Check if codes match
    if (providedCode !== storedCode) {
      return false;
    }
    
    // Check if code has expired
    const now = new Date();
    const codeAge = (now - new Date(codeTimestamp)) / (1000 * 60); // Age in minutes
    
    if (codeAge > expiryMinutes) {
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error verifying email code:', error);
    return false;
  }
};

/**
 * Generate a temporary token for storing verification data
 * @returns {string} - Random token
 */
const generateTempToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Send rejection email to NGO
 * @param {string} email - Recipient email address
 * @param {string} name - NGO's organization name
 * @param {string} reason - Optional reason for rejection
 * @returns {Promise<boolean>} - Success status
 */
const sendNGORejectionEmail = async (email, name = 'NGO', reason = '') => {
  try {
    const mailOptions = {
      to: email,
      subject: 'Update Regarding Your AidLink NGO Registration',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>AidLink - NGO Application Status</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #2d3748; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #f7fafc; padding: 40px 20px; text-align: center; border-radius: 20px 20px 0 0; border: 1px solid #e2e8f0; border-bottom: none; }
            .content { background: #ffffff; padding: 40px; border: 1px solid #e2e8f0; border-radius: 0 0 20px 20px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
            .reason-box { background: #fff5f5; border-left: 4px solid #f56565; padding: 20px; margin: 25px 0; border-radius: 0 8px 8px 0; }
            .footer { text-align: center; margin-top: 30px; color: #718096; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; color: #4a5568; font-size: 28px;">Application Status Update</h1>
            </div>
            <div class="content">
              <h2 style="color: #2d3748; margin-top: 0;">Hello ${name},</h2>
              <p>Thank you for your interest in joining the AidLink community. We have carefully reviewed your NGO registration application.</p>
              
              <p>At this time, we regret to inform you that your application has been **declined**.</p>
              
              ${reason ? `
              <div class="reason-box">
                <p style="margin: 0; font-weight: bold; color: #c53030;">Reason for rejection:</p>
                <p style="margin: 10px 0 0 0; color: #742a2a;">${reason}</p>
              </div>
              ` : `
              <p>After a thorough review, our team has determined that your application does not meet our current platform requirements or documentation standards.</p>
              `}
              
              <p>If you believe this was in error or if you wish to re-submit with updated documentation, you are welcome to create a new application via our sign-up page.</p>
              
              <p>Thank you for the work you do for our community.</p>
              
              <p>Best regards,<br><strong>The AidLink Team</strong></p>
            </div>
            <div class="footer">
              <p>This is an automated notification regarding your registration application.</p>
              <p>&copy; 2024 AidLink. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const success = await sendMailViaGoogleScript(mailOptions);
    if (success) {
      console.log('NGO Rejection email sent successfully');
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error sending NGO rejection email:', error);
    return false;
  }
};

module.exports = {
  generateVerificationCode,
  sendVerificationEmail,
  sendNGOApprovalEmail,
  sendNGORejectionEmail,
  verifyEmailCode,
  generateTempToken
};