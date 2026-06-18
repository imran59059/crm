const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');

// Create Customer
exports.createCustomer = async (req, res, next) => {
  try {
    const {
      name,
      industry,
      employees,
      website,
      revenue,
      address,
      city,
      country
    } = req.body;
    const { tenant_id, id: user_id } = req.user;

    // Check if customer already exists
    const existingCustomer = await pool.query(
      'SELECT id, name FROM customers WHERE name ILIKE $1 AND tenant_id = $2',
      [name, tenant_id]
    );

    if (existingCustomer.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Customer with this name already exists',
        data: existingCustomer.rows[0],
      });
    }

    const result = await pool.query(
      `INSERT INTO customers 
       (tenant_id, name, industry, employees, website, revenue, address, city, country, owner_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, name, industry, website, city, country, created_at`,
      [tenant_id, name, industry, employees, website, revenue, address, city, country, user_id]
    );

    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'customers',
      entity_id: result.rows[0].id,
      new_values: result.rows[0],
    });

    return res.status(201).json({
      success: true,
      message: 'Customer created successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Get all customers
exports.getCustomers = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;
    const { search, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT c.*, u.first_name, u.last_name,
             (SELECT COUNT(*) FROM contacts WHERE customer_id = c.id) as contact_count
      FROM customers c
      LEFT JOIN users u ON c.owner_id = u.id
      WHERE c.tenant_id = $1
    `;

    const params = [tenant_id];
    let paramIndex = 2;

    if (search) {
      query += ` AND c.name ILIKE $${paramIndex++}`;
      params.push(`%${search}%`);
    }

    query += ` ORDER BY c.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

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

// Get single customer
exports.getCustomerById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT c.*, u.first_name, u.last_name,
              (SELECT COUNT(*) FROM contacts WHERE customer_id = c.id) as contact_count
       FROM customers c
       LEFT JOIN users u ON c.owner_id = u.id
       WHERE c.id = $1 AND c.tenant_id = $2`,
      [id, tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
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

// Update Customer
exports.updateCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      industry,
      employees,
      website,
      revenue,
      address,
      city,
      country
    } = req.body;
    const { tenant_id, id: user_id } = req.user;

    // Check if customer exists
    const existingCustomer = await pool.query(
      'SELECT * FROM customers WHERE id = $1 AND tenant_id = $2',
      [id, tenant_id]
    );

    if (existingCustomer.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    // Check if name is being changed to an existing name
    if (name && name !== existingCustomer.rows[0].name) {
      const nameCheck = await pool.query(
        'SELECT id FROM customers WHERE name ILIKE $1 AND tenant_id = $2 AND id != $3',
        [name, tenant_id, id]
      );

      if (nameCheck.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Customer with this name already exists',
        });
      }
    }

    const result = await pool.query(
      `UPDATE customers 
       SET name = $1, industry = $2, employees = $3, website = $4, 
           revenue = $5, address = $6, city = $7, country = $8, updated_at = CURRENT_TIMESTAMP
       WHERE id = $9 AND tenant_id = $10
       RETURNING *`,
      [name, industry, employees, website, revenue, address, city, country, id, tenant_id]
    );

    await auditLogger({
      tenant_id,
      user_id,
      action: 'UPDATE',
      entity_table: 'customers',
      entity_id: id,
      old_values: existingCustomer.rows[0],
      new_values: result.rows[0],
    });

    return res.json({
      success: true,
      message: 'Customer updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Delete Customer
exports.deleteCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id, id: user_id } = req.user;

    // Check if customer exists
    const existingCustomer = await pool.query(
      'SELECT * FROM customers WHERE id = $1 AND tenant_id = $2',
      [id, tenant_id]
    );

    if (existingCustomer.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    // Check if customer has contacts
    const contactCount = await pool.query(
      'SELECT COUNT(*) as count FROM contacts WHERE customer_id = $1',
      [id]
    );

    if (parseInt(contactCount.rows[0].count) > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete customer with existing contacts. Please remove or reassign contacts first.',
      });
    }

    await pool.query(
      'DELETE FROM customers WHERE id = $1 AND tenant_id = $2',
      [id, tenant_id]
    );

    await auditLogger({
      tenant_id,
      user_id,
      action: 'DELETE',
      entity_table: 'customers',
      entity_id: id,
      old_values: existingCustomer.rows[0],
    });

    return res.json({
      success: true,
      message: 'Customer deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// Get unique industries for a tenant
exports.getIndustries = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT DISTINCT industry 
       FROM customers 
       WHERE tenant_id = $1 AND industry IS NOT NULL AND industry != ''
       ORDER BY industry ASC`,
      [tenant_id]
    );

    return res.json({
      success: true,
      data: result.rows.map(row => row.industry),
    });
  } catch (error) {
    next(error);
  }
};
