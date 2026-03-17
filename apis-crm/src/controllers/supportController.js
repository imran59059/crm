const pool = require('../config/database');
const { createActivity } = require('./activityController');

const createTicket = async (req, res, next) => {
  try {
    const { subject, description, priority, status, contact_id, assigned_to, category, source, product_id } = req.body;
    const { tenant_id, id: user_id } = req.user;

    const ticket_number = 'TKT-' + Date.now().toString().slice(-6) + Math.floor(Math.random() * 1000);

    const result = await pool.query(
      `INSERT INTO tickets (tenant_id, ticket_number, subject, description, priority, status, contact_id, assigned_to, category, source, product_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id, ticket_number, subject`,
      [tenant_id, ticket_number, subject, description, priority || 'medium', status || 'open', contact_id, assigned_to, category, source || 'Manual', product_id, user_id]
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


const getAllTickets = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT t.*, 
              c.first_name as contact_first_name, 
              c.last_name as contact_last_name, 
              c.email as contact_email
       FROM tickets t
       LEFT JOIN contacts c ON t.contact_id = c.id
       WHERE t.tenant_id = $1
       ORDER BY t.created_at DESC`,
      [tenant_id]
    );

    return res.json({
      success: true,
      count: result.rowCount,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTicket,
  updateTicket,
  getAllTickets
};
