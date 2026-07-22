// People Data Labs Company Search API Controller
const pool = require('../config/database');
const { deductCredits } = require('./creditController');

exports.searchCompanies = async (req, res, next) => {
  let costToRefund = 0;
  const userId = req.user.id;

  try {
    const { sql, query, size = 10, scroll_token, service_name = 'COMPANY_SEARCH' } = req.body;

    const pdlApiKey = process.env.PDL_API_KEY;
    if (!pdlApiKey) {
      return res.status(400).json({
        success: false,
        message: 'PDL API Key is not configured on the backend server.'
      });
    }

    // Build the request body for PDL API
    // PDL /v5/company/search accepts POST with sql or query (Elasticsearch format)
    const requestBody = {};
    if (sql) {
      let cleanSql = sql.trim();
      if (cleanSql.endsWith(';')) {
        cleanSql = cleanSql.slice(0, -1).trim();
      }
      requestBody.sql = cleanSql;
    } else if (query) {
      requestBody.query = typeof query === 'string' ? JSON.parse(query) : query;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Either sql search string or Elasticsearch query object is required.'
      });
    }

    if (size) requestBody.size = Number(size);
    if (scroll_token) requestBody.scroll_token = scroll_token;

    // Deduct credits before searching if it's an advanced filter
    try {
      await deductCredits(req.user.tenant_id, userId, service_name, 1, `Company Search (Service: ${service_name})`.trim());
      
      const serviceRes = await pool.query('SELECT cost_in_credits FROM service_pricing WHERE service_name = $1', [service_name]);
      if (serviceRes.rows.length > 0) {
        costToRefund = serviceRes.rows[0].cost_in_credits;
      }
    } catch (deductErr) {
      return res.status(402).json({
        success: false,
        message: deductErr.message || 'Insufficient credits for this action.',
      });
    }

    // Call PDL Sandbox API
    const response = await fetch('https://sandbox.api.peopledatalabs.com/v5/company/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': pdlApiKey
      },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    if (!response.ok) {
      // Refund credits
      if (costToRefund > 0 && !req.user.is_platform_admin) {
        await pool.query('UPDATE tenant_credits SET credit_balance = credit_balance + $1 WHERE tenant_id = $2', [costToRefund, req.user.tenant_id]);
        await pool.query('INSERT INTO credit_logs (tenant_id, user_id, amount, transaction_type, description) VALUES ($1, $2, $3, $4, $5)', [req.user.tenant_id, userId, costToRefund, 'REFUND', `Refund for failed company search: ${service_name}`]);
      }

      // PDL Sandbox returns 404 if no records match the query.
      // We should return success: true with empty data instead of treating it as a system failure.
      if (response.status === 404 && (data.error?.message?.includes('No records') || data.message?.includes('No records'))) {
        return res.json({
          success: true,
          data: [],
          total: 0
        });
      }

      const isProviderError = response.status === 402 || response.status === 429;
      return res.status(isProviderError ? 503 : response.status).json({
        success: false,
        message: isProviderError ? 'Data service is currently unavailable. Please try again later.' : 'Error retrieving data from our provider.',
      });
    }

    // Refund credits if there are 0 results? Usually searches cost credits regardless of result.
    // However, if we wanted to refund on 0 results, we'd do it here. But PDL charges for searches anyway, so we keep the deduction.
    return res.json({
      success: true,
      data: data.data || [],
      total: data.total || 0,
      scroll_token: data.scroll_token,
      dataset_version: data.dataset_version
    });
  } catch (error) {
    if (costToRefund > 0 && !req.user.is_platform_admin) {
      await pool.query('UPDATE tenant_credits SET credit_balance = credit_balance + $1 WHERE tenant_id = $2', [costToRefund, req.user.tenant_id]).catch(console.error);
      await pool.query('INSERT INTO credit_logs (tenant_id, user_id, amount, transaction_type, description) VALUES ($1, $2, $3, $4, $5)', [req.user.tenant_id, userId, costToRefund, 'REFUND', `Refund due to error: ${service_name}`]).catch(console.error);
    }
    next(error);
  }
};
