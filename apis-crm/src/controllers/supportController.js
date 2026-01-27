const pool = require('../config/database');
const { createActivity } = require('./activityController');

const createTicket = async (req, res, next) => {
  try {
    const { subject, description, priority, contact_id, assigned_to } = req.body;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `INSERT INTO tickets (tenant_id, subject, description, priority, contact_id, assigned_to, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'open') RETURNING id, subject`,
      [tenant_id, subject, description, priority || 'low', contact_id, assigned_to]
    );

    return res.status(201).json({
      success: true,
      message: 'Ticket created successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const updateTicket = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, resolution_note, call_logged, duration_minutes } = req.body;
    const { tenant_id, id: user_id } = req.user;

    const old = await pool.query(
      'SELECT status, contact_id FROM tickets WHERE id = $1 AND tenant_id = $2',
      [id, tenant_id]
    );

    await pool.query(
      `UPDATE tickets
       SET status = COALESCE($1, status),
           description = COALESCE($2, description),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND tenant_id = $4`,
      [status, resolution_note, id, tenant_id]
    );

    if (call_logged) {
      await createActivity({
        tenant_id,
        user_id,
        type: 'Support_Call',
        subject: `Support call for ticket #${id} - status: ${status || old.rows[0].status}`,
        description: resolution_note || 'Support call logged.',
        contact_id: old.rows[0].contact_id,
        duration_minutes: duration_minutes || null,
      });
    }

    return res.json({ success: true, message: 'Ticket updated' });
  } catch (e) { next(e); }
};


module.exports = {
  createTicket,
  updateTicket
};
