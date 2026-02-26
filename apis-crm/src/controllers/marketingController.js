const pool = require('../config/database');

const createCampaign = async (req, res, next) => {
  try {
    const { name, type, budget, expected_revenue, start_date, end_date, description, owner } = req.body;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `INSERT INTO campaigns (tenant_id, name, type, budget, expected_revenue, start_date, end_date, description, owner, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'planned') RETURNING *`,
      [tenant_id, name, type, budget, expected_revenue, start_date, end_date, description, owner]
    );

    return res.status(201).json({
      success: true,
      message: 'Campaign created successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const getCampaigns = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT c.*, 
        (
          SELECT COALESCE(SUM(reach_count), 0)::int
          FROM (
            SELECT COUNT(clm.contact_id) as reach_count
            FROM campaign_targets ct
            JOIN contact_list_members clm ON ct.target_id = clm.list_id
            WHERE ct.campaign_id = c.id AND ct.target_type = 'ContactList'
            UNION ALL
            SELECT COUNT(l.id) as reach_count
            FROM campaign_targets ct
            JOIN leads l ON l.lead_quality ILIKE ct.target_value AND l.tenant_id = ct.tenant_id AND l.deleted_at IS NULL
            WHERE ct.campaign_id = c.id AND ct.target_type = 'LeadSegment'
          ) s
        ) as reach,
        (
          SELECT COUNT(*)::int 
          FROM leads 
          WHERE campaign_id = c.id AND deleted_at IS NULL
        ) as leads_generated
       FROM campaigns c
       WHERE c.tenant_id = $1 
       ORDER BY c.created_at DESC`,
      [tenant_id]
    );

    // Calculate conversion in JS to be safe
    const rows = result.rows.map(row => ({
      ...row,
      conversion: row.reach > 0 ? Math.round((row.leads_generated / row.reach) * 100 * 10) / 10 : 0
    }));

    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

const getCampaignById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT c.*, 
        (
          SELECT COALESCE(SUM(reach_count), 0)::int
          FROM (
            SELECT COUNT(clm.contact_id) as reach_count
            FROM campaign_targets ct
            JOIN contact_list_members clm ON ct.target_id = clm.list_id
            WHERE ct.campaign_id = c.id AND ct.target_type = 'ContactList'
            UNION ALL
            SELECT COUNT(l.id) as reach_count
            FROM campaign_targets ct
            JOIN leads l ON l.lead_quality ILIKE ct.target_value AND l.tenant_id = ct.tenant_id AND l.deleted_at IS NULL
            WHERE ct.campaign_id = c.id AND ct.target_type = 'LeadSegment'
          ) s
        ) as reach,
        (
          SELECT COUNT(*)::int 
          FROM leads 
          WHERE campaign_id = c.id AND deleted_at IS NULL
        ) as leads_generated
       FROM campaigns c
       WHERE c.id = $1 AND c.tenant_id = $2`,
      [id, tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Campaign not found' });
    }

    const row = result.rows[0];
    const data = {
      ...row,
      conversion: row.reach > 0 ? Math.round((row.leads_generated / row.reach) * 100 * 10) / 10 : 0
    };

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const updateCampaign = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id } = req.user;
    const {
      name, type, budget, expected_revenue, start_date, end_date,
      status, description, spent, reach, leads_generated, owner
    } = req.body;

    const result = await pool.query(
      `UPDATE campaigns
       SET name = COALESCE($1, name),
           type = COALESCE($2, type),
           budget = COALESCE($3, budget),
           expected_revenue = COALESCE($4, expected_revenue),
           start_date = COALESCE($5, start_date),
           end_date = COALESCE($6, end_date),
           status = COALESCE($7, status),
           description = COALESCE($8, description),
           spent = COALESCE($9, spent),
           reach = COALESCE($10, reach),
           leads_generated = COALESCE($11, leads_generated),
           owner = COALESCE($12, owner),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $13 AND tenant_id = $14 RETURNING *`,
      [
        name, type, budget, expected_revenue, start_date, end_date,
        status, description, spent, reach, leads_generated, owner, id, tenant_id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found or unauthorized',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Campaign updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const deleteCampaign = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id } = req.user;

    const result = await pool.query(
      'DELETE FROM campaigns WHERE id = $1 AND tenant_id = $2 RETURNING id',
      [id, tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found or unauthorized',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Campaign deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

const getCampaignTargets = async (req, res, next) => {
  try {
    const { id: campaign_id } = req.params;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT ct.*, 
        CASE 
          WHEN ct.target_type = 'Lead' THEN (SELECT first_name || ' ' || last_name FROM leads WHERE id = ct.target_id)
          WHEN ct.target_type = 'Contact' THEN (SELECT first_name || ' ' || last_name FROM contacts WHERE id = ct.target_id)
          WHEN ct.target_type = 'LeadList' THEN (SELECT name FROM lead_lists WHERE id = ct.target_id)
          WHEN ct.target_type = 'ContactList' THEN (SELECT name FROM contact_lists WHERE id = ct.target_id)
          WHEN ct.target_type = 'LeadSegment' THEN ct.target_value
        END as target_name,
        CASE
          WHEN ct.target_type = 'ContactList' THEN (SELECT COUNT(*)::int FROM contact_list_members WHERE list_id = ct.target_id)
          WHEN ct.target_type = 'LeadSegment' THEN (SELECT COUNT(*)::int FROM leads WHERE lead_quality ILIKE ct.target_value AND tenant_id = ct.tenant_id AND deleted_at IS NULL)
          ELSE 0
        END as member_count
       FROM campaign_targets ct
       WHERE ct.campaign_id = $1 AND ct.tenant_id = $2`,
      [campaign_id, tenant_id]
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

const addCampaignTarget = async (req, res, next) => {
  try {
    const { id: campaign_id } = req.params;
    const { tenant_id } = req.user;
    const { target_id, target_type, target_value } = req.body;

    // Use Postgres upsert logic with custom unique index check if possible, 
    // or just insert since we have the unique index on the table now.
    const result = await pool.query(
      `INSERT INTO campaign_targets (tenant_id, campaign_id, target_id, target_type, target_value)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (campaign_id, target_type, COALESCE(target_id, '00000000-0000-0000-0000-000000000000'), COALESCE(target_value, '')) 
       DO NOTHING
       RETURNING *`,
      [tenant_id, campaign_id, target_id || null, target_type, target_value || null]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

const removeCampaignTarget = async (req, res, next) => {
  try {
    const { id: campaign_id, target_id } = req.params; // target_id here is the PK of campaign_targets
    const { tenant_id } = req.user;

    await pool.query(
      `DELETE FROM campaign_targets 
       WHERE id = $1 AND tenant_id = $2`,
      [target_id, tenant_id]
    );

    res.json({ success: true, message: 'Target removed' });
  } catch (error) {
    next(error);
  }
};

const getTargetOptions = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;

    // Fetch contact lists with counts
    const contactLists = await pool.query(
      `SELECT cl.id, cl.name, COUNT(clm.contact_id)::int as member_count
       FROM contact_lists cl
       LEFT JOIN contact_list_members clm ON cl.id = clm.list_id
       WHERE cl.tenant_id = $1
       GROUP BY cl.id, cl.name`,
      [tenant_id]
    );

    // Fetch lead segment counts (matching lowercase in DB but returning TitleCase for frontend)
    const leadSegments = await pool.query(
      `SELECT 
        CASE 
          WHEN lead_quality = 'hot' THEN 'Hot'
          WHEN lead_quality = 'warm' THEN 'Warm'
          WHEN lead_quality = 'cold' THEN 'Cold'
          ELSE INITCAP(lead_quality)
        END as value, 
        COUNT(*)::int as member_count
       FROM leads
       WHERE tenant_id = $1 AND deleted_at IS NULL AND lead_quality IN ('hot', 'warm', 'cold', 'Hot', 'Warm', 'Cold')
       GROUP BY lead_quality`,
      [tenant_id]
    );

    res.json({
      success: true,
      data: {
        contactLists: contactLists.rows,
        leadSegments: leadSegments.rows
      }
    });
  } catch (error) {
    next(error);
  }
};

const bulkAddCampaignTargets = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { id: campaign_id } = req.params;
    const { tenant_id } = req.user;
    const { targets } = req.body; // Array of { target_id, target_type, target_value }

    if (!Array.isArray(targets) || targets.length === 0) {
      return res.status(400).json({ success: false, message: 'No targets provided' });
    }

    await client.query('BEGIN');

    for (const target of targets) {
      await client.query(
        `INSERT INTO campaign_targets (tenant_id, campaign_id, target_id, target_type, target_value)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (campaign_id, target_type, COALESCE(target_id, '00000000-0000-0000-0000-000000000000'), COALESCE(target_value, '')) 
         DO NOTHING`,
        [tenant_id, campaign_id, target.target_id || null, target.target_type, target.target_value || null]
      );
    }

    await client.query('COMMIT');

    res.json({ success: true, message: 'Targets added successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

module.exports = {
  createCampaign,
  getCampaigns,
  getCampaignById,
  updateCampaign,
  deleteCampaign,
  getCampaignTargets,
  addCampaignTarget,
  removeCampaignTarget,
  getTargetOptions,
  bulkAddCampaignTargets
};
