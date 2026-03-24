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
    const { subject, description, priority, category, status, assigned_to, resolution_note, call_logged, duration_minutes } = req.body;
    const { tenant_id, id: user_id } = req.user;

    const old = await pool.query(
      'SELECT status, contact_id FROM tickets WHERE id = $1 AND tenant_id = $2',
      [id, tenant_id]
    );

    await pool.query(
      `UPDATE tickets
       SET subject = COALESCE($1, subject),
           description = COALESCE($2, description),
           priority = COALESCE($3, priority),
           category = COALESCE($4, category),
           status = COALESCE($5, status),
           assigned_to = COALESCE($6, assigned_to),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND tenant_id = $8`,
      [subject, description, priority, category, status, assigned_to, id, tenant_id]
    );

    if (call_logged || resolution_note) {
      await createActivity({
        tenant_id,
        user_id,
        type: call_logged ? 'Call' : 'Note',
        subject: `Ticket Update: #${id} [${status || old.rows[0].status}]`,
        description: resolution_note || (call_logged ? 'Support call logged.' : 'Status updated.'),
        contact_id: old.rows[0].contact_id,
        ticket_id: id,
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

const getTicketById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT t.*, 
              c.first_name as contact_first_name, 
              c.last_name as contact_last_name, 
              c.email as contact_email,
              c.phone as contact_phone,
              concat(u.first_name, ' ', u.last_name) as assigned_to_name
       FROM tickets t
       LEFT JOIN contacts c ON t.contact_id = c.id
       LEFT JOIN users u ON t.assigned_to = u.id
       WHERE t.id = $1 AND t.tenant_id = $2`,
      [id, tenant_id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    return res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const getTicketActivities = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT a.*, u.first_name || ' ' || u.last_name as creator_name 
       FROM activities a
       LEFT JOIN users u ON a.created_by = u.id
       WHERE a.tenant_id = $1 AND a.ticket_id = $2
       ORDER BY a.created_at DESC`,
      [tenant_id, id]
    );

    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Public Route for Ticket Creation (Website Bridge)
 */
const createPublicTicket = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { tenant_id: tenant_param } = req.params;
    const { name, email, subject, description, category, priority } = req.body;

    // Resolve tenant_id
    const tenantCheck = await client.query(
      'SELECT id FROM tenants WHERE id::text = $1 OR public_api_key::text = $1',
      [tenant_param]
    );

    if (tenantCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Invalid API Key or Tenant ID' });
    }
    const tenant_id = tenantCheck.rows[0].id;

    await client.query('BEGIN');

    // 1. Resolve Contact (by email within tenant)
    let contact_id = null;
    const contactCheck = await client.query(
      'SELECT id FROM contacts WHERE email = $1 AND tenant_id = $2',
      [email.toLowerCase().trim(), tenant_id]
    );

    if (contactCheck.rows.length > 0) {
      contact_id = contactCheck.rows[0].id;
    } else {
      // Create new contact
      const names = name.split(' ');
      const firstName = names[0];
      const lastName = names.length > 1 ? names.slice(1).join(' ') : '';
      
      const newContact = await client.query(
        `INSERT INTO contacts (tenant_id, first_name, last_name, email, source)
         VALUES ($1, $2, $3, $4, 'Public Ticket') RETURNING id`,
        [tenant_id, firstName, lastName, email.toLowerCase().trim()]
      );
      contact_id = newContact.rows[0].id;
    }

    // 2. Create Ticket
    const ticket_number = 'TKT-' + Date.now().toString().slice(-6) + Math.floor(Math.random() * 1000);
    
    const result = await client.query(
      `INSERT INTO tickets (
        tenant_id, subject, description, priority, category, 
        source, contact_id, ticket_number, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'open')
      RETURNING *`,
      [tenant_id, subject, description, priority || 'medium', category || 'General', 'Public API', contact_id, ticket_number]
    );

    const ticket = result.rows[0];

    // 3. Log Initial Activity
    await client.query(
      `INSERT INTO activities (tenant_id, type, subject, description, ticket_id, contact_id)
       VALUES ($1, 'System', 'Ticket Created via Public API', $2, $3, $4)`,
      [tenant_id, `Ticket #${ticket_number} was created by ${name} (${email}).`, ticket.id, contact_id]
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Ticket received successfully',
      ticket_number: ticket.ticket_number,
      ticket_id: ticket.id
    });

  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

const deleteTicket = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { tenant_id } = req.user;

    await client.query('BEGIN');
    await client.query('DELETE FROM activities WHERE ticket_id = $1 AND tenant_id = $2', [id, tenant_id]);
    const result = await client.query(
      'DELETE FROM tickets WHERE id = $1 AND tenant_id = $2 RETURNING id',
      [id, tenant_id]
    );

    if (result.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    await client.query('COMMIT');
    return res.json({ success: true, message: 'Ticket deleted successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

module.exports = {
  createTicket,
  updateTicket,
  getAllTickets,
  getTicketById,
  getTicketActivities,
  createPublicTicket,
  deleteTicket
};
