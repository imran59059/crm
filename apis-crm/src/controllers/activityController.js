const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');
const { sendDynamicEmail } = require('../utils/mailer');

const logActivity = async (req, res, next) => {
  try {
    const {
      type, subject, description, occurred_at, duration_minutes,
      deal_id, contact_id, lead_id, customer_id,
      call_direction, call_outcome, next_follow_up
    } = req.body;
    const { tenant_id, id: user_id } = req.user;

    const result = await pool.query(
      `INSERT INTO activities 
       (tenant_id, type, subject, description, occurred_at, duration_minutes, 
        deal_id, contact_id, lead_id, customer_id, created_by,
        call_direction, call_outcome, next_follow_up)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING *`,
      [
        tenant_id, type, subject, description, occurred_at || new Date(), duration_minutes,
        deal_id, contact_id, lead_id, customer_id, user_id,
        call_direction, call_outcome, next_follow_up
      ]
    );

    const activity = result.rows[0];

    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'activities',
      entity_id: activity.id,
      new_values: activity
    });

    return res.status(201).json({
      success: true,
      message: 'Activity logged successfully',
      data: activity,
    });
  } catch (error) {
    next(error);
  }
};

const updateActivity = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { subject, description, type, occurred_at } = req.body;
    const { tenant_id, id: user_id } = req.user;

    const oldActivity = await pool.query('SELECT * FROM activities WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);
    if (oldActivity.rows.length === 0) return res.status(404).json({ success: false, message: 'Activity not found' });

    const result = await pool.query(
      `UPDATE activities SET 
        subject = COALESCE($1, subject),
        description = COALESCE($2, description),
        type = COALESCE($3, type),
        occurred_at = COALESCE($4, occurred_at),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $5 AND tenant_id = $6
       RETURNING *`,
      [subject, description, type, occurred_at, id, tenant_id]
    );

    await auditLogger({
      tenant_id,
      user_id,
      action: 'UPDATE',
      entity_table: 'activities',
      entity_id: id,
      old_values: oldActivity.rows[0],
      new_values: result.rows[0]
    });

    return res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

const deleteActivity = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id, id: user_id } = req.user;

    const oldActivity = await pool.query('SELECT * FROM activities WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);
    if (oldActivity.rows.length === 0) return res.status(404).json({ success: false, message: 'Activity not found' });

    await pool.query('DELETE FROM activities WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);

    await auditLogger({
      tenant_id,
      user_id,
      action: 'DELETE',
      entity_table: 'activities',
      entity_id: id,
      old_values: oldActivity.rows[0]
    });

    return res.json({ success: true, message: 'Activity deleted' });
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
  customer_id,
  deal_id,
  ticket_id,
  call_direction,
  call_outcome,
  next_follow_up,
  client, // Optional client for transactions
}) => {
  const db = client || pool; // Use provided client or default pool
  const result = await db.query(
    `INSERT INTO activities (
       tenant_id, type, subject, description, occurred_at, 
       duration_minutes, lead_id, contact_id, customer_id, deal_id, ticket_id, created_by,
       call_direction, call_outcome, next_follow_up
     )
     VALUES ($1,$2,$3,$4,COALESCE($5, CURRENT_TIMESTAMP),$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
     RETURNING *`,
    [
      tenant_id,
      type,
      subject,
      description,
      occurred_at || null,
      duration_minutes || null,
      lead_id || null,
      contact_id || null,
      customer_id || null,
      deal_id || null,
      ticket_id || null,
      user_id,
      call_direction || null,
      call_outcome || null,
      next_follow_up || null,
    ]
  );

  // Note: We don't call auditLogger here because this is often called within a larger transaction 
  // where the main record (lead/deal) creation is already being audited.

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

const sendEmailActivity = async (req, res, next) => {
  try {
    const { to, subject, body, lead_id, contact_id, customer_id } = req.body;
    const { tenant_id, id: user_id } = req.user;

    // Send email using dynamic mailer
    await sendDynamicEmail({
      tenant_id,
      to,
      subject,
      html: body
    });

    // Log the activity
    const activityResult = await pool.query(
      `INSERT INTO activities 
       (tenant_id, type, subject, description, occurred_at, 
        lead_id, contact_id, customer_id, created_by)
       VALUES ($1, 'Email', $2, $3, CURRENT_TIMESTAMP, $4, $5, $6, $7) RETURNING *`,
      [tenant_id, subject, body, lead_id || null, contact_id || null, customer_id || null, user_id]
    );

    const activity = activityResult.rows[0];

    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'activities',
      entity_id: activity.id,
      new_values: activity
    });

    return res.status(200).json({
      success: true,
      message: 'Email sent successfully',
      data: activity
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  logActivity,
  createActivity,
  getActivitiesByLead,
  updateActivity,
  deleteActivity,
  sendEmailActivity
};
