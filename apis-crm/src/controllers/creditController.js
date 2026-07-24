const pool = require('../config/database');

const creditController = {
  // 1. Get current balance
  async getBalance(req, res, next) {
    try {
      const tenantId = req.user.tenant_id;

      // Ensure tenant_credits row exists, if not, create it with 0 balance
      const query = `
        INSERT INTO tenant_credits (tenant_id, credit_balance) 
        VALUES ($1, 0)
        ON CONFLICT (tenant_id) DO UPDATE 
        SET updated_at = CURRENT_TIMESTAMP
        RETURNING credit_balance;
      `;
      
      const result = await pool.query(query, [tenantId]);
      const balance = result.rows[0].credit_balance;

      res.status(200).json({
        success: true,
        data: {
          balance
        }
      });
    } catch (error) {
      console.error('Error fetching balance:', error);
      next(error);
    }
  },

  // 2. Admin Recharges Credit
  async rechargeCredits(req, res, next) {
    const client = await pool.connect();
    try {
      const { targetTenantId, amount, description } = req.body;
      const adminId = req.user.id; // Admin performing recharge

      if (!targetTenantId || !amount || amount <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid recharge parameters.' });
      }

      await client.query('BEGIN');

      // Add to balance
      const updateQuery = `
        INSERT INTO tenant_credits (tenant_id, credit_balance) 
        VALUES ($1, $2)
        ON CONFLICT (tenant_id) DO UPDATE 
        SET credit_balance = tenant_credits.credit_balance + $2,
            updated_at = CURRENT_TIMESTAMP
        RETURNING credit_balance;
      `;
      const updateResult = await client.query(updateQuery, [targetTenantId, amount]);
      const newBalance = updateResult.rows[0].credit_balance;

      // Log transaction
      const logQuery = `
        INSERT INTO credit_logs (tenant_id, user_id, amount, transaction_type, description)
        VALUES ($1, $2, $3, $4, $5)
      `;
      await client.query(logQuery, [targetTenantId, adminId, amount, 'RECHARGE_BY_ADMIN', description || 'Platform Admin recharged credits']);

      await client.query('COMMIT');

      res.status(200).json({
        success: true,
        message: 'Credits recharged successfully',
        data: { newBalance }
      });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error recharging credits:', error);
      next(error);
    } finally {
      client.release();
    }
  },

  // 3. Helper function to deduct credits internally
  async deductCredits(tenantId, userId, serviceName, quantity = 1, description = null, clientParam = null) {
    const client = clientParam || await pool.connect();
    let manageConnection = !clientParam;

    try {
      if (manageConnection) await client.query('BEGIN');

      // 1. Get Service Cost (or auto-seed default service pricing if not present)
      let serviceRes = await client.query('SELECT cost_in_credits FROM service_pricing WHERE service_name = $1 AND is_active = true', [serviceName]);
      if (serviceRes.rows.length === 0) {
        const defaultCosts = {
          'COMPANY_SEARCH': 0,
          'COMPANY_ENRICH': 1,
          'PERSON_SEARCH': 0,
          'ENRICH_BASIC': 1,
          'ENRICH_FULL': 5
        };
        const defaultCost = defaultCosts[serviceName] !== undefined ? defaultCosts[serviceName] : 1;
        await client.query(
          `INSERT INTO service_pricing (service_name, cost_in_credits, is_active) VALUES ($1, $2, true) ON CONFLICT (service_name) DO NOTHING`,
          [serviceName, defaultCost]
        ).catch(() => null);

        serviceRes = await client.query('SELECT cost_in_credits FROM service_pricing WHERE service_name = $1 AND is_active = true', [serviceName]);
      }

      const unitCost = serviceRes.rows.length > 0 ? serviceRes.rows[0].cost_in_credits : 1;
      const totalCost = unitCost * quantity;

      if (totalCost === 0) {
        if (manageConnection) await client.query('COMMIT');
        return true; // Free service
      }

      // 2. Lock and Check Balance
      const balanceRes = await client.query('SELECT credit_balance FROM tenant_credits WHERE tenant_id = $1 FOR UPDATE', [tenantId]);
      const currentBalance = balanceRes.rows.length > 0 ? balanceRes.rows[0].credit_balance : 0;

      if (currentBalance < totalCost) {
        throw new Error('Insufficient credits');
      }

      // 3. Deduct Balance
      await client.query(
        'UPDATE tenant_credits SET credit_balance = credit_balance - $1, updated_at = CURRENT_TIMESTAMP WHERE tenant_id = $2',
        [totalCost, tenantId]
      );

      // 4. Log Transaction
      await client.query(
        'INSERT INTO credit_logs (tenant_id, user_id, amount, transaction_type, description) VALUES ($1, $2, $3, $4, $5)',
        [tenantId, userId, -totalCost, 'SERVICE_USAGE', description || `Usage of ${serviceName} (x${quantity})`]
      );

      if (manageConnection) await client.query('COMMIT');
      return true;
    } catch (error) {
      if (manageConnection) await client.query('ROLLBACK');
      throw error; // Re-throw to be handled by caller
    } finally {
      if (manageConnection) client.release();
    }
  },

  // 4. Get Exchange Rate
  async getExchangeRate(req, res, next) {
    try {
      const query = `SELECT value FROM credit_settings WHERE key = 'EXCHANGE_RATE'`;
      const result = await pool.query(query);
      
      let rate = 1; // Default
      if (result.rows.length > 0) {
        rate = parseFloat(result.rows[0].value) || 1;
      }

      res.status(200).json({ success: true, data: { rate } });
    } catch (error) {
      console.error('Error fetching exchange rate:', error);
      next(error);
    }
  },

  // 5. Update Exchange Rate
  async updateExchangeRate(req, res, next) {
    try {
      const { rate } = req.body;
      if (!rate || isNaN(rate) || rate <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid rate' });
      }

      const query = `
        INSERT INTO credit_settings (key, value) 
        VALUES ('EXCHANGE_RATE', $1)
        ON CONFLICT (key) DO UPDATE 
        SET value = $1, updated_at = CURRENT_TIMESTAMP
      `;
      await pool.query(query, [String(rate)]);

      res.status(200).json({ success: true, message: 'Exchange rate updated successfully', data: { rate } });
    } catch (error) {
      console.error('Error updating exchange rate:', error);
      next(error);
    }
  },

  // 6. Get Service Pricing
  async getAllServicePricing(req, res, next) {
    try {
      const query = `SELECT id, service_name, cost_in_credits, is_active FROM service_pricing ORDER BY service_name ASC`;
      const result = await pool.query(query);
      res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Error fetching service pricing:', error);
      next(error);
    }
  },

  // 7. Update Service Pricing
  async updateServicePricing(req, res, next) {
    try {
      const { serviceName, costInCredits } = req.body;
      if (!serviceName || typeof costInCredits !== 'number' || costInCredits < 0) {
        return res.status(400).json({ success: false, message: 'Invalid service pricing parameters' });
      }

      const query = `
        UPDATE service_pricing 
        SET cost_in_credits = $1, updated_at = CURRENT_TIMESTAMP
        WHERE service_name = $2
        RETURNING *
      `;
      const result = await pool.query(query, [costInCredits, serviceName]);

      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Service not found' });
      }

      res.status(200).json({ success: true, message: 'Service pricing updated', data: result.rows[0] });
    } catch (error) {
      console.error('Error updating service pricing:', error);
      next(error);
    }
  }
};

module.exports = creditController;
