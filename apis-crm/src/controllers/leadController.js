const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');
const { getLeadQuality, evaluateLeadRules, logScoringHistory } = require('./scoringController');
const { createActivity } = require('./activityController');

/**
 * Helper to check if a user is an Admin, Sales Manager, or Marketing Manager
 */
const checkIsManagerOrAdmin = async (user) => {
    const { role_id, is_super_admin } = user;
    if (is_super_admin) return true;
    if (!role_id) return false;

    try {
        const roleRes = await pool.query('SELECT name FROM roles WHERE id = $1', [role_id]);
        if (roleRes.rows.length > 0) {
            const roleName = roleRes.rows[0].name;
            return roleName === 'Admin' || roleName === 'Sales Manager' || roleName === 'Marketing Manager';
        }
    } catch (error) {
        console.error('Error checking user role:', error);
    }
    return false;
};

/**
 * Helper to check for duplicate leads by email or phone within a tenant
 */
const checkDuplicateLead = async (client, tenant_id, email, phone) => {
    if (!email && !phone) return null;

    let query = `SELECT id, email, phone FROM leads WHERE tenant_id = $1 AND deleted_at IS NULL AND (`;
    const params = [tenant_id];

    if (email && phone) {
        query += `email = $2 OR phone = $3)`;
        params.push(email.toLowerCase().trim(), phone.trim());
    } else if (email) {
        query += `email = $2)`;
        params.push(email.toLowerCase().trim());
    } else {
        query += `phone = $2)`;
        params.push(phone.trim());
    }

    const result = await client.query(query, params);
    return result.rows.length > 0 ? result.rows[0] : null;
};

/**
 * Get all leads for the tenant
 */
const getLeads = async (req, res, next) => {
    try {
        const { tenant_id, id: user_id } = req.user;
        const { status, source, search, lead_quality, list_id, owner_id, sortBy, sortOrder } = req.query;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const offset = (page - 1) * limit;

        let query = `
      SELECT l.*, 
             TRIM(CONCAT(u.first_name, ' ', u.last_name)) as owner_name,
             TRIM(CONCAT(c.first_name, ' ', c.last_name)) as creator_name,
             COALESCE(
               (SELECT array_agg(list_id) FROM lead_list_members WHERE lead_id = l.id),
               ARRAY[]::uuid[]
             ) as list_ids,
             COUNT(*) OVER() as total_count
      FROM leads l
      LEFT JOIN users u ON l.owner_id = u.id
      LEFT JOIN users c ON l.created_by = c.id
      WHERE l.tenant_id = $1 AND l.deleted_at IS NULL
    `;

        const params = [tenant_id];
        let paramIndex = 2;

        const isManagerOrAdmin = await checkIsManagerOrAdmin(req.user);
        if (!isManagerOrAdmin) {
            // Force non-admins to only see their own leads
            query += ` AND l.owner_id = $${paramIndex}`;
            params.push(user_id);
            paramIndex++;
        } else if (owner_id) {
            query += ` AND l.owner_id = $${paramIndex}`;
            params.push(owner_id);
            paramIndex++;
        }

        if (status && status !== 'all') {
            if (status.includes(',')) {
                const statusList = status.split(',').map(s => s.trim());
                query += ` AND l.status = ANY($${paramIndex})`;
                params.push(statusList);
            } else {
                query += ` AND l.status = $${paramIndex}`;
                params.push(status);
            }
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

        if (list_id && list_id !== 'all') {
            query += ` AND EXISTS (
                SELECT 1 FROM lead_list_members 
                WHERE lead_id = l.id AND list_id = $${paramIndex}
            )`;
            params.push(list_id);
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

        const validSortColumns = {
            name: 'l.first_name',
            email: 'l.email',
            company_name: 'l.company_name',
            current_score: 'l.current_score',
            phone: 'l.phone',
            created_at: 'l.created_at',
            status: 'l.status',
            creator_name: 'c.first_name'
        };
        const order = sortOrder === 'asc' ? 'ASC' : 'DESC';
        const sortColumn = validSortColumns[sortBy] || 'l.created_at';

        query += ` ORDER BY ${sortColumn} ${order} LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
        params.push(limit, offset);

        const result = await pool.query(query, params);

        const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
        const totalPages = Math.ceil(totalCount / limit);

        // Remove total_count from each row object before sending to client
        const cleanData = result.rows.map(row => {
            const { total_count, ...rest } = row;
            return rest;
        });

        res.json({
            success: true,
            count: cleanData.length,
            total: totalCount,
            page,
            totalPages,
            data: cleanData
        });
    } catch (error) {
        next(error);
    }
};

const getLeadById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id, id: user_id } = req.user;

        const isManagerOrAdmin = await checkIsManagerOrAdmin(req.user);

        let query = `SELECT l.*, 
                    TRIM(CONCAT(u.first_name, ' ', u.last_name)) as owner_name,
                    TRIM(CONCAT(c.first_name, ' ', c.last_name)) as creator_name,
                    COALESCE(
                      (SELECT array_agg(list_id) FROM lead_list_members WHERE lead_id = l.id),
                      ARRAY[]::uuid[]
                    ) as list_ids
             FROM leads l
             LEFT JOIN users u ON l.owner_id = u.id
             LEFT JOIN users c ON l.created_by = c.id
             WHERE l.id = $1 AND l.tenant_id = $2 AND l.deleted_at IS NULL`;
        const params = [id, tenant_id];

        if (!isManagerOrAdmin) {
            query += ` AND l.owner_id = $3`;
            params.push(user_id);
        }

        const result = await pool.query(query, params);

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
            campaign_id, owner_id
        } = req.body;

        await client.query('BEGIN');

        // Check for duplicates
        const duplicate = await checkDuplicateLead(client, tenant_id, email, phone);
        if (duplicate) {
            const field = duplicate.email === (email?.toLowerCase().trim()) ? 'email' : 'phone';
            await client.query('ROLLBACK');
            return res.status(400).json({
                success: false,
                message: `Lead with this ${field} already exists.`,
                field: field
            });
        }

        const result = await client.query(
            `INSERT INTO leads (
        tenant_id, first_name, last_name, email, phone, company_name, source,
        owner_id, created_by, status, job_title, industry, company_size, annual_revenue, country, website, campaign_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'new', $10, $11, $12, $13, $14, $15, $16)
      RETURNING *`,
            [
                tenant_id, first_name, last_name, email, phone, company_name, source,
                owner_id || user_id, user_id, job_title, industry, company_size, annual_revenue, country, website, campaign_id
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
            new_values: lead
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
            // Log security alert for invalid API key usage
            await auditLogger({
                tenant_id: null, // Unknown tenant context
                user_id: null,   // Anonymous external request
                action: 'API_SECURITY_ALERT',
                entity_table: 'tenants',
                entity_id: null,
                new_values: {
                    reason: 'Invalid Public API Key or Tenant ID',
                    attempted_key: tenant_param,
                    ip: req.ip,
                    user_agent: req.headers['user-agent']
                }
            });
            return res.status(404).json({ success: false, message: 'Invalid API Key or Tenant ID' });
        }
        tenant_id = tenantCheck.rows[0].id;

        await client.query('BEGIN');

        // Check for duplicates
        const duplicate = await checkDuplicateLead(client, tenant_id, email, phone);
        if (duplicate) {
            await client.query('ROLLBACK');
            return res.status(400).json({
                success: false,
                message: `Lead already exists with this email or phone.`
            });
        }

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
        const { status, remarks, sub_status } = req.body;
        const { tenant_id, id: user_id } = req.user;

        // Fetch current values before update
        const currentLead = await pool.query('SELECT * FROM leads WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);
        if (currentLead.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Lead not found' });
        }

        const isManagerOrAdmin = await checkIsManagerOrAdmin(req.user);
        if (!isManagerOrAdmin && currentLead.rows[0].owner_id !== user_id) {
            return res.status(403).json({ success: false, message: 'Access denied: You do not own this lead' });
        }

        const oldStatus = currentLead.rows[0].status;

        const isDisqualified = status === 'disqualified' || status === 'lost';

        const result = await pool.query(
            `UPDATE leads SET 
                status = $1, 
                disqualification_reason = $2,
                disqualified_at = $3,
                sub_status = $4,
                updated_at = CURRENT_TIMESTAMP
             WHERE id = $5 AND tenant_id = $6 AND deleted_at IS NULL RETURNING *`,
            [status, isDisqualified ? remarks : null, isDisqualified ? new Date() : null, status === 'qualified' ? sub_status : null, id, tenant_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Lead not found' });
        }

        // Log to activities with structured description
        await createActivity({
            tenant_id,
            user_id,
            type: 'status_change',
            subject: 'Lead Status Updated',
            description: `status_flow:${oldStatus || 'None'}->${status}${remarks ? `|reason:${remarks}` : ''}`,
            lead_id: id
        });

        await auditLogger({
            tenant_id,
            user_id,
            action: 'UPDATE',
            entity_table: 'leads',
            entity_id: id,
            old_values: currentLead.rows[0],
            new_values: result.rows[0]
        });

        // Auto-create/update associated deal if sub_status is one of the 3 qualified target sub-statuses
        const targetSubStatuses = ['interested_in_demo', 'interested_in_proposal', 'interested_to_consume'];
        if (status === 'qualified' && targetSubStatuses.includes(sub_status)) {
            const lead = result.rows[0];

            // 1. Resolve Customer
            let customer_id = null;
            if (lead.company_name) {
                const compCheck = await pool.query(
                    'SELECT id FROM customers WHERE name = $1 AND tenant_id = $2',
                    [lead.company_name, tenant_id]
                );
                if (compCheck.rows.length > 0) {
                    customer_id = compCheck.rows[0].id;
                } else {
                    const compRes = await pool.query(
                        `INSERT INTO customers (tenant_id, name, industry, website, owner_id)
                         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
                        [tenant_id, lead.company_name, lead.industry, lead.website, lead.owner_id || user_id]
                    );
                    customer_id = compRes.rows[0].id;
                }
            }

            // 2. Resolve Contact
            let contact_id = null;
            if (lead.email) {
                const contactCheck = await pool.query(
                    'SELECT id FROM contacts WHERE email = $1 AND tenant_id = $2',
                    [lead.email, tenant_id]
                );
                if (contactCheck.rows.length > 0) {
                    contact_id = contactCheck.rows[0].id;
                } else {
                    const contactRes = await pool.query(
                        `INSERT INTO contacts (tenant_id, first_name, last_name, email, phone, customer_id, owner_id, position)
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
                        [tenant_id, lead.first_name, lead.last_name, lead.email, lead.phone, customer_id, lead.owner_id || user_id, lead.job_title]
                    );
                    contact_id = contactRes.rows[0].id;
                }
            }

            // 3. Resolve Pipeline & Stages
            const pipelineRes = await pool.query(
                'SELECT id FROM pipelines WHERE tenant_id = $1 AND is_default = true LIMIT 1',
                [tenant_id]
            );
            let pipeline_id = pipelineRes.rows[0]?.id;
            if (!pipeline_id) {
                const fallbackPipeline = await pool.query(
                    'SELECT id FROM pipelines WHERE tenant_id = $1 LIMIT 1',
                    [tenant_id]
                );
                pipeline_id = fallbackPipeline.rows[0]?.id;
            }

            if (pipeline_id) {
                const stagesRes = await pool.query(
                    'SELECT id, name FROM pipeline_stages WHERE pipeline_id = $1 ORDER BY position ASC',
                    [pipeline_id]
                );
                const stages = stagesRes.rows;

                // Map sub_status to target stage name
                let targetStageName = 'Lead';
                if (sub_status === 'interested_in_demo') targetStageName = 'Qualified';
                if (sub_status === 'interested_in_proposal') targetStageName = 'Proposal';
                if (sub_status === 'interested_to_consume') targetStageName = 'Negotiation';

                let stage_id = stages.find(s => s.name.toLowerCase() === targetStageName.toLowerCase())?.id;
                if (!stage_id && stages.length > 0) {
                    stage_id = stages[0].id; // fallback to first stage
                }

                // Map sub_status to label for deal title
                let subStatusLabel = 'Demo';
                if (sub_status === 'interested_in_demo') subStatusLabel = 'Demo';
                if (sub_status === 'interested_in_proposal') subStatusLabel = 'Proposal';
                if (sub_status === 'interested_to_consume') subStatusLabel = 'Consume';

                const dealTitle = `${lead.first_name} ${lead.last_name} - ${subStatusLabel}`;

                // 4. Check if Deal already exists for this lead
                const dealCheck = await pool.query(
                    'SELECT id, stage_id FROM deals WHERE lead_id = $1 AND tenant_id = $2',
                    [lead.id, tenant_id]
                );

                if (dealCheck.rows.length > 0) {
                    const existingDeal = dealCheck.rows[0];
                    // Update existing deal stage & title
                    await pool.query(
                        `UPDATE deals 
                         SET title = $1, stage_id = $2, contact_id = $3, customer_id = $4, updated_at = CURRENT_TIMESTAMP
                         WHERE id = $5`,
                        [dealTitle, stage_id, contact_id, customer_id, existingDeal.id]
                    );

                    // If stage changed, insert history
                    if (existingDeal.stage_id !== stage_id) {
                        await pool.query(
                            `INSERT INTO deal_stage_history (tenant_id, deal_id, old_stage_id, new_stage_id, moved_by)
                             VALUES ($1, $2, $3, $4, $5)`,
                            [tenant_id, existingDeal.id, existingDeal.stage_id, stage_id, user_id]
                        );
                    }

                    await createActivity({
                        tenant_id,
                        user_id,
                        type: 'Note',
                        subject: 'Deal Updated',
                        description: `Deal "${dealTitle}" updated with new stage: ${targetStageName}.`,
                        deal_id: existingDeal.id,
                        contact_id,
                        customer_id
                    });
                } else {
                    // Create new deal
                    const newDealRes = await pool.query(
                        `INSERT INTO deals 
                         (tenant_id, title, amount, contact_id, customer_id, pipeline_id, stage_id, owner_id, status, lead_id)
                         VALUES ($1, $2, 0, $3, $4, $5, $6, $7, 'open', $8) RETURNING id`,
                        [tenant_id, dealTitle, contact_id, customer_id, pipeline_id, stage_id, lead.owner_id || user_id, lead.id]
                    );
                    const newDealId = newDealRes.rows[0].id;

                    await createActivity({
                        tenant_id,
                        user_id,
                        type: 'Note',
                        subject: 'Deal Created',
                        description: `Deal "${dealTitle}" automatically created under stage: ${targetStageName}.`,
                        deal_id: newDealId,
                        contact_id,
                        customer_id
                    });

                    await auditLogger({
                        tenant_id,
                        user_id,
                        action: 'CREATE',
                        entity_table: 'deals',
                        entity_id: newDealId,
                        new_values: { title: dealTitle, lead_id: lead.id, stage_id }
                    });
                }
            }
        }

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
        const { create_deal, list_id, conversion_note, status: custom_status } = req.body;

        await client.query('BEGIN');

        // 1. Get Lead
        const leadRes = await client.query(
            'SELECT * FROM leads WHERE id = $1 AND tenant_id = $2 AND deleted_at IS NULL',
            [lead_id, tenant_id]
        );

        if (leadRes.rows.length === 0) {
            throw new Error('Lead not found');
        }

        const lead = leadRes.rows[0];

        const isManagerOrAdmin = await checkIsManagerOrAdmin(req.user);
        if (!isManagerOrAdmin && lead.owner_id !== user_id) {
            throw new Error('Access denied: You do not own this lead');
        }

        if (lead.status === 'converted') {
            throw new Error('Lead is already converted');
        }

        // 2. Create/Resolve Customer
        let customer_id = null;
        if (lead.company_name) {
            // Check if customer exists
            const compCheck = await client.query(
                'SELECT id FROM customers WHERE name = $1 AND tenant_id = $2',
                [lead.company_name, tenant_id]
            );

            if (compCheck.rows.length > 0) {
                customer_id = compCheck.rows[0].id;
            } else {
                const compRes = await client.query(
                    `INSERT INTO customers (tenant_id, name, industry, website, owner_id)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
                    [tenant_id, lead.company_name, lead.industry, lead.website, lead.owner_id || user_id]
                );
                customer_id = compRes.rows[0].id;
            }
        }

        // 3. Create Contact
        const contactRes = await client.query(
            `INSERT INTO contacts (
        tenant_id, first_name, last_name, email, phone, 
        customer_id, owner_id, position
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
            [
                tenant_id, lead.first_name, lead.last_name, lead.email, lead.phone,
                customer_id, lead.owner_id || user_id, lead.job_title
            ]
        );
        const contact_id = contactRes.rows[0].id;

        // 4. Update Lead
        await client.query(
            `UPDATE leads SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND deleted_at IS NULL`,
            [custom_status || 'converted', lead_id]
        );

        // Create activity log
        await createActivity({
            tenant_id,
            user_id,
            type: 'status_change',
            subject: 'Lead Converted',
            description: `status_flow:${lead.status}->${custom_status || 'converted'}${conversion_note ? `|reason:${conversion_note}` : ''}`,
            lead_id,
            contact_id,
            client
        });

        await client.query('COMMIT');

        await auditLogger({
            tenant_id,
            user_id,
            action: 'CONVERT',
            entity_table: 'leads',
            entity_id: lead_id,
            old_values: lead,
            new_values: { contact_id, customer_id, status: custom_status || 'converted' }
        });

        res.json({
            success: true,
            message: 'Lead converted successfully',
            data: { contact_id, customer_id, lead_id }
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
        const skippedLeads = [];

        for (const lead of leads) {
            const {
                first_name, last_name, email, phone, company_name, source,
                job_title, industry, company_size, annual_revenue, country, website, campaign_id
            } = lead;

            // Check for duplicate in DB
            const duplicate = await checkDuplicateLead(client, tenant_id, email, phone);
            if (duplicate) {
                skippedLeads.push({ email, phone, reason: 'Duplicate' });
                continue;
            }

            const result = await client.query(
                `INSERT INTO leads (
          tenant_id, first_name, last_name, email, phone, company_name, source,
          owner_id, created_by, status, job_title, industry, company_size, annual_revenue, country, website, campaign_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'new', $10, $11, $12, $13, $14, $15, $16)
        RETURNING id`,
                [
                    tenant_id, first_name, last_name, email, phone, company_name, source || 'Import',
                    user_id, user_id, job_title, industry, company_size, annual_revenue, country, website, campaign_id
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
            new_values: {
                count: importedIds.length,
                skipped_count: skippedLeads.length,
                skipped_details: skippedLeads // Log reasons for audit
            }
        });

        res.json({
            success: true,
            message: `Successfully imported ${importedIds.length} leads. ${skippedLeads.length} duplicates skipped.`,
            count: importedIds.length,
            skipped_count: skippedLeads.length,
            skipped: skippedLeads
        });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

/**
 * Lead Export
 */
const exportLeads = async (req, res, next) => {
    try {
        const { tenant_id, id: user_id } = req.user;
        const { format = 'json', status, source } = req.query;

        // Fetch leads for export
        let query = `SELECT * FROM leads WHERE tenant_id = $1 AND deleted_at IS NULL`;
        const params = [tenant_id];
        let paramIndex = 2;

        if (status) {
            query += ` AND status = $${paramIndex++}`;
            params.push(status);
        }
        if (source) {
            query += ` AND source = $${paramIndex++}`;
            params.push(source);
        }

        const result = await pool.query(query, params);

        // Log EXPORT action (Security Sensitive)
        await auditLogger({
            tenant_id,
            user_id,
            action: 'EXPORT',
            entity_table: 'leads',
            new_values: {
                format,
                record_count: result.rows.length,
                filters: { status, source }
            }
        });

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
 * Bulk Update Leads Status
 */
const bulkUpdateLeadsStatus = async (req, res, next) => {
    try {
        const { tenant_id, id: user_id } = req.user;
        const { lead_ids, status, remarks } = req.body;

        if (!Array.isArray(lead_ids) || lead_ids.length === 0) {
            return res.status(400).json({ success: false, message: 'No leads selected' });
        }

        const isDisqualified = status === 'disqualified' || status === 'lost';

        const isManagerOrAdmin = await checkIsManagerOrAdmin(req.user);

        // Fetch full lead data before update for audit logs
        let leadsToUpdateQuery = 'SELECT * FROM leads WHERE id = ANY($1) AND tenant_id = $2';
        const queryParams = [lead_ids, tenant_id];
        if (!isManagerOrAdmin) {
            leadsToUpdateQuery += ' AND owner_id = $3';
            queryParams.push(user_id);
        }
        const leadsToUpdate = await pool.query(leadsToUpdateQuery, queryParams);

        // Update leads
        let updateQuery = `UPDATE leads SET 
                status = $1, 
                disqualification_reason = $2,
                disqualified_at = $3,
                sub_status = CASE WHEN $1::varchar = 'qualified' THEN sub_status ELSE NULL END,
                updated_at = CURRENT_TIMESTAMP
             WHERE id = ANY($4) AND tenant_id = $5 AND deleted_at IS NULL`;
        const updateParams = [status, isDisqualified ? remarks : null, isDisqualified ? new Date() : null, lead_ids, tenant_id];

        if (!isManagerOrAdmin) {
            updateQuery += ' AND owner_id = $6';
            updateParams.push(user_id);
        }
        updateQuery += ' RETURNING *';

        const updateResult = await pool.query(updateQuery, updateParams);

        // Individual Audit Logs and Activities for tracking
        for (const lead of leadsToUpdate.rows) {
            const updatedLead = updateResult.rows.find(r => r.id === lead.id);
            await auditLogger({
                tenant_id,
                user_id,
                action: 'UPDATE',
                entity_table: 'leads',
                entity_id: lead.id,
                old_values: lead,
                new_values: updatedLead || { status, disqualification_reason: remarks }
            });

            await createActivity({
                tenant_id,
                user_id,
                type: 'status_change',
                subject: 'Lead Status Updated (Bulk)',
                description: `status_flow:${lead.status || 'None'}->${status}${remarks ? `|reason:${remarks}` : ''}`,
                lead_id: lead.id
            });
        }

        res.json({
            success: true,
            message: `Successfully updated ${lead_ids.length} leads`
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Bulk Delete Leads
 */
const bulkDeleteLeads = async (req, res, next) => {
    try {
        const { tenant_id, id: user_id } = req.user;
        const { lead_ids } = req.body;

        if (!Array.isArray(lead_ids) || lead_ids.length === 0) {
            return res.status(400).json({ success: false, message: 'No leads selected' });
        }

        const isManagerOrAdmin = await checkIsManagerOrAdmin(req.user);

        // Fetch leads before delete for audit log
        let leadsToDeleteQuery = 'SELECT * FROM leads WHERE id = ANY($1) AND tenant_id = $2';
        const queryParams = [lead_ids, tenant_id];
        if (!isManagerOrAdmin) {
            leadsToDeleteQuery += ' AND owner_id = $3';
            queryParams.push(user_id);
        }
        const leadsToDelete = await pool.query(leadsToDeleteQuery, queryParams);

        let deleteQuery = 'UPDATE leads SET deleted_at = CURRENT_TIMESTAMP WHERE id = ANY($1) AND tenant_id = $2';
        const deleteParams = [lead_ids, tenant_id];
        if (!isManagerOrAdmin) {
            deleteQuery += ' AND owner_id = $3';
            deleteParams.push(user_id);
        }
        await pool.query(deleteQuery, deleteParams);

        for (const lead of leadsToDelete.rows) {
            await auditLogger({
                tenant_id,
                user_id,
                action: 'DELETE',
                entity_table: 'leads',
                entity_id: lead.id,
                old_values: lead
            });
        }

        await auditLogger({
            tenant_id,
            user_id,
            action: 'BULK_DELETE',
            entity_table: 'leads',
            new_values: { count: lead_ids.length, ids: lead_ids }
        });

        res.json({
            success: true,
            message: `Successfully deleted ${lead_ids.length} leads`
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Lead List Management
 */
const createLeadList = async (req, res, next) => {
    try {
        const { name, description } = req.body;
        const { tenant_id, id: user_id } = req.user;

        const result = await pool.query(
            `INSERT INTO lead_lists (tenant_id, name, description, created_by)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [tenant_id, name, description, user_id]
        );

        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

const getLeadLists = async (req, res, next) => {
    try {
        const { tenant_id } = req.user;
        const result = await pool.query(
            `SELECT ll.*, u.first_name || ' ' || u.last_name as creator_name,
                    (SELECT COUNT(*) FROM lead_list_members WHERE list_id = ll.id) as lead_count
             FROM lead_lists ll
             LEFT JOIN users u ON ll.created_by = u.id
             WHERE ll.tenant_id = $1
             ORDER BY ll.created_at DESC`,
            [tenant_id]
        );
        res.json({ success: true, data: result.rows });
    } catch (error) {
        next(error);
    }
};

const updateLeadList = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;
        const { tenant_id } = req.user;

        const result = await pool.query(
            `UPDATE lead_lists SET name = COALESCE($1, name), description = COALESCE($2, description), updated_at = CURRENT_TIMESTAMP
             WHERE id = $3 AND tenant_id = $4 RETURNING *`,
            [name, description, id, tenant_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Lead list not found' });
        }

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

const deleteLeadList = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id } = req.user;

        const result = await pool.query(
            'DELETE FROM lead_lists WHERE id = $1 AND tenant_id = $2 RETURNING id',
            [id, tenant_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Lead list not found' });
        }

        res.json({ success: true, message: 'Lead list deleted' });
    } catch (error) {
        next(error);
    }
};

/**
 * Update general lead details and/or list memberships
 */
const updateLead = async (req, res, next) => {
    const client = await pool.connect();
    try {
        const { tenant_id, id: user_id } = req.user;
        const { id } = req.params;
        const {
            first_name,
            last_name,
            email,
            phone,
            company_name,
            source,
            job_title,
            industry,
            company_size,
            annual_revenue,
            country,
            website,
            status,
            list_ids,
            owner_id
        } = req.body;

        await client.query('BEGIN');

        // Dynamic update fields
        const updates = [];
        const queryParams = [];
        let paramIndex = 1;

        const fields = {
            first_name,
            last_name,
            email,
            phone,
            company_name,
            source,
            job_title,
            industry,
            company_size,
            annual_revenue,
            country,
            website,
            status,
            owner_id
        };

        for (const [key, value] of Object.entries(fields)) {
            if (value !== undefined) {
                updates.push(`${key} = $${paramIndex}`);
                queryParams.push(value);
                paramIndex++;
            }
        }

        const oldLeadResult = await client.query('SELECT * FROM leads WHERE id = $1 AND tenant_id = $2 AND deleted_at IS NULL', [id, tenant_id]);
        if (oldLeadResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ success: false, message: 'Lead not found' });
        }

        const isManagerOrAdmin = await checkIsManagerOrAdmin(req.user);
        if (!isManagerOrAdmin && oldLeadResult.rows[0].owner_id !== user_id) {
            await client.query('ROLLBACK');
            return res.status(403).json({ success: false, message: 'Access denied: You do not own this lead' });
        }

        const oldLead = oldLeadResult.rows[0];
        let updatedLead = oldLead;

        if (updates.length > 0) {
            queryParams.push(id, tenant_id);
            const query = `
                UPDATE leads
                SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
                WHERE id = $${paramIndex} AND tenant_id = $${paramIndex + 1} AND deleted_at IS NULL
                RETURNING *`;
            const updateResult = await client.query(query, queryParams);
            updatedLead = updateResult.rows[0];
        }

        // Sync lead lists if provided
        if (list_ids !== undefined) {
            await client.query('DELETE FROM lead_list_members WHERE lead_id = $1', [id]);
            if (Array.isArray(list_ids) && list_ids.length > 0) {
                for (const list_id of list_ids) {
                    await client.query(
                        'INSERT INTO lead_list_members (list_id, lead_id) VALUES ($1, $2)',
                        [list_id, id]
                    );
                }
            }
        }

        await client.query('COMMIT');

        await auditLogger({
            tenant_id,
            user_id,
            action: 'UPDATE',
            entity_table: 'leads',
            entity_id: id,
            old_values: oldLead,
            new_values: updatedLead
        });

        // Fetch final lead record with aggregated list_ids
        const finalResult = await pool.query(
            `SELECT l.*, u.first_name || ' ' || u.last_name as owner_name,
                    COALESCE(
                      (SELECT array_agg(list_id) FROM lead_list_members WHERE lead_id = l.id),
                      ARRAY[]::uuid[]
                    ) as list_ids
             FROM leads l
             LEFT JOIN users u ON l.owner_id = u.id
             WHERE l.id = $1 AND l.tenant_id = $2 AND l.deleted_at IS NULL`,
            [id, tenant_id]
        );

        res.json({ success: true, data: finalResult.rows[0] });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

/**
 * Bulk Assign Leads to Owner
 */
const bulkAssignLeads = async (req, res, next) => {
    try {
        const { tenant_id, id: user_id } = req.user;
        const { lead_ids, owner_id } = req.body;

        if (!Array.isArray(lead_ids) || lead_ids.length === 0) {
            return res.status(400).json({ success: false, message: 'No leads selected' });
        }

        const isManagerOrAdmin = await checkIsManagerOrAdmin(req.user);

        // Fetch leads before update for audit logs
        let query = 'SELECT * FROM leads WHERE id = ANY($1) AND tenant_id = $2 AND deleted_at IS NULL';
        const queryParams = [lead_ids, tenant_id];
        if (!isManagerOrAdmin) {
            query += ' AND owner_id = $3';
            queryParams.push(user_id);
        }
        const leadsToUpdate = await pool.query(query, queryParams);

        if (leadsToUpdate.rows.length === 0) {
            return res.status(400).json({ success: false, message: 'No authorized leads found to assign' });
        }

        const resolvedOwnerId = owner_id === 'unassigned' || !owner_id ? null : owner_id;

        // Perform bulk update
        let updateQuery = `UPDATE leads SET 
                owner_id = $1, 
                updated_at = CURRENT_TIMESTAMP
             WHERE id = ANY($2) AND tenant_id = $3 AND deleted_at IS NULL`;
        const updateParams = [resolvedOwnerId, lead_ids, tenant_id];

        if (!isManagerOrAdmin) {
            updateQuery += ' AND owner_id = $4';
            updateParams.push(user_id);
        }
        updateQuery += ' RETURNING *';

        const updateResult = await pool.query(updateQuery, updateParams);

        // Log audit and activities
        for (const lead of leadsToUpdate.rows) {
            const updatedLead = updateResult.rows.find(r => r.id === lead.id);
            await auditLogger({
                tenant_id,
                user_id,
                action: 'UPDATE',
                entity_table: 'leads',
                entity_id: lead.id,
                old_values: lead,
                new_values: updatedLead || { owner_id: resolvedOwnerId }
            });

            await createActivity({
                tenant_id,
                user_id,
                type: 'Note',
                subject: 'Lead Owner Updated (Bulk)',
                description: `Owner changed from ${lead.owner_id || 'Unassigned'} to ${resolvedOwnerId || 'Unassigned'}`,
                lead_id: lead.id
            });
        }

        res.json({
            success: true,
            message: `Successfully assigned ${updateResult.rows.length} leads`
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Bulk Add Leads to List
 */
const bulkAddLeadsToList = async (req, res, next) => {
    const client = await pool.connect();
    try {
        const { tenant_id } = req.user;
        const { lead_ids, list_id } = req.body;

        if (!Array.isArray(lead_ids) || lead_ids.length === 0) {
            return res.status(400).json({ success: false, message: 'No leads selected' });
        }

        if (!list_id) {
            return res.status(400).json({ success: false, message: 'No list specified' });
        }

        // Verify the list exists and belongs to the tenant
        const listCheck = await client.query(
            'SELECT id FROM lead_lists WHERE id = $1 AND tenant_id = $2',
            [list_id, tenant_id]
        );
        if (listCheck.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Lead list not found' });
        }

        await client.query('BEGIN');

        // First, delete old list memberships for these leads to prevent multi-list assignment and ensure UI list display matches
        await client.query(
            'DELETE FROM lead_list_members WHERE lead_id = ANY($1)',
            [lead_ids]
        );

        // Insert new associations
        for (const lead_id of lead_ids) {
            // Verify lead belongs to tenant and is not deleted
            const leadCheck = await client.query(
                'SELECT id FROM leads WHERE id = $1 AND tenant_id = $2 AND deleted_at IS NULL',
                [lead_id, tenant_id]
            );
            if (leadCheck.rows.length === 0) continue;

            await client.query(
                'INSERT INTO lead_list_members (list_id, lead_id) VALUES ($1, $2)',
                [list_id, lead_id]
            );
        }

        await client.query('COMMIT');

        res.json({
            success: true,
            message: `Successfully added ${lead_ids.length} leads to list`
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
    bulkImportLeads,
    bulkUpdateLeadsStatus,
    bulkDeleteLeads,
    exportLeads,
    createLeadList,
    getLeadLists,
    updateLeadList,
    deleteLeadList,
    updateLead,
    bulkAssignLeads,
    bulkAddLeadsToList
};
