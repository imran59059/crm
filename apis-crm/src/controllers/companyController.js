const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');

// Create Company
exports.createCompany = async (req, res, next) => {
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

    // Check if company already exists
    const existingCompany = await pool.query(
      'SELECT id, name FROM companies WHERE name ILIKE $1 AND tenant_id = $2',
      [name, tenant_id]
    );

    if (existingCompany.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Company with this name already exists',
        data: existingCompany.rows[0],
      });
    }

    const result = await pool.query(
      `INSERT INTO companies 
       (tenant_id, name, industry, employees, website, revenue, address, city, country, owner_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, name, industry, website, city, country, created_at`,
      [tenant_id, name, industry, employees, website, revenue, address, city, country, user_id]
    );

    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'companies',
      entity_id: result.rows[0].id,
      new_values: result.rows[0],
    });

    return res.status(201).json({
      success: true,
      message: 'Company created successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Get all companies
exports.getCompanies = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;
    const { search, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT c.*, u.first_name, u.last_name,
             (SELECT COUNT(*) FROM contacts WHERE company_id = c.id) as contact_count
      FROM companies c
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

// Get single company
exports.getCompanyById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT c.*, u.first_name, u.last_name,
              (SELECT COUNT(*) FROM contacts WHERE company_id = c.id) as contact_count
       FROM companies c
       LEFT JOIN users u ON c.owner_id = u.id
       WHERE c.id = $1 AND c.tenant_id = $2`,
      [id, tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Company not found',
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

// Update Company
exports.updateCompany = async (req, res, next) => {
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

    // Check if company exists
    const existingCompany = await pool.query(
      'SELECT * FROM companies WHERE id = $1 AND tenant_id = $2',
      [id, tenant_id]
    );

    if (existingCompany.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Company not found',
      });
    }

    // Check if name is being changed to an existing name
    if (name && name !== existingCompany.rows[0].name) {
      const nameCheck = await pool.query(
        'SELECT id FROM companies WHERE name ILIKE $1 AND tenant_id = $2 AND id != $3',
        [name, tenant_id, id]
      );

      if (nameCheck.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Company with this name already exists',
        });
      }
    }

    const result = await pool.query(
      `UPDATE companies 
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
      entity_table: 'companies',
      entity_id: id,
      old_values: existingCompany.rows[0],
      new_values: result.rows[0],
    });

    return res.json({
      success: true,
      message: 'Company updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Delete Company
exports.deleteCompany = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id, id: user_id } = req.user;

    // Check if company exists
    const existingCompany = await pool.query(
      'SELECT * FROM companies WHERE id = $1 AND tenant_id = $2',
      [id, tenant_id]
    );

    if (existingCompany.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Company not found',
      });
    }

    // Check if company has contacts
    const contactCount = await pool.query(
      'SELECT COUNT(*) as count FROM contacts WHERE company_id = $1',
      [id]
    );

    if (parseInt(contactCount.rows[0].count) > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete company with existing contacts. Please remove or reassign contacts first.',
      });
    }

    await pool.query(
      'DELETE FROM companies WHERE id = $1 AND tenant_id = $2',
      [id, tenant_id]
    );

    await auditLogger({
      tenant_id,
      user_id,
      action: 'DELETE',
      entity_table: 'companies',
      entity_id: id,
      old_values: existingCompany.rows[0],
    });

    return res.json({
      success: true,
      message: 'Company deleted successfully',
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
       FROM companies 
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
