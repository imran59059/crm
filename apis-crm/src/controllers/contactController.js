const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');

// Create Contact List
exports.createContactList = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const { tenant_id, id: user_id } = req.user;

    const result = await pool.query(
      `INSERT INTO contact_lists (tenant_id, name, description, created_by)
       VALUES ($1, $2, $3, $4) RETURNING id, name, description`,
      [tenant_id, name, description, user_id]
    );

    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'contact_lists',
      entity_id: result.rows[0].id,
      new_values: { name },
    });

    return res.status(201).json({
      success: true,
      message: 'Contact list created successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Get all contact lists
exports.getContactLists = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT cl.*, u.first_name, u.last_name,
              (SELECT COUNT(*) FROM contact_list_members WHERE list_id = cl.id) as member_count
       FROM contact_lists cl
       LEFT JOIN users u ON cl.created_by = u.id
       WHERE cl.tenant_id = $1
       ORDER BY cl.created_at DESC`,
      [tenant_id]
    );

    return res.json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};

// Update contact list
exports.updateContactList = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const { tenant_id, id: user_id } = req.user;

    const result = await pool.query(
      `UPDATE contact_lists 
       SET name = COALESCE($1, name), 
           description = COALESCE($2, description)
       WHERE id = $3 AND tenant_id = $4
       RETURNING *`,
      [name, description, id, tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact list not found',
      });
    }

    await auditLogger({
      tenant_id,
      user_id,
      action: 'UPDATE',
      entity_table: 'contact_lists',
      entity_id: id,
      new_values: { name, description },
    });

    return res.json({
      success: true,
      message: 'Contact list updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Delete contact list
exports.deleteContactList = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { tenant_id, id: user_id } = req.user;

    await client.query('BEGIN');

    // Remove members first (if not cascading)
    await client.query('DELETE FROM contact_list_members WHERE list_id = $1', [id]);

    const result = await client.query(
      `DELETE FROM contact_lists WHERE id = $1 AND tenant_id = $2 RETURNING *`,
      [id, tenant_id]
    );

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Contact list not found',
      });
    }

    await client.query('COMMIT');

    await auditLogger({
      tenant_id,
      user_id,
      action: 'DELETE',
      entity_table: 'contact_lists',
      entity_id: id,
      old_values: result.rows[0],
    });

    return res.json({
      success: true,
      message: 'Contact list deleted successfully',
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

// Get Contact Stats
exports.getContactStats = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;

    const totalQuery = pool.query(
      'SELECT COUNT(*) FROM contacts WHERE tenant_id = $1',
      [tenant_id]
    );

    const newQuery = pool.query(
      `SELECT COUNT(*) FROM contacts 
       WHERE tenant_id = $1 
       AND created_at >= NOW() - INTERVAL '30 days'`,
      [tenant_id]
    );

    const [totalResult, newResult] = await Promise.all([totalQuery, newQuery]);

    return res.json({
      success: true,
      data: {
        total_contacts: parseInt(totalResult.rows[0].count),
        new_contacts: parseInt(newResult.rows[0].count)
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get all contacts
exports.getContacts = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;
    const { list_id, search, status, customer_id } = req.query;

    let query = `
      SELECT 
        c.id, 
        c.first_name, 
        c.last_name,
        c.email, 
        c.phone, 
        c.position,
        c.is_vip,
        c.created_at,
        c.updated_at,
        comp.name as customer_name,
        comp.id as customer_id,
        u.first_name || ' ' || u.last_name as owner_name,
        COALESCE(
          (SELECT array_agg(list_id) FROM contact_list_members WHERE contact_id = c.id),
          ARRAY[]::uuid[]
        ) as list_ids
      FROM contacts c
      LEFT JOIN customers comp ON c.customer_id = comp.id
      LEFT JOIN users u ON c.owner_id = u.id
      WHERE c.tenant_id = $1
    `;

    const params = [tenant_id];
    let paramIndex = 2;

    // Filter by customer
    if (customer_id) {
      query += ` AND c.customer_id = $${paramIndex}`;
      params.push(customer_id);
      paramIndex++;
    }

    // Filter by list
    if (list_id) {
      query += ` AND EXISTS (
        SELECT 1 FROM contact_list_members 
        WHERE contact_id = c.id AND list_id = $${paramIndex}
      )`;
      params.push(list_id);
      paramIndex++;
    }

    // Search filter
    if (search) {
      query += ` AND (
        c.first_name ILIKE $${paramIndex} OR 
        c.last_name ILIKE $${paramIndex} OR 
        c.email ILIKE $${paramIndex} OR
        comp.name ILIKE $${paramIndex}
      )`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    query += ` ORDER BY c.created_at DESC`;

    const result = await pool.query(query, params);

    return res.json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};

// Get single contact
exports.getContact = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;
    const { id } = req.params;

    const result = await pool.query(
      `SELECT 
        c.*, 
        comp.name as customer_name,
        comp.id as customer_id,
        u.first_name || ' ' || u.last_name as owner_name,
        COALESCE(
          (SELECT array_agg(list_id) FROM contact_list_members WHERE contact_id = c.id),
          ARRAY[]::uuid[]
        ) as list_ids
      FROM contacts c
      LEFT JOIN customers comp ON c.customer_id = comp.id
      LEFT JOIN users u ON c.owner_id = u.id
      WHERE c.id = $1 AND c.tenant_id = $2`,
      [id, tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found',
      });
    }

    return res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Create contact
exports.createContact = async (req, res, next) => {
  try {
    const { tenant_id, id: user_id } = req.user;
    const {
      first_name,
      last_name,
      email,
      phone,
      position,
      customer_id,
      is_vip,
      list_ids
    } = req.body;

    const result = await pool.query(
      `INSERT INTO contacts (
        tenant_id, first_name, last_name, email, phone, 
        position, customer_id, is_vip, owner_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [tenant_id, first_name, last_name, email, phone, position, customer_id, is_vip || false, user_id]
    );

    const contact = result.rows[0];

    // Add to lists if provided
    if (list_ids && list_ids.length > 0) {
      for (const list_id of list_ids) {
        await pool.query(
          `INSERT INTO contact_list_members (list_id, contact_id) VALUES ($1, $2)`,
          [list_id, contact.id]
        );
      }
    }

    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'contacts',
      entity_id: contact.id,
      new_values: contact,
    });

    return res.status(201).json({
      success: true,
      message: 'Contact created successfully',
      data: contact,
    });
  } catch (error) {
    next(error);
  }
};

// Update contact
exports.updateContact = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { tenant_id, id: user_id } = req.user;
    const { id } = req.params;
    const {
      first_name,
      last_name,
      email,
      phone,
      position,
      customer_id,
      is_vip,
      list_ids,
    } = req.body;

    await client.query('BEGIN');

    // Build dynamic update query for the contact record
    const updates = [];
    const queryParams = [];
    let paramIndex = 1;

    const fields = {
      first_name,
      last_name,
      email,
      phone,
      position,
      customer_id,
      is_vip,
    };

    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) {
        updates.push(`${key} = $${paramIndex}`);
        queryParams.push(value);
        paramIndex++;
      }
    }

    if (updates.length > 0 || list_ids !== undefined) {
      queryParams.push(id, tenant_id);

      // Fetch old values for audit
      const oldContactResult = await client.query('SELECT * FROM contacts WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);

      if (oldContactResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          message: 'Contact not found',
        });
      }

      const oldContact = oldContactResult.rows[0];
      let updatedRecord = oldContact;

      if (updates.length > 0) {
        const query = `
          UPDATE contacts 
          SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
          WHERE id = $${paramIndex} AND tenant_id = $${paramIndex + 1}
          RETURNING *`;

        const result = await client.query(query, queryParams);
        updatedRecord = result.rows[0];
      } else {
        // Just update updated_at if only lists changed
        const result = await client.query(
          'UPDATE contacts SET updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND tenant_id = $2 RETURNING *',
          [id, tenant_id]
        );
        updatedRecord = result.rows[0];
      }

      // Sync lists if provided
      if (list_ids !== undefined) {
        // Remove existing list assignments
        await client.query('DELETE FROM contact_list_members WHERE contact_id = $1', [id]);

        // Add new ones
        if (Array.isArray(list_ids) && list_ids.length > 0) {
          for (const list_id of list_ids) {
            await client.query(
              `INSERT INTO contact_list_members (list_id, contact_id) VALUES ($1, $2)`,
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
        entity_table: 'contacts',
        entity_id: id,
        old_values: oldContact,
        new_values: updatedRecord,
      });

      // Fetch the updated contact with lists
      const updatedContact = await client.query(
        `SELECT 
          c.*, 
          comp.name as customer_name,
          comp.id as customer_id,
          u.first_name || ' ' || u.last_name as owner_name,
          COALESCE(
            (SELECT array_agg(list_id) FROM contact_list_members WHERE contact_id = c.id),
            ARRAY[]::uuid[]
          ) as list_ids
        FROM contacts c
        LEFT JOIN customers comp ON c.customer_id = comp.id
        LEFT JOIN users u ON c.owner_id = u.id
        WHERE c.id = $1`,
        [id]
      );

      return res.json({
        success: true,
        message: 'Contact updated successfully',
        data: updatedContact.rows[0],
      });
    } else {
      await client.query('COMMIT');
      return res.json({ success: true, message: 'No changes provided' });
    }
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

// Delete contact
exports.deleteContact = async (req, res, next) => {
  try {
    const { tenant_id, id: user_id } = req.user;
    const { id } = req.params;

    const result = await pool.query(
      `DELETE FROM contacts WHERE id = $1 AND tenant_id = $2 RETURNING *`,
      [id, tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found',
      });
    }

    await auditLogger({
      tenant_id,
      user_id,
      action: 'DELETE',
      entity_table: 'contacts',
      entity_id: id,
      old_values: result.rows[0],
    });

    return res.json({
      success: true,
      message: 'Contact deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
// Bulk delete contacts
exports.bulkDeleteContacts = async (req, res, next) => {
  try {
    const { contact_ids } = req.body;
    const { tenant_id, id: user_id } = req.user;

    if (!Array.isArray(contact_ids) || contact_ids.length === 0) {
      return res.status(400).json({ success: false, message: 'No contacts selected' });
    }

    // Fetch contacts before deletion for audit log
    const contactsToDelete = await pool.query(
      'SELECT * FROM contacts WHERE id = ANY($1) AND tenant_id = $2',
      [contact_ids, tenant_id]
    );

    const result = await pool.query(
      'DELETE FROM contacts WHERE id = ANY($1) AND tenant_id = $2 RETURNING id',
      [contact_ids, tenant_id]
    );

    // Individual audit logs
    for (const contact of contactsToDelete.rows) {
      await auditLogger({
        tenant_id,
        user_id,
        action: 'DELETE',
        entity_table: 'contacts',
        entity_id: contact.id,
        old_values: contact,
      });
    }

    // Bulk audit log
    await auditLogger({
      tenant_id,
      user_id,
      action: 'BULK_DELETE',
      entity_table: 'contacts',
      new_values: { count: result.rowCount, ids: contact_ids },
    });

    return res.json({
      success: true,
      message: `Successfully deleted ${result.rowCount} contacts`,
    });
  } catch (error) {
    next(error);
  }
};

// Export contacts
exports.exportContacts = async (req, res, next) => {
  try {
    const { tenant_id, id: user_id } = req.user;
    const { format = 'json', customer_id } = req.query;

    let query = 'SELECT * FROM contacts WHERE tenant_id = $1';
    const params = [tenant_id];

    if (customer_id) {
      query += ' AND customer_id = $2';
      params.push(customer_id);
    }

    const result = await pool.query(query, params);

    await auditLogger({
      tenant_id,
      user_id,
      action: 'EXPORT',
      entity_table: 'contacts',
      new_values: {
        format,
        record_count: result.rows.length,
        filters: { customer_id }
      },
    });

    return res.json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};
