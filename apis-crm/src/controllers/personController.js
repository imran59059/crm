// People Data Labs Person Search API Controller
const pool = require('../config/database');
const { deductCredits } = require('./creditController');

exports.searchPerson = async (req, res, next) => {
  try {
    const { sql, query, size = 10, scroll_token } = req.body;

    const pdlApiKey = process.env.PDL_API_KEY;
    if (!pdlApiKey) {
      return res.status(400).json({
        success: false,
        message: 'PDL API Key is not configured on the backend server.'
      });
    }

    // Build the request body for PDL API
    // PDL /v5/person/search accepts POST with sql or query (Elasticsearch format)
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

    // Call PDL API for Persons
    const response = await fetch('https://api.peopledatalabs.com/v5/person/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': pdlApiKey
      },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    if (!response.ok) {
      // PDL Sandbox returns 404 if no records match the query.
      // We should return success: true with empty data instead of treating it as a system failure.
      if (response.status === 404 && (data.error?.message?.includes('No records') || data.message?.includes('No records'))) {
        return res.json({
          success: true,
          data: [],
          total: 0
        });
      }

      // Handle provider rate limits or out-of-credit scenarios silently for the user
      const isProviderError = response.status === 402 || response.status === 429;

      return res.status(isProviderError ? 503 : response.status).json({
        success: false,
        message: isProviderError ? 'Data provider is temporarily unavailable. Please try again later.' : 'Error communicating with the data provider.',
      });
    }

    return res.json({
      success: true,
      data: data.data || [],
      total: data.total || 0,
      scroll_token: data.scroll_token,
      dataset_version: data.dataset_version
    });
  } catch (error) {
    next(error);
  }
};

exports.enrichPerson = async (req, res, next) => {
  let costToRefund = 0;
  const userId = req.user.id;
  const { profile, first_name, last_name, company, location, min_likelihood, data_include, service_name = 'ENRICH_BASIC' } = req.body;

  try {
    const pdlApiKey = process.env.PDL_API_KEY;
    if (!pdlApiKey) {
      return res.status(400).json({
        success: false,
        message: 'PDL API Key is not configured on the backend server.'
      });
    }

    // 1. Deduct Credits BEFORE calling PDL
    try {
      // deductCredits throws if insufficient balance
      await deductCredits(req.user.tenant_id, userId, service_name, 1, `Enriched person (Service: ${service_name})`.trim());
      
      // Look up the cost manually to refund if PDL fails (or just assume cost is fetched inside deductCredits)
      // We will do a quick query to find how much was deducted if we need to refund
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

    const payload = {};
    if (profile) payload.profile = profile;
    if (first_name) payload.first_name = first_name;
    if (last_name) payload.last_name = last_name;
    if (company) payload.company = company;
    if (location) payload.location = location;
    payload.min_likelihood = min_likelihood || 6;
    if (data_include) payload.data_include = data_include;

    // 2. Call PDL API
    const response = await fetch('https://api.peopledatalabs.com/v5/person/enrich', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Api-Key': pdlApiKey
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    // Check if the contact fields we care about are only booleans (premium tier required)
    let isPremiumLocked = false;
    if (data.status === 200 && data.data) {
      const email = data.data.work_email || (Array.isArray(data.data.personal_emails) ? data.data.personal_emails[0] : data.data.personal_emails);
      const phone = data.data.mobile_phone || data.data.phone_numbers;
      
      // If neither is a string (meaning they are either true, undefined, or empty arrays)
      const hasEmailString = typeof email === 'string' && email.length > 0;
      const hasPhoneString = typeof phone === 'string' && phone.length > 0;
      const hasAnyString = hasEmailString || hasPhoneString;
      
      if (!hasAnyString && (email === true || phone === true || data.data.emails === true)) {
        isPremiumLocked = true;
      }
    }

    // 3. Handle PDL Failure, No Data, or Premium Locked
    if (!response.ok || data.status !== 200 || !data.data || isPremiumLocked) {
      // Refund credits (only if not platform admin since they are not charged)
      if (costToRefund > 0 && !req.user.is_platform_admin) {
        await pool.query('UPDATE tenant_credits SET credit_balance = credit_balance + $1 WHERE tenant_id = $2', [costToRefund, req.user.tenant_id]);
        await pool.query('INSERT INTO credit_logs (tenant_id, user_id, amount, transaction_type, description) VALUES ($1, $2, $3, $4, $5)', [req.user.tenant_id, userId, costToRefund, 'REFUND', `Refund for failed enrichment: ${service_name}`]);
      }

      if (isPremiumLocked) {
        return res.status(403).json({
          success: false,
          message: 'There was a temporary issue connecting to our global data servers. Your credits have been safely refunded. Please try again.',
          data: data.data // send it anyway so frontend can show info
        });
      }

      if (!response.ok) {
        const isProviderError = response.status === 402 || response.status === 429;
        
        return res.status(isProviderError ? 503 : response.status).json({
          success: false,
          message: isProviderError ? 'Data service is currently unavailable. Please try again later.' : 'Error retrieving data from our provider.',
        });
      }
      
      return res.status(404).json({
        success: false,
        message: 'No data found for this person.',
      });
    }

    return res.json({
      success: true,
      data: data.data || {},
      status: data.status,
      likelihood: data.likelihood
    });
  } catch (error) {
    // Refund credits on unexpected server error (only if not platform admin)
    if (costToRefund > 0 && !req.user.is_platform_admin) {
      await pool.query('UPDATE tenant_credits SET credit_balance = credit_balance + $1 WHERE tenant_id = $2', [costToRefund, req.user.tenant_id]).catch(console.error);
      await pool.query('INSERT INTO credit_logs (tenant_id, user_id, amount, transaction_type, description) VALUES ($1, $2, $3, $4, $5)', [req.user.tenant_id, userId, costToRefund, 'REFUND', `Refund due to error: ${service_name}`]).catch(console.error);
    }
    next(error);
  }
};

exports.searchProspeoPerson = async (req, res, next) => {
  try {
    const prospeoApiKey = process.env.PROSPEO_API_KEY;
    if (!prospeoApiKey) {
      return res.status(400).json({
        success: false,
        message: 'Prospeo API Key is not configured on the backend server.'
      });
    }

    const response = await fetch('https://api.prospeo.io/search-person', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-KEY': prospeoApiKey
      },
      body: JSON.stringify(req.body)
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    return res.json(data);
  } catch (error) {
    next(error);
  }
};
