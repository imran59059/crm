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
// Transporter Cache to reuse pooled connections
const transporters = new Map();

const getTransporter = (config, decryptedPass) => {
    const cacheKey = `${config.id}_${config.updated_at}`;
    if (transporters.has(cacheKey)) {
        return transporters.get(cacheKey);
    }

    const transporter = nodemailer.createTransport({
        pool: true, // IMPORTANT: Enable pooling
        maxConnections: 5,
        maxMessages: 100,
        host: config.smtp_host,
        port: config.smtp_port,
        secure: config.encryption === 'ssl' || config.smtp_port == 465,
        auth: {
            user: config.smtp_user,
            pass: decryptedPass,
        },
        tls: {
            rejectUnauthorized: false
        }
    });

    transporters.set(cacheKey, transporter);
    return transporter;
};

const sendDynamicEmail = async ({ tenant_id, smtp_id, from, to, subject, html, text }) => {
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

    // 3. Get/Create Transporter
    const transporter = getTransporter(smtpConfig, decryptedPass);

    // 4. Send Email
    const fromName = from && from === smtpConfig.from_email ? (smtpConfig.from_name || 'CRM') : (smtpConfig.from_name || 'CRM');
    const sender = from ? `"${fromName}" <${from}>` : `"${smtpConfig.from_name || 'CRM'}" <${smtpConfig.from_email}>`;

    const info = await transporter.sendMail({
        from: sender,
        to,
        subject,
        text: text || html.replace(/<[^>]*>?/gm, ''),
        html,
    });

    return info;
};

module.exports = {
    sendDynamicEmail
};
