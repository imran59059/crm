const pool = require('../config/database');

const logActivity = async (req, res, next) => {
  try {
    const { type, subject, description, occurred_at, duration_minutes, deal_id, contact_id, lead_id, company_id } = req.body;
    const { tenant_id, id: user_id } = req.user;

    const result = await pool.query(
      `INSERT INTO activities 
       (tenant_id, type, subject, description, occurred_at, duration_minutes, deal_id, contact_id, lead_id, company_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
      [tenant_id, type, subject, description, occurred_at || new Date(), duration_minutes, deal_id, contact_id, lead_id, company_id, user_id]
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
  client, // Optional client for transactions
}) => {
  const db = client || pool; // Use provided client or default pool
  const result = await db.query(
    `INSERT INTO activities (
       tenant_id, type, subject, description, occurred_at, 
       duration_minutes, lead_id, contact_id, company_id, deal_id, created_by
     )
     VALUES ($1,$2,$3,$4,COALESCE($5, CURRENT_TIMESTAMP),$6,$7,$8,$9,$10,$11)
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
    ]
  );
  return result.rows[0].id;
};


module.exports = {
  logActivity,
  createActivity
};
