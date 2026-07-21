// People Data Labs Person Search API Controller
const pool = require('../config/database');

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

      return res.status(response.status).json({
        success: false,
        message: data.error?.message || 'Error communicating with People Data Labs API.',
        error: data.error || data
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
  try {
    const { profile, first_name, last_name, company, location, min_likelihood, data_include } = req.body;
    
    const pdlApiKey = process.env.PDL_API_KEY;
    if (!pdlApiKey) {
      return res.status(400).json({
        success: false,
        message: 'PDL API Key is not configured on the backend server.'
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

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        message: data.error?.message || 'Error communicating with People Data Labs API.',
        error: data.error || data
      });
    }

    return res.json({
      success: true,
      data: data.data || {},
      status: data.status,
      likelihood: data.likelihood
    });
  } catch (error) {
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
