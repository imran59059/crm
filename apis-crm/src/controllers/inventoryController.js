const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');

// ========== ADD PRODUCT ==========
const addProduct = async (req, res, next) => {
  try {
    const { name, sku, description, unit_price, is_active } = req.body;
    const { tenant_id, id: user_id } = req.user;

    const result = await pool.query(
      `INSERT INTO products (tenant_id, name, sku, description, unit_price, is_active)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [tenant_id, name, sku, description, unit_price, is_active !== false]
    );

    const product = result.rows[0];

    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'products',
      entity_id: product.id,
      new_values: product
    });

    return res.status(201).json({
      success: true,
      message: 'Product added successfully',
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// ========== UPDATE PRODUCT ==========
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, sku, description, unit_price, is_active } = req.body;
    const { tenant_id, id: user_id } = req.user;

    const oldProduct = await pool.query('SELECT * FROM products WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);
    if (oldProduct.rows.length === 0) return res.status(404).json({ success: false, message: 'Product not found' });

    const result = await pool.query(
      `UPDATE products SET 
        name = COALESCE($1, name),
        sku = COALESCE($2, sku),
        description = COALESCE($3, description),
        unit_price = COALESCE($4, unit_price),
        is_active = COALESCE($5, is_active),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 AND tenant_id = $7
       RETURNING *`,
      [name, sku, description, unit_price, is_active, id, tenant_id]
    );

    await auditLogger({
      tenant_id,
      user_id,
      action: 'UPDATE',
      entity_table: 'products',
      entity_id: id,
      old_values: oldProduct.rows[0],
      new_values: result.rows[0]
    });

    return res.json({
      success: true,
      message: 'Product updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

// ========== DELETE PRODUCT ==========
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id, id: user_id } = req.user;

    const oldProduct = await pool.query('SELECT * FROM products WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);
    if (oldProduct.rows.length === 0) return res.status(404).json({ success: false, message: 'Product not found' });

    // Optional: Check if product is linked to deals before deletion
    const dealCheck = await pool.query('SELECT 1 FROM deal_products WHERE product_id = $1 LIMIT 1', [id]);
    if (dealCheck.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'Cannot delete product linked to deals. Deactivate it instead.' });
    }

    await pool.query('DELETE FROM products WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);

    await auditLogger({
      tenant_id,
      user_id,
      action: 'DELETE',
      entity_table: 'products',
      entity_id: id,
      old_values: oldProduct.rows[0]
    });

    return res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// ========== EXPORTS ==========
module.exports = {
  addProduct,
  updateProduct,
  deleteProduct
};
