const pool = require('../config/database');

const logActivity = async (req, res, next) => {
  try {
    const {
      type, subject, description, occurred_at, duration_minutes,
      deal_id, contact_id, lead_id, company_id,
      call_direction, call_outcome, next_follow_up
    } = req.body;
    const { tenant_id, id: user_id } = req.user;

    const result = await pool.query(
      `INSERT INTO activities 
       (tenant_id, type, subject, description, occurred_at, duration_minutes, 
        deal_id, contact_id, lead_id, company_id, created_by,
        call_direction, call_outcome, next_follow_up)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING id`,
      [
        tenant_id, type, subject, description, occurred_at || new Date(), duration_minutes,
        deal_id, contact_id, lead_id, company_id, user_id,
        call_direction, call_outcome, next_follow_up
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Activity logged successfully',
      data: { activity_id: result.rows[0].id },
    });
  } catch (error) {
    next(error);
  }
};

const createActivity = async ({
  tenant_id,
  user_id,
  type,
  subject,
  description,
  occurred_at,
  duration_minutes,
  lead_id,
  contact_id,
  company_id,
  deal_id,
  call_direction,
  call_outcome,
  next_follow_up,
  client, // Optional client for transactions
}) => {
  const db = client || pool; // Use provided client or default pool
  const result = await db.query(
    `INSERT INTO activities (
       tenant_id, type, subject, description, occurred_at, 
       duration_minutes, lead_id, contact_id, company_id, deal_id, created_by,
       call_direction, call_outcome, next_follow_up
     )
     VALUES ($1,$2,$3,$4,COALESCE($5, CURRENT_TIMESTAMP),$6,$7,$8,$9,$10,$11,$12,$13,$14)
     RETURNING id`,
    [
      tenant_id,
      type,
      subject,
      description,
      occurred_at || null,
      duration_minutes || null,
      lead_id || null,
      contact_id || null,
      company_id || null,
      deal_id || null,
      user_id,
      call_direction || null,
      call_outcome || null,
      next_follow_up || null,
    ]
  );
  return result.rows[0].id;
};


const getActivitiesByLead = async (req, res, next) => {
  try {
    const { lead_id } = req.params;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT a.*, u.first_name || ' ' || u.last_name as creator_name 
       FROM activities a
       LEFT JOIN users u ON a.created_by = u.id
       WHERE a.tenant_id = $1 AND a.lead_id = $2
       ORDER BY a.created_at DESC`,
      [tenant_id, lead_id]
    );

    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  logActivity,
  createActivity,
  getActivitiesByLead
};
