const pool = require('../config/database');

const createCampaign = async (req, res, next) => {
  try {
    const { name, type, budget, expected_revenue, start_date, end_date } = req.body;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `INSERT INTO campaigns (tenant_id, name, type, budget, expected_revenue, start_date, end_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'planned') RETURNING id, name`,
      [tenant_id, name, type, budget, expected_revenue, start_date, end_date]
    );

    return res.status(201).json({
      success: true,
      message: 'Campaign created successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCampaign,
};
