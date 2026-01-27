const pool = require('../config/database');

// ========== STEP 7: Add Product ==========
const addProduct = async (req, res, next) => {
  try {
    const { name, sku, description, unit_price, is_active } = req.body;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `INSERT INTO products (tenant_id, name, sku, description, unit_price, is_active)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, name, sku, unit_price`,
      [tenant_id, name, sku, description, unit_price, is_active !== false]
    );

    return res.status(201).json({
      success: true,
      message: 'Product added successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ========== EXPORTS ==========
module.exports = {
  addProduct,
};
