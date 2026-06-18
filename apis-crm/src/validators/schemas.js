const Joi = require('joi');

// ========== Validation Middleware Factory ==========
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => detail.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    next();
  };
};

// ========== VALIDATION SCHEMAS ==========

// STEP 2: Tenant Registration
const registerTenantSchema = Joi.object({
  company_name: Joi.string().min(2).max(255).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

// STEP 3: Login
const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

// STEP 4: Create Role
const createRoleSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  description: Joi.string().allow('').optional(),
  permission_ids: Joi.array().items(Joi.string().uuid()).optional(), // Make it optional
});

// STEP 5: Add User
const addUserSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  first_name: Joi.string().max(100).required(),
  last_name: Joi.string().max(100).optional(),
  role_id: Joi.string().uuid().required(),
});

// STEP 6: Create Pipeline
const createPipelineSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  is_default: Joi.boolean().optional(),
  stages: Joi.array().items(
    Joi.object({
      name: Joi.string().required(),
      win_probability: Joi.number().min(0).max(100).optional(),
      position: Joi.number().integer().required(),
    })
  ).required(),
});

// STEP 7: Add Product
const addProductSchema = Joi.object({
  name: Joi.string().min(2).max(255).required(),
  sku: Joi.string().max(100).optional(),
  description: Joi.string().allow('').optional(),
  unit_price: Joi.number().min(0).required(),
  is_active: Joi.boolean().optional(),
});

// STEP 8: Custom Field
const createCustomFieldSchema = Joi.object({
  module: Joi.string().valid('leads', 'deals', 'contacts', 'customers').required(),
  field_name: Joi.string().min(2).max(100).required(),
  field_label: Joi.string().min(2).max(100).required(),
  field_type: Joi.string().valid('text', 'number', 'date', 'select', 'boolean').required(),
  options: Joi.object().optional(),
  is_required: Joi.boolean().optional(),
});

// STEP 9: Sales Goal
const setSalesGoalSchema = Joi.object({
  user_id: Joi.string().uuid().required(),
  pipeline_id: Joi.string().uuid().optional(),
  goal_amount: Joi.number().min(0).required(),
  period_start: Joi.date().required(),
  period_end: Joi.date().greater(Joi.ref('period_start')).required(),
});

// STEP 10: Create Campaign
const createCampaignSchema = Joi.object({
  name: Joi.string().min(2).max(255).required(),
  type: Joi.string().max(50).optional(),
  budget: Joi.number().min(0).optional(),
  expected_revenue: Joi.number().min(0).optional(),
  start_date: Joi.date().optional(),
  end_date: Joi.date().optional(),
  description: Joi.string().allow('').optional(),
  owner: Joi.string().max(255).optional(),
});

const updateCampaignSchema = Joi.object({
  name: Joi.string().min(2).max(255).optional(),
  type: Joi.string().max(50).optional(),
  budget: Joi.number().min(0).optional(),
  expected_revenue: Joi.number().min(0).optional(),
  start_date: Joi.date().optional(),
  end_date: Joi.date().optional(),
  status: Joi.string().max(50).optional(),
  description: Joi.string().allow('').optional(),
  spent: Joi.number().min(0).optional(),
  reach: Joi.number().integer().min(0).optional(),
  leads_generated: Joi.number().integer().min(0).optional(),
  owner: Joi.string().max(255).optional(),
});

// STEP 11: Create Lead
const createLeadSchema = Joi.object({
  first_name: Joi.string().min(2).max(100).required(),
  last_name: Joi.string().max(100).allow('', null).optional(),
  email: Joi.string().email().allow('', null).optional(),
  phone: Joi.string().max(50).allow('', null).optional(),
  company_name: Joi.string().max(255).allow('', null).optional(),
  source: Joi.string().max(100).allow('', null).optional(),
  job_title: Joi.string().max(255).allow('', null).optional(),
  industry: Joi.string().max(255).allow('', null).optional(),
  company_size: Joi.string().max(50).allow('', null).optional(),
  annual_revenue: Joi.string().max(100).allow('', null).optional(),
  country: Joi.string().max(100).allow('', null).optional(),
  website: Joi.string().max(255).allow('', null).optional(),
  campaign_id: Joi.string().uuid().allow('', null).optional(),
  owner_id: Joi.string().uuid().allow('', null).optional(),
  custom_values: Joi.object().allow(null).optional(),
}).custom((value, helpers) => {
  const hasEmail = value.email && value.email.trim().length > 0;
  const hasPhone = value.phone && value.phone.trim().length > 0;
  
  if (!hasEmail && !hasPhone) {
    return helpers.error('any.required', { label: 'Either email or phone' });
  }
  return value;
});

// Website Lead (Public)
const createPublicLeadSchema = createLeadSchema;

// STEP 12: Convert Lead
const convertLeadSchema = Joi.object({
  create_deal: Joi.boolean().optional(),
  list_id: Joi.string().uuid().optional(),
});

// STEP 13: Create Deal
const createDealSchema = Joi.object({
  title: Joi.string().min(2).max(255).required(),
  amount: Joi.number().min(0).optional(),
  contact_id: Joi.string().uuid().optional(),
  customer_id: Joi.string().uuid().optional(),
  lead_id: Joi.string().uuid().optional(),
  pipeline_id: Joi.string().uuid().required(),
  stage_id: Joi.string().uuid().required(),
  expected_close_date: Joi.date().optional(),
  priority: Joi.string().valid('low', 'medium', 'high').optional(),
});

// STEP 14: Add Deal Product
const addDealProductSchema = Joi.object({
  product_id: Joi.string().uuid().required(),
  quantity: Joi.number().integer().min(1).required(),
  discount_percentage: Joi.number().min(0).max(100).optional(), // Changed
});


// STEP 15: Log Activity
const logActivitySchema = Joi.object({
  type: Joi.string().valid('Call', 'Email', 'Meeting', 'Task', 'Note').required(),
  subject: Joi.string().max(255).optional(),
  description: Joi.string().allow('').optional(),
  occurred_at: Joi.date().optional(),
  duration_minutes: Joi.number().integer().min(0).optional(),
  deal_id: Joi.string().uuid().optional(),
  contact_id: Joi.string().uuid().optional(),
  lead_id: Joi.string().uuid().optional(),
  customer_id: Joi.string().uuid().optional(),
  call_direction: Joi.string().valid('Inbound', 'Outbound').optional(),
  call_outcome: Joi.string().valid('Connected', 'Busy', 'Voicemail', 'Wrong Number', 'Left Message', 'No Answer').optional(),
  next_follow_up: Joi.date().optional(),
});

// STEP 16: Update Deal Stage
const updateDealStageSchema = Joi.object({
  new_stage_id: Joi.string().uuid().required(),
});

// STEP 17: Create Ticket
const createTicketSchema = Joi.object({
  subject: Joi.string().min(2).max(255).required(),
  description: Joi.string().allow('').optional(),
  priority: Joi.string().valid('low', 'medium', 'high', 'urgent').optional(),
  status: Joi.string().valid('open', 'in_progress', 'resolved', 'closed').optional(),
  contact_id: Joi.string().uuid().optional(),
  assigned_to: Joi.string().uuid().optional(),
  category: Joi.string().max(100).optional(),
  source: Joi.string().max(50).optional(),
  product_id: Joi.string().uuid().optional(),
});

// Website Ticket (Public)
const createPublicTicketSchema = Joi.object({
  name: Joi.string().min(2).max(255).required(),
  email: Joi.string().email().required(),
  subject: Joi.string().min(2).max(255).required(),
  description: Joi.string().allow('').optional(),
  category: Joi.string().max(100).optional(),
  priority: Joi.string().valid('low', 'medium', 'high', 'urgent').optional(),
});

// STEP 18: Custom Permission
const customPermissionSchema = Joi.object({
  permission_id: Joi.string().uuid().required(),
  action: Joi.string().valid('GRANT', 'REVOKE').required(),
});

// ========== EXPORTS ==========
module.exports = {
  validate,
  registerTenantSchema,
  loginSchema,
  createRoleSchema,
  addUserSchema,
  createPipelineSchema,
  addProductSchema,
  createCustomFieldSchema,
  setSalesGoalSchema,
  createCampaignSchema,
  updateCampaignSchema,
  createLeadSchema,
  createPublicLeadSchema,
  convertLeadSchema,
  createDealSchema,
  addDealProductSchema,
  logActivitySchema,
  updateDealStageSchema,
  createTicketSchema,
  createPublicTicketSchema,
  customPermissionSchema,
};
