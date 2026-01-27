const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');
const { getLeadQuality, evaluateLeadRules, logScoringHistory } = require('./scoringController');

/**
 * Get all leads for the tenant
 */
const getLeads = async (req, res, next) => {
    try {
        const { tenant_id } = req.user;
        const { status, source, search, lead_quality } = req.query;

        let query = `
      SELECT l.*, u.first_name || ' ' || u.last_name as owner_name
      FROM leads l
      LEFT JOIN users u ON l.owner_id = u.id
      WHERE l.tenant_id = $1
    `;

        const params = [tenant_id];
        let paramIndex = 2;

        if (status && status !== 'all') {
            query += ` AND l.status = $${paramIndex}`;
            params.push(status);
            paramIndex++;
        }

        if (source && source !== 'all') {
            query += ` AND l.source = $${paramIndex}`;
            params.push(source);
            paramIndex++;
        }

        if (lead_quality && lead_quality !== 'all') {
            query += ` AND l.lead_quality = $${paramIndex}`;
            params.push(lead_quality);
            paramIndex++;
        }

        if (search) {
            query += ` AND (
        l.first_name ILIKE $${paramIndex} OR 
        l.last_name ILIKE $${paramIndex} OR 
        l.email ILIKE $${paramIndex} OR
        l.company_name ILIKE $${paramIndex}
      )`;
            params.push(`%${search}%`);
            paramIndex++;
        }

        query += ` ORDER BY l.created_at DESC`;

        const result = await pool.query(query, params);

        res.json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get a single lead by ID
 */
const getLeadById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id } = req.user;

        const result = await pool.query(
            `SELECT l.*, u.first_name || ' ' || u.last_name as owner_name
       FROM leads l
       LEFT JOIN users u ON l.owner_id = u.id
       WHERE l.id = $1 AND l.tenant_id = $2`,
            [id, tenant_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Lead not found' });
        }

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

/**
 * Create a new lead (Internal)
 */
const createLead = async (req, res, next) => {
    const client = await pool.connect();
    try {
        const { tenant_id, id: user_id } = req.user;
        const {
            first_name, last_name, email, phone, company_name, source,
            job_title, industry, company_size, annual_revenue, country, website,
            campaign_id
        } = req.body;

        await client.query('BEGIN');

        const result = await client.query(
            `INSERT INTO leads (
        tenant_id, first_name, last_name, email, phone, company_name, source,
        owner_id, status, job_title, industry, company_size, annual_revenue, country, website, campaign_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'new', $9, $10, $11, $12, $13, $14, $15)
      RETURNING *`,
            [
                tenant_id, first_name, last_name, email, phone, company_name, source,
                user_id, job_title, industry, company_size, annual_revenue, country, website, campaign_id
            ]
        );

        const lead = result.rows[0];

        // Auto-scoring
        const { score, matchedRules } = await evaluateLeadRules(client, tenant_id, lead.id);
        const quality = getLeadQuality(score);

        await client.query(
            `UPDATE leads SET current_score = $1, lead_quality = $2, last_scored_at = CURRENT_TIMESTAMP, scoring_type = 'automated'
       WHERE id = $3`,
            [score, quality, lead.id]
        );

        // Log history
        await logScoringHistory(client, tenant_id, lead.id, null, 'AUTOMATED', score, { rules: matchedRules });

        await client.query('COMMIT');

        await auditLogger({
            tenant_id,
            user_id,
            action: 'CREATE',
            entity_table: 'leads',
            entity_id: lead.id,
            new_values: { email, first_name, last_name }
        });

        res.status(201).json({
            success: true,
            data: { ...lead, current_score: score, lead_quality: quality }
        });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

/**
 * Create lead from Public API
 */
const createPublicLead = async (req, res, next) => {
    const client = await pool.connect();
    try {
        const { tenant_id: tenant_param } = req.params; // Can be tenant_id or public_api_key
        const {
            first_name, last_name, email, phone, company_name, source,
            job_title, industry, company_size, annual_revenue, country, website, campaign_id
        } = req.body;

        // Resolve tenant_id if public_api_key is used
        let tenant_id = tenant_param;
        const tenantCheck = await client.query(
            'SELECT id FROM tenants WHERE id::text = $1 OR public_api_key::text = $1',
            [tenant_param]
        );

        if (tenantCheck.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Invalid API Key or Tenant ID' });
        }
        tenant_id = tenantCheck.rows[0].id;

        await client.query('BEGIN');

        const result = await client.query(
            `INSERT INTO leads (
        tenant_id, first_name, last_name, email, phone, company_name, source,
        status, job_title, industry, company_size, annual_revenue, country, website, campaign_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'new', $8, $9, $10, $11, $12, $13, $14)
      RETURNING *`,
            [
                tenant_id, first_name, last_name, email, phone, company_name, source || 'Public API',
                job_title, industry, company_size, annual_revenue, country, website, campaign_id
            ]
        );

        const lead = result.rows[0];

        // Auto-scoring
        const { score, matchedRules } = await evaluateLeadRules(client, tenant_id, lead.id);
        const quality = getLeadQuality(score);

        await client.query(
            `UPDATE leads SET current_score = $1, lead_quality = $2, last_scored_at = CURRENT_TIMESTAMP, scoring_type = 'automated'
       WHERE id = $3`,
            [score, quality, lead.id]
        );

        // Log history
        await logScoringHistory(client, tenant_id, lead.id, null, 'AUTOMATED', score, { rules: matchedRules });

        await client.query('COMMIT');

        res.status(201).json({
            success: true,
            message: 'Lead received successfully',
            lead_id: lead.id,
            data: {
                current_score: score,
                lead_quality: quality
            }
        });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

/**
 * Update lead status
 */
const updateLeadStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const { tenant_id, id: user_id } = req.user;

        const result = await pool.query(
            `UPDATE leads SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND tenant_id = $3 RETURNING *`,
            [status, id, tenant_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Lead not found' });
        }

        await auditLogger({
            tenant_id,
            user_id,
            action: 'UPDATE',
            entity_table: 'leads',
            entity_id: id,
            new_values: { status }
        });

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

/**
 * Convert Lead to Contact/Company
 */
const convertLead = async (req, res, next) => {
    const client = await pool.connect();
    try {
        const { id: lead_id } = req.params;
        const { tenant_id, id: user_id } = req.user;
        const { create_deal, list_id, conversion_note } = req.body;

        await client.query('BEGIN');

        // 1. Get Lead
        const leadRes = await client.query(
            'SELECT * FROM leads WHERE id = $1 AND tenant_id = $2',
            [lead_id, tenant_id]
        );

        if (leadRes.rows.length === 0) {
            throw new Error('Lead not found');
        }

        const lead = leadRes.rows[0];
        if (lead.status === 'converted') {
            throw new Error('Lead is already converted');
        }

        // 2. Create/Resolve Company
        let company_id = null;
        if (lead.company_name) {
            // Check if company exists
            const compCheck = await client.query(
                'SELECT id FROM companies WHERE name = $1 AND tenant_id = $2',
                [lead.company_name, tenant_id]
            );

            if (compCheck.rows.length > 0) {
                company_id = compCheck.rows[0].id;
            } else {
                const compRes = await client.query(
                    `INSERT INTO companies (tenant_id, name, industry, website, owner_id)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
                    [tenant_id, lead.company_name, lead.industry, lead.website, lead.owner_id || user_id]
                );
                company_id = compRes.rows[0].id;
            }
        }

        // 3. Create Contact
        const contactRes = await client.query(
            `INSERT INTO contacts (
        tenant_id, first_name, last_name, email, phone, 
        company_id, owner_id, position
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
            [
                tenant_id, lead.first_name, lead.last_name, lead.email, lead.phone,
                company_id, lead.owner_id || user_id, lead.job_title
            ]
        );
        const contact_id = contactRes.rows[0].id;

        // 4. Update Lead
        await client.query(
            `UPDATE leads SET status = 'converted', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
            [lead_id]
        );

        // 5. Add to list if provided
        if (list_id) {
            await client.query(
                'INSERT INTO contact_list_members (list_id, contact_id) VALUES ($1, $2)',
                [list_id, contact_id]
            );
        }

        await client.query('COMMIT');

        await auditLogger({
            tenant_id,
            user_id,
            action: 'CONVERT',
            entity_table: 'leads',
            entity_id: lead_id,
            new_values: { contact_id, company_id }
        });

        res.json({
            success: true,
            message: 'Lead converted successfully',
            data: { contact_id, company_id, lead_id }
        });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

/**
 * Bulk Import Leads
 */
const bulkImportLeads = async (req, res, next) => {
    const client = await pool.connect();
    try {
        const { tenant_id, id: user_id } = req.user;
        const leads = req.body; // Expecting array of objects

        if (!Array.isArray(leads)) {
            return res.status(400).json({ success: false, message: 'Invalid data format' });
        }

        await client.query('BEGIN');

        const importedIds = [];
        for (const lead of leads) {
            const {
                first_name, last_name, email, phone, company_name, source,
                job_title, industry, company_size, annual_revenue, country, website, campaign_id
            } = lead;

            const result = await client.query(
                `INSERT INTO leads (
          tenant_id, first_name, last_name, email, phone, company_name, source,
          owner_id, status, job_title, industry, company_size, annual_revenue, country, website, campaign_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'new', $9, $10, $11, $12, $13, $14, $15)
        RETURNING id`,
                [
                    tenant_id, first_name, last_name, email, phone, company_name, source || 'Import',
                    user_id, job_title, industry, company_size, annual_revenue, country, website, campaign_id
                ]
            );

            const lead_id = result.rows[0].id;
            importedIds.push(lead_id);

            // Auto-scoring for each imported lead
            const { score, matchedRules } = await evaluateLeadRules(client, tenant_id, lead_id);
            const quality = getLeadQuality(score);

            await client.query(
                `UPDATE leads SET current_score = $1, lead_quality = $2, last_scored_at = CURRENT_TIMESTAMP, scoring_type = 'automated'
         WHERE id = $3`,
                [score, quality, lead_id]
            );

            // Log history
            await logScoringHistory(client, tenant_id, lead_id, null, 'AUTOMATED', score, { rules: matchedRules });
        }

        await client.query('COMMIT');

        await auditLogger({
            tenant_id,
            user_id,
            action: 'BULK_IMPORT',
            entity_table: 'leads',
            new_values: { count: leads.length }
        });

        res.json({
            success: true,
            message: `Successfully imported ${leads.length} leads`,
            count: leads.length
        });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

module.exports = {
    getLeads,
    getLeadById,
    createLead,
    createPublicLead,
    updateLeadStatus,
    convertLead,
    bulkImportLeads
};
