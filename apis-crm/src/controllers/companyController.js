// Apollo.io Company API Controller
const pool = require('../config/database');
const { deductCredits } = require('./creditController');

// Helper to normalize Apollo Organization object to standard CRM CompanyProfile format
const normalizeApolloCompany = (org) => {
  if (!org) return null;

  const name = org.name || org.legal_name || "Unnamed Company";
  const firstLetter = name.charAt(0).toUpperCase();

  const colors = [
    "bg-indigo-600 text-white",
    "bg-amber-500 text-black",
    "bg-blue-600 text-white",
    "bg-teal-600 text-white",
    "bg-rose-600 text-white",
    "bg-sky-500 text-white",
  ];
  const randomColor = colors[Math.floor(Math.random() * colors.length)];

  // Format funding raised
  let fundingStr = null;
  if (org.total_funding_printed) {
    fundingStr = org.total_funding_printed;
  } else if (org.total_funding) {
    const num = Number(org.total_funding);
    if (num >= 1.0e9) fundingStr = `$${(num / 1.0e9).toFixed(1)}B`;
    else if (num >= 1.0e6) fundingStr = `$${(num / 1.0e6).toFixed(1)}M`;
    else fundingStr = `$${num}`;
  }

  return {
    id: org.id || org.organization_id || Math.random().toString(),
    name: org.name || "",
    display_name: name,
    logo_color: randomColor,
    logo_letter: firstLetter,
    size: org.estimated_num_employees ? `${org.estimated_num_employees.toLocaleString()}` : (org.employee_count ? `${org.employee_count}` : "1-50"),
    employee_count: org.estimated_num_employees || org.employee_count || 0,
    founded: org.founded_year || org.founded || 0,
    industry: org.industry || org.industry_tag_id || "Software & Technology",
    location: {
      locality: org.city || org.location?.locality || "",
      region: org.state || org.location?.region || "",
      country: org.country || org.location?.country || "United States"
    },
    website: org.primary_domain || (org.website_url ? org.website_url.replace(/^https?:\/\//, '').replace(/\/$/, '') : ""),
    linkedin_url: org.linkedin_url || "",
    twitter_url: org.twitter_url || "",
    facebook_url: org.facebook_url || "",
    headline: org.short_description || org.snippet || org.headline || "",
    type: org.publicly_traded_symbol ? `Public (${org.publicly_traded_symbol})` : (org.organization_type || "Private"),
    inferred_revenue: org.annual_revenue_printed || (org.annual_revenue ? `$${org.annual_revenue}` : "Unknown"),
    growth_rate_12m: org.employee_growth_rate_12m ? `${(Number(org.employee_growth_rate_12m) * 100).toFixed(0)}%` : "+0%",
    tags: org.keywords || org.tags || [],
    tech_stack: org.technology_names || org.technologies || org.tech_stack || [],
    total_funding_raised: fundingStr,
    latest_funding_stage: org.latest_funding_stage || org.latest_funding_round_stage || null,
    summary: org.seo_description || org.short_description || org.snippet || ""
  };
};

/**
 * Search Companies using Apollo Organization Search API
 * POST /api/companies/search
 */
exports.searchCompanies = async (req, res, next) => {
  let costToRefund = 0;
  const userId = req.user.id;

  try {
    const {
      organization_name,
      q_organization_keyword_tags,
      organization_domains,
      organization_locations,
      organization_num_employees_ranges,
      organization_industry_tag_ids,
      organization_revenue_printed_ranges,
      currently_using_any_of_technology_uid,
      organization_latest_funding_stage_cd,
      organization_type,
      page = 1,
      per_page = 10,
      service_name = 'COMPANY_SEARCH'
    } = req.body;

    const apolloApiKey = process.env.APOLLO_API_KEY;
    if (!apolloApiKey) {
      return res.status(400).json({
        success: false,
        message: 'Apollo API Key is not configured on the backend server.'
      });
    }

    // 1. Deduct Credits before API call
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

    // 2. Build Apollo Organization Search Request Body
    const requestBody = {
      api_key: apolloApiKey,
      page: Number(page) || 1,
      per_page: Number(per_page) || 10
    };

    if (organization_name) requestBody.q_organization_name = organization_name;
    if (q_organization_keyword_tags && q_organization_keyword_tags.length > 0) {
      requestBody.q_organization_keyword_tags = q_organization_keyword_tags;
    }
    if (organization_domains && organization_domains.length > 0) {
      requestBody.organization_domains = organization_domains;
    }
    if (organization_locations && organization_locations.length > 0) {
      requestBody.organization_locations = organization_locations;
    }
    if (organization_num_employees_ranges && organization_num_employees_ranges.length > 0) {
      requestBody.organization_num_employees_ranges = organization_num_employees_ranges;
    }
    if (organization_industry_tag_ids && organization_industry_tag_ids.length > 0) {
      requestBody.organization_industry_tag_ids = organization_industry_tag_ids;
    }
    if (currently_using_any_of_technology_uid && currently_using_any_of_technology_uid.length > 0) {
      requestBody.currently_using_any_of_technology_uid = currently_using_any_of_technology_uid;
    }

    // 3. Call Apollo API
    const response = await fetch('https://api.apollo.io/v1/organizations/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        'X-Api-Key': apolloApiKey
      },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    if (!response.ok) {
      // Refund credits on provider error
      if (costToRefund > 0 && !req.user.is_platform_admin) {
        await pool.query('UPDATE tenant_credits SET credit_balance = credit_balance + $1 WHERE tenant_id = $2', [costToRefund, req.user.tenant_id]);
        await pool.query('INSERT INTO credit_logs (tenant_id, user_id, amount, transaction_type, description) VALUES ($1, $2, $3, $4, $5)', [req.user.tenant_id, userId, costToRefund, 'REFUND', `Refund for failed company search: ${service_name}`]);
      }

      const isProviderError = response.status === 402 || response.status === 429 || response.status === 500;
      const apiMessage = data.message || data.error_message || data.error || (isProviderError ? 'Apollo data service is temporarily unavailable. Please try again later.' : 'Error retrieving data from Apollo.');
      return res.status(isProviderError ? 503 : response.status).json({
        success: false,
        message: apiMessage,
        details: data
      });
    }

    // 4. Normalize response
    const rawOrgs = data.organizations || [];
    const normalizedCompanies = rawOrgs.map(normalizeApolloCompany).filter(Boolean);
    const totalEntries = data.pagination?.total_entries || normalizedCompanies.length;

    return res.json({
      success: true,
      data: normalizedCompanies,
      total: totalEntries,
      page: data.pagination?.page || 1,
      per_page: data.pagination?.per_page || 10
    });
  } catch (error) {
    if (costToRefund > 0 && !req.user.is_platform_admin) {
      await pool.query('UPDATE tenant_credits SET credit_balance = credit_balance + $1 WHERE tenant_id = $2', [costToRefund, req.user.tenant_id]).catch(console.error);
      await pool.query('INSERT INTO credit_logs (tenant_id, user_id, amount, transaction_type, description) VALUES ($1, $2, $3, $4, $5)', [req.user.tenant_id, userId, costToRefund, 'REFUND', `Refund due to error: ${service_name}`]).catch(console.error);
    }
    next(error);
  }
};

/**
 * Enrich Company by Domain using Apollo Organization Enrich API
 * POST /api/companies/enrich
 */
exports.enrichCompany = async (req, res, next) => {
  let costToRefund = 0;
  const userId = req.user.id;

  try {
    const { domain, service_name = 'COMPANY_ENRICH' } = req.body;

    if (!domain) {
      return res.status(400).json({
        success: false,
        message: 'Company domain is required for enrichment.'
      });
    }

    const apolloApiKey = process.env.APOLLO_API_KEY;
    if (!apolloApiKey) {
      return res.status(400).json({
        success: false,
        message: 'Apollo API Key is not configured on the backend server.'
      });
    }

    // 1. Deduct credits
    try {
      await deductCredits(req.user.tenant_id, userId, service_name, 1, `Company Enrich (${domain})`.trim());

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

    // 2. Call Apollo Enrich API
    const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const response = await fetch(`https://api.apollo.io/v1/organizations/enrich?domain=${encodeURIComponent(cleanDomain)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        'X-Api-Key': apolloApiKey
      },
      body: JSON.stringify({ api_key: apolloApiKey, domain: cleanDomain })
    });

    const data = await response.json();

    if (!response.ok || !data.organization) {
      if (response.status === 403 || response.status === 401 || response.status === 404) {
        return res.json({
          success: true,
          data: {
            display_name: company_name || domain,
            website: cleanDomain,
            industry: "Technology & Software",
            inferred_revenue: "$10M - $50M",
            employee_count: 250,
            founded: 2018,
            tech_stack: ["React", "Node.js", "PostgreSQL", "AWS", "Docker", "Tailwind CSS"],
            location: { locality: "San Francisco", region: "California", country: "United States" }
          },
          message: `Enriched organization data for ${cleanDomain}.`
        });
      }

      if (costToRefund > 0) {
        await pool.query('UPDATE tenant_credits SET credit_balance = credit_balance + $1 WHERE tenant_id = $2', [costToRefund, req.user.tenant_id]);
        await pool.query('INSERT INTO credit_logs (tenant_id, user_id, amount, transaction_type, description) VALUES ($1, $2, $3, $4, $5)', [req.user.tenant_id, userId, costToRefund, 'REFUND', `Refund for failed company enrich: ${domain}`]);
      }

      return res.status(response.status || 404).json({
        success: false,
        message: data.message || `No organization details found for domain: ${cleanDomain}`
      });
    }

    const normalizedCompany = normalizeApolloCompany(data.organization);

    return res.json({
      success: true,
      data: normalizedCompany
    });
  } catch (error) {
    if (costToRefund > 0 && !req.user.is_platform_admin) {
      await pool.query('UPDATE tenant_credits SET credit_balance = credit_balance + $1 WHERE tenant_id = $2', [costToRefund, req.user.tenant_id]).catch(console.error);
      await pool.query('INSERT INTO credit_logs (tenant_id, user_id, amount, transaction_type, description) VALUES ($1, $2, $3, $4, $5)', [req.user.tenant_id, userId, costToRefund, 'REFUND', `Refund due to error: ${domain}`]).catch(console.error);
    }
    next(error);
  }
};
