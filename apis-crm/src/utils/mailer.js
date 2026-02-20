const nodemailer = require('nodemailer');
const pool = require('../config/database');
const { decrypt } = require('./encryption');

/**
 * Send an email using a specific SMTP configuration from the database
 * @param {Object} options 
 * @param {number} options.tenant_id 
 * @param {number} [options.smtp_id] - Optional, if not provided, uses default SMTP for tenant
 * @param {string} options.to 
 * @param {string} options.subject 
 * @param {string} options.html 
 * @param {string} [options.text] 
 */
const sendDynamicEmail = async ({ tenant_id, smtp_id, to, subject, html, text }) => {
    let smtpConfig;

    // 1. Get SMTP Configuration
    if (smtp_id) {
        const res = await pool.query(
            'SELECT * FROM smtp_configs WHERE id = $1 AND tenant_id = $2',
            [smtp_id, tenant_id]
        );
        smtpConfig = res.rows[0];
    } else {
        const res = await pool.query(
            'SELECT * FROM smtp_configs WHERE tenant_id = $1 AND is_default = true',
            [tenant_id]
        );
        smtpConfig = res.rows[0] || (await pool.query('SELECT * FROM smtp_configs WHERE tenant_id = $1 LIMIT 1', [tenant_id])).rows[0];
    }

    if (!smtpConfig) {
        throw new Error(`No SMTP configuration found for tenant ${tenant_id}`);
    }

    // 2. Decrypt Password
    const decryptedPass = decrypt(smtpConfig.smtp_pass);

    // 3. Create Transporter
    const transporter = nodemailer.createTransport({
        host: smtpConfig.smtp_host,
        port: smtpConfig.smtp_port,
        secure: smtpConfig.encryption === 'ssl' || smtpConfig.smtp_port == 465,
        auth: {
            user: smtpConfig.smtp_user,
            pass: decryptedPass,
        },
        tls: {
            rejectUnauthorized: false
        }
    });

    // 4. Send Email
    const info = await transporter.sendMail({
        from: `"${smtpConfig.from_name || 'CRM'}" <${smtpConfig.from_email}>`,
        to,
        subject,
        text: text || html.replace(/<[^>]*>?/gm, ''), // Basic HTML to text conversion if text not provided
        html,
    });

    console.log(`📧 Email sent to ${to}: ${info.messageId}`);
    return info;
};

module.exports = {
    sendDynamicEmail
};
