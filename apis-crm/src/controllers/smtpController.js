const pool = require('../config/database');
const nodemailer = require('nodemailer');
const { encrypt, decrypt } = require('../utils/encryption');
const auditLogger = require('../utils/auditLogger');

/**
 * Get all SMTP configurations for the tenant
 */
const getSmtpConfigs = async (req, res, next) => {
    try {
        const { tenant_id } = req.user;

        const result = await pool.query(
            `SELECT 
                sc.id, sc.provider_name, sc.smtp_host, sc.smtp_port, sc.smtp_user, 
                sc.from_email, sc.from_name, sc.encryption, sc.is_active, sc.is_default, 
                sc.provider_limit, sc.sender_emails, sc.created_at,
                COALESCE(SUM(es.daily_send_limit), 0) as allocated_limit
            FROM smtp_configs sc
            LEFT JOIN email_sequences es ON sc.id = es.smtp_config_id
            WHERE sc.tenant_id = $1
            GROUP BY sc.id
            ORDER BY sc.created_at DESC`,
            [tenant_id]
        );

        res.json({
            success: true,
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Create a new SMTP configuration
 */
const createSmtpConfig = async (req, res, next) => {
    try {
        const { tenant_id, id: user_id } = req.user;
        const {
            provider_name,
            smtp_host,
            smtp_port,
            smtp_user,
            smtp_pass,
            from_email,
            from_name,
            encryption,
            is_active,
            is_default,
            provider_limit,
            sender_emails
        } = req.body;

        // Verify connection before saving
        const transporter = nodemailer.createTransport({
            host: smtp_host,
            port: smtp_port,
            secure: encryption === 'ssl' || smtp_port == 465,
            auth: {
                user: smtp_user,
                pass: smtp_pass,
            },
            tls: {
                rejectUnauthorized: false
            }
        });

        try {
            await transporter.verify();
        } catch (verifyError) {
            return res.status(400).json({
                success: false,
                message: 'Failed to verify SMTP credentials: ' + verifyError.message
            });
        }

        // If is_default is true, reset other defaults for this tenant
        if (is_default) {
            await pool.query(
                'UPDATE smtp_configs SET is_default = false WHERE tenant_id = $1',
                [tenant_id]
            );
        }

        const encryptedPass = encrypt(smtp_pass);

        const result = await pool.query(
            `INSERT INTO smtp_configs (
        tenant_id, provider_name, smtp_host, smtp_port, smtp_user, smtp_pass, 
        from_email, from_name, encryption, is_active, is_default, provider_limit, sender_emails
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING id, provider_name, smtp_host, smtp_port, provider_limit, sender_emails`,
            [
                tenant_id, provider_name, smtp_host, smtp_port, smtp_user, encryptedPass,
                from_email, from_name, encryption || 'tls', is_active !== false, is_default || false,
                provider_limit || 200, sender_emails || []
            ]
        );

        const newConfig = result.rows[0];

        await auditLogger({
            tenant_id,
            user_id,
            action: 'CREATE',
            entity_table: 'smtp_configs',
            entity_id: newConfig.id,
            new_values: { ...req.body, smtp_pass: '****' }
        });

        res.status(201).json({
            success: true,
            message: 'SMTP configuration created successfully',
            data: newConfig
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update an existing SMTP configuration
 */
const updateSmtpConfig = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id, id: user_id } = req.user;
        const {
            provider_name,
            smtp_host,
            smtp_port,
            smtp_user,
            smtp_pass,
            from_email,
            from_name,
            encryption,
            is_active,
            is_default,
            provider_limit,
            sender_emails
        } = req.body;

        // Check if it exists
        const checkRes = await pool.query(
            'SELECT * FROM smtp_configs WHERE id = $1 AND tenant_id = $2',
            [id, tenant_id]
        );

        if (checkRes.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'SMTP configuration not found' });
        }

        const oldValues = checkRes.rows[0];

        // If is_default is changing to true, reset other defaults
        if (is_default && !oldValues.is_default) {
            await pool.query(
                'UPDATE smtp_configs SET is_default = false WHERE tenant_id = $1',
                [tenant_id]
            );
        }

        let query = `
      UPDATE smtp_configs SET 
        provider_name = $1,
        smtp_host = $2,
        smtp_port = $3,
        smtp_user = $4,
        from_email = $5,
        from_name = $6,
        encryption = $7,
        is_active = $8,
        is_default = $9,
        provider_limit = $10,
        sender_emails = $11,
        updated_at = CURRENT_TIMESTAMP
    `;
        const params = [
            provider_name || oldValues.provider_name,
            smtp_host || oldValues.smtp_host,
            smtp_port || oldValues.smtp_port,
            smtp_user || oldValues.smtp_user,
            from_email || oldValues.from_email,
            from_name || oldValues.from_name,
            encryption || oldValues.encryption,
            is_active !== undefined ? is_active : oldValues.is_active,
            is_default !== undefined ? is_default : oldValues.is_default,
            provider_limit || oldValues.provider_limit,
            sender_emails || oldValues.sender_emails || []
        ];

        if (smtp_pass) {
            // Verify new connection if password is being changed
            const transporter = nodemailer.createTransport({
                host: smtp_host || oldValues.smtp_host,
                port: smtp_port || oldValues.smtp_port,
                secure: (encryption || oldValues.encryption) === 'ssl' || (smtp_port || oldValues.smtp_port) == 465,
                auth: {
                    user: smtp_user || oldValues.smtp_user,
                    pass: smtp_pass,
                },
                tls: {
                    rejectUnauthorized: false
                }
            });

            try {
                await transporter.verify();
            } catch (verifyError) {
                return res.status(400).json({
                    success: false,
                    message: 'Failed to verify updated SMTP credentials: ' + verifyError.message
                });
            }

            query += `, smtp_pass = $${params.length + 1}`;
            params.push(encrypt(smtp_pass));
        }

        query += ` WHERE id = $${params.length + 1} AND tenant_id = $${params.length + 2} RETURNING *`;
        params.push(id, tenant_id);

        const result = await pool.query(query, params);

        await auditLogger({
            tenant_id,
            user_id,
            action: 'UPDATE',
            entity_table: 'smtp_configs',
            entity_id: id,
            old_values: { ...oldValues, smtp_pass: '****' },
            new_values: { ...result.rows[0], smtp_pass: '****' }
        });

        res.json({
            success: true,
            message: 'SMTP configuration updated successfully',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete an SMTP configuration
 */
const deleteSmtpConfig = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id, id: user_id } = req.user;

        const checkRes = await pool.query(
            'SELECT * FROM smtp_configs WHERE id = $1 AND tenant_id = $2',
            [id, tenant_id]
        );

        if (checkRes.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'SMTP configuration not found' });
        }

        await pool.query('DELETE FROM smtp_configs WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);

        await auditLogger({
            tenant_id,
            user_id,
            action: 'DELETE',
            entity_table: 'smtp_configs',
            entity_id: id,
            old_values: { ...checkRes.rows[0], smtp_pass: '****' }
        });

        res.json({
            success: true,
            message: 'SMTP configuration deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Test SMTP connection
 */
const testConnection = async (req, res, next) => {
    try {
        const { smtp_host, smtp_port, smtp_user, smtp_pass, encryption } = req.body;

        if (!smtp_host || !smtp_port || !smtp_user || !smtp_pass) {
            return res.status(400).json({ success: false, message: 'Missing required SMTP parameters' });
        }

        const transporter = nodemailer.createTransport({
            host: smtp_host,
            port: smtp_port,
            secure: encryption === 'ssl' || smtp_port == 465,
            auth: {
                user: smtp_user,
                pass: smtp_pass, // Use raw password for testing
            },
            tls: {
                rejectUnauthorized: false // Often needed for custom SMTP
            }
        });

        try {
            await transporter.verify();
            res.json({
                success: true,
                message: 'SMTP connection successful'
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: 'SMTP connection failed: ' + err.message
            });
        }
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getSmtpConfigs,
    createSmtpConfig,
    updateSmtpConfig,
    deleteSmtpConfig,
    testConnection
};
