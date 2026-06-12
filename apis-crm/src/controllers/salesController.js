const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');
const { createActivity } = require('./activityController');

// ========== STEP 9: Set Sales Goals ==========
const setSalesGoal = async (req, res, next) => {
  try {
    const { user_id, pipeline_id, goal_amount, period_start, period_end } = req.body;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `INSERT INTO sales_goals (tenant_id, user_id, pipeline_id, goal_amount, period_start, period_end)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [tenant_id, user_id, pipeline_id, goal_amount, period_start, period_end]
    );

    return res.status(201).json({
      success: true,
      message: 'Sales goal set successfully',
      data: { goal_id: result.rows[0].id },
    });
  } catch (error) {
    next(error);
  }
};

// ========== STEP 13: Create Deal ==========
const createDeal = async (req, res, next) => {
  try {
    const { title, amount, contact_id, customer_id, pipeline_id, stage_id, expected_close_date, lead_id, priority } = req.body;
    const { tenant_id, id: user_id } = req.user;

    let resolved_customer_id = customer_id;
    let resolved_contact_id = contact_id;

    if (lead_id) {
      // Fetch lead details
      const leadRes = await pool.query(
        'SELECT * FROM leads WHERE id = $1 AND tenant_id = $2 AND deleted_at IS NULL',
        [lead_id, tenant_id]
      );
      if (leadRes.rows.length > 0) {
        const lead = leadRes.rows[0];
        
        // 1. Resolve Customer
        if (lead.company_name) {
          const compCheck = await pool.query(
            'SELECT id FROM customers WHERE name = $1 AND tenant_id = $2',
            [lead.company_name, tenant_id]
          );
          if (compCheck.rows.length > 0) {
            resolved_customer_id = compCheck.rows[0].id;
          } else {
            const compRes = await pool.query(
              `INSERT INTO customers (tenant_id, name, industry, website, owner_id)
               VALUES ($1, $2, $3, $4, $5) RETURNING id`,
              [tenant_id, lead.company_name, lead.industry, lead.website, lead.owner_id || user_id]
            );
            resolved_customer_id = compRes.rows[0].id;
          }
        }

        // 2. Resolve Contact
        if (lead.email) {
          const contactCheck = await pool.query(
            'SELECT id FROM contacts WHERE email = $1 AND tenant_id = $2',
            [lead.email, tenant_id]
          );
          if (contactCheck.rows.length > 0) {
            resolved_contact_id = contactCheck.rows[0].id;
          } else {
            const contactRes = await pool.query(
              `INSERT INTO contacts (tenant_id, first_name, last_name, email, phone, customer_id, owner_id, position)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
              [tenant_id, lead.first_name, lead.last_name, lead.email, lead.phone, resolved_customer_id, lead.owner_id || user_id, lead.job_title]
            );
            resolved_contact_id = contactRes.rows[0].id;
          }
        }
      }
    }

    const result = await pool.query(
      `INSERT INTO deals 
       (tenant_id, title, amount, contact_id, customer_id, pipeline_id, stage_id, owner_id, expected_close_date, status, lead_id, priority)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'open', $10, $11) RETURNING id, title, amount`,
      [tenant_id, title, amount || 0, resolved_contact_id, resolved_customer_id, pipeline_id, stage_id, user_id, expected_close_date, lead_id, priority || 'medium']
    );

    const deal = result.rows[0];

    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'deals',
      entity_id: deal.id,
      new_values: deal,
    });

    await createActivity({
      tenant_id,
      user_id,
      type: 'Note',
      subject: 'Deal created',
      description: `Deal "${deal.title}" created with amount ${deal.amount}.`,
      deal_id: deal.id,
      contact_id: resolved_contact_id,
      customer_id: resolved_customer_id,
    });


    return res.status(201).json({
      success: true,
      message: 'Deal created successfully',
      data: deal,
    });
  } catch (error) {
    next(error);
  }
};

// ========== STEP 14: Add Products to Deal ==========
const addDealProducts = async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { id: deal_id } = req.params;
    const { product_id, quantity, discount } = req.body;
    const { tenant_id, id: user_id } = req.user;

    await client.query('BEGIN');

    // Fetch old deal state
    const oldDealRes = await client.query('SELECT * FROM deals WHERE id = $1 AND tenant_id = $2', [deal_id, tenant_id]);
    if (oldDealRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Deal not found' });
    }
    const oldDeal = oldDealRes.rows[0];

    // Fetch product details
    const productResult = await client.query(
      'SELECT name, unit_price FROM products WHERE id = $1 AND tenant_id = $2',
      [product_id, tenant_id]
    );

    if (productResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const { name: product_name, unit_price } = productResult.rows[0];

    // Insert deal product
    await client.query(
      `INSERT INTO deal_products (deal_id, product_id, quantity, price_at_sale, discount)
       VALUES ($1, $2, $3, $4, $5)`,
      [deal_id, product_id, quantity, unit_price, discount || 0]
    );

    // Update deal total amount
    const totalResult = await client.query(
      `SELECT SUM(total_amount) as total FROM deal_products WHERE deal_id = $1`,
      [deal_id]
    );

    const new_total = totalResult.rows[0].total || 0;

    const updatedDealResult = await client.query(
      'UPDATE deals SET amount = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [new_total, deal_id]
    );

    // Log Activity
    await createActivity({
      tenant_id,
      user_id,
      type: 'Note',
      subject: `Product Added: ${product_name}`,
      description: `Added ${quantity} unit(s) of ${product_name} to deal. Total amount updated to ${new_total}.`,
      deal_id,
      client
    });

    // Audit Log
    await auditLogger({
      tenant_id,
      user_id,
      action: 'UPDATE',
      entity_table: 'deals',
      entity_id: deal_id,
      old_values: { amount: oldDeal.amount },
      new_values: { amount: new_total, added_product: product_name, quantity }
    });

    await client.query('COMMIT');

    return res.status(201).json({
      success: true,
      message: 'Product added to deal',
      data: updatedDealResult.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

// ========== STEP 16: Update Deal Stage ==========
const updateDealStage = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { id: deal_id } = req.params;
    const { new_stage_id } = req.body;
    const { tenant_id, id: user_id } = req.user;

    await client.query('BEGIN');

    const oldDealRes = await client.query(
      'SELECT * FROM deals WHERE id = $1 AND tenant_id = $2',
      [deal_id, tenant_id]
    );

    if (oldDealRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Deal not found' });
    }

    const oldDeal = oldDealRes.rows[0];

    // Ownership check: Only owner, admin, or user with move permissions can update
    const isSuperAdmin = req.user.is_super_admin;

    // Check for permissions in DB
    const permRes = await client.query(
      `SELECT p.slug FROM role_permissions rp
       JOIN permissions p ON rp.permission_id = p.id
       WHERE rp.role_id = $1 AND p.slug IN ('manage_all_deals', 'move_own_deals', 'edit_all_deals', 'edit_deal')
       UNION
       SELECT p.slug FROM user_custom_permissions ucp
       JOIN permissions p ON ucp.permission_id = p.id
       WHERE ucp.user_id = $2 AND ucp.action = 'GRANT' AND p.slug IN ('manage_all_deals', 'move_own_deals', 'edit_all_deals', 'edit_deal')`,
      [req.user.role_id, user_id]
    );

    const userPerms = permRes.rows.map(r => r.slug);
    const canMoveAll = isSuperAdmin || userPerms.includes('manage_all_deals') || userPerms.includes('edit_all_deals');
    const canMoveOwn = userPerms.includes('move_own_deals') || userPerms.includes('edit_deal');

    // Also check if they are an Admin role (fallback)
    const roleRes = await client.query('SELECT name FROM roles WHERE id = $1', [req.user.role_id]);
    const isAdmin = isSuperAdmin || (roleRes.rows.length > 0 && roleRes.rows[0].name === 'Admin');

    const isOwner = oldDeal.owner_id === user_id;

    if (!isAdmin && !canMoveAll && !(canMoveOwn && isOwner)) {
      await client.query('ROLLBACK');
      return res.status(403).json({ success: false, message: 'Permission denied: You do not have permission to move this deal' });
    }

    // Fetch new stage info to check category
    const stageRes = await client.query(
      'SELECT name, stage_category FROM pipeline_stages WHERE id = $1',
      [new_stage_id]
    );

    const newStage = stageRes.rows[0];
    let won_at = oldDeal.won_at;
    let lost_at = oldDeal.lost_at;
    let status = oldDeal.status;

    if (newStage) {
      const category = newStage.stage_category; // 'Open', 'Closed Won', 'Closed Lost'

      if (category === 'Closed Won') {
        won_at = new Date();
        status = 'won';
      } else if (category === 'Closed Lost') {
        lost_at = new Date();
        status = 'lost';
      } else {
        // If it's 'Open'
        status = 'open';
      }
    }

    const updatedResult = await client.query(
      `UPDATE deals 
       SET stage_id = $1, 
           status = $2,
           won_at = $3,
           lost_at = $4,
           updated_at = CURRENT_TIMESTAMP 
       WHERE id = $5 RETURNING *`,
      [new_stage_id, status, won_at, lost_at, deal_id]
    );

    // Record Stage History
    await client.query(
      `INSERT INTO deal_stage_history (tenant_id, deal_id, old_stage_id, new_stage_id, moved_by)
       VALUES ($1, $2, $3, $4, $5)`,
      [tenant_id, deal_id, oldDeal.stage_id, new_stage_id, user_id]
    );

    // Fetch stage names for better audit logging
    const stagesNamesRes = await client.query(
      'SELECT id, name FROM pipeline_stages WHERE id IN ($1, $2)',
      [oldDeal.stage_id, new_stage_id]
    );

    const stageMap = {};
    stagesNamesRes.rows.forEach(s => stageMap[s.id] = s.name);

    await auditLogger({
      tenant_id,
      user_id,
      action: 'UPDATE',
      entity_table: 'deals',
      entity_id: deal_id,
      old_values: { ...oldDeal, stage_name: stageMap[oldDeal.stage_id] || 'Unknown' },
      new_values: { ...updatedResult.rows[0], stage_name: stageMap[new_stage_id] || 'Unknown' },
    });

    await client.query('COMMIT');

    return res.json({
      success: true,
      message: 'Deal stage updated',
      data: updatedResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

// ========== GET ALL DEALS (Kanban View) ==========
const getDeals = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;
    const { pipeline_id } = req.query;

    // Get default pipeline if not specified
    let pipelineFilter = '';
    const params = [tenant_id];
    let paramIndex = 2;

    if (pipeline_id) {
      pipelineFilter = `AND d.pipeline_id = $${paramIndex++}`;
      params.push(pipeline_id);
    }

    // Check for view_all_deals permission
    const viewAllRes = await pool.query(
      `SELECT EXISTS(
        SELECT 1 FROM role_permissions rp
        JOIN permissions p ON rp.permission_id = p.id
        WHERE rp.role_id = $1 AND p.slug = 'view_all_deals'
      ) OR EXISTS(
        SELECT 1 FROM user_custom_permissions ucp
        JOIN permissions p ON ucp.permission_id = p.id
        WHERE ucp.user_id = $2 AND p.slug = 'view_all_deals' AND ucp.action = 'GRANT'
      ) as has_permission`,
      [req.user.role_id, req.user.id]
    );
    const canViewAll = req.user.is_super_admin || viewAllRes.rows[0].has_permission;

    const { owner_id } = req.query;
    let ownerFilter = '';

    if (owner_id && owner_id !== 'all') {
      const ownerIds = owner_id.split(',').map(id => id.trim());

      // If filtering by specific owners, check if all IDs match current user or they have view_all
      const onlySelf = ownerIds.every(id => String(id) === String(req.user.id));
      if (!onlySelf && !canViewAll) {
        // Force filter to own ID if trying to see others without permission
        ownerFilter = `AND d.owner_id = $${paramIndex++}`;
        params.push(req.user.id);
      } else {
        ownerFilter = `AND d.owner_id = ANY($${paramIndex++})`;
        params.push(ownerIds);
      }
    } else if (owner_id === 'all') {
      if (!canViewAll) {
        // Cannot see all without permission, fallback to own
        ownerFilter = `AND d.owner_id = $${paramIndex++}`;
        params.push(req.user.id);
      } else {
        // Can see all, no owner filter needed
        ownerFilter = '';
      }
    } else if (!owner_id) {
      // Default to current user's deals if no owner_id filter is provided
      ownerFilter = `AND d.owner_id = $${paramIndex++}`;
      params.push(req.user.id);
    }

    const result = await pool.query(
      `SELECT 
        d.id, d.title, d.amount, d.currency, d.priority, d.status,
        d.expected_close_date, d.created_at, d.updated_at,
        d.stage_id, d.owner_id, d.lead_id, d.customer_id,
        ps.name as stage_name,
        ps.position as stage_position,
        c.name as customer_name,
        co.first_name || ' ' || co.last_name as contact_name,
        u.first_name || ' ' || u.last_name as owner_name,
        u.avatar as owner_avatar
      FROM deals d
      LEFT JOIN pipeline_stages ps ON d.stage_id = ps.id
      LEFT JOIN customers c ON d.customer_id = c.id
      LEFT JOIN contacts co ON d.contact_id = co.id
      LEFT JOIN users u ON d.owner_id = u.id
      WHERE d.tenant_id = $1 ${pipelineFilter} ${ownerFilter}
      ORDER BY ps.position, d.created_at DESC`,
      params
    );

    // Group deals by stage
    const dealsByStage = {};
    result.rows.forEach(deal => {
      const stageId = deal.stage_id;
      if (!dealsByStage[stageId]) {
        dealsByStage[stageId] = [];
      }
      dealsByStage[stageId].push({
        id: deal.id,
        title: deal.title,
        customer: deal.customer_name || 'No Customer',
        customer_id: deal.customer_id,
        lead_id: deal.lead_id,
        amount: parseFloat(deal.amount) || 0,
        currency: deal.currency,
        owner: deal.owner_name || 'Unassigned',
        owner_id: deal.owner_id,
        avatar: deal.owner_avatar || (deal.owner_name ? deal.owner_name.substring(0, 2).toUpperCase() : 'U'),
        dueDate: deal.expected_close_date || null,
        priority: deal.priority || 'medium',
        status: deal.status,
        stageName: deal.stage_name,
      });
    });

    return res.json({
      success: true,
      data: dealsByStage,
    });
  } catch (error) {
    next(error);
  }
};

// ========== GET SINGLE DEAL ==========
const getDealById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT 
        d.*,
        ps.name as stage_name,
        p.name as pipeline_name,
        c.name as customer_name,
        c.id as customer_id,
        co.first_name || ' ' || co.last_name as contact_name,
        co.id as contact_id,
        u.first_name || ' ' || u.last_name as owner_name,
        u.avatar as owner_avatar
      FROM deals d
      LEFT JOIN pipeline_stages ps ON d.stage_id = ps.id
      LEFT JOIN pipelines p ON d.pipeline_id = p.id
      LEFT JOIN customers c ON d.customer_id = c.id
      LEFT JOIN contacts co ON d.contact_id = co.id
      LEFT JOIN users u ON d.owner_id = u.id
      WHERE d.id = $1 AND d.tenant_id = $2`,
      [id, tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Deal not found' });
    }

    return res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ========== UPDATE DEAL ==========
const updateDeal = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, amount, priority, expected_close_date, contact_id, customer_id, status, loss_reason, owner_id, lead_id } = req.body;
    const { tenant_id, id: user_id } = req.user;

    // Fetch old record first for audit and ownership check
    const oldDealResult = await pool.query('SELECT * FROM deals WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);
    if (oldDealResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Deal not found' });
    }
    const oldDeal = oldDealResult.rows[0];

    // Build dynamic update query
    const updates = [];
    const values = [];
    let paramCount = 1;

    let tryingToAssign = false;
    if (owner_id !== undefined && String(owner_id) !== String(oldDeal.owner_id)) {
      tryingToAssign = true;
      updates.push(`owner_id = $${paramCount++}`);
      values.push(owner_id);
    }

    let resolved_customer_id = customer_id;
    let resolved_contact_id = contact_id;

    if (lead_id !== undefined && String(lead_id) !== String(oldDeal.lead_id)) {
      updates.push(`lead_id = $${paramCount++}`);
      values.push(lead_id);

      if (lead_id) {
        // Fetch lead details and resolve company and contact
        const leadRes = await pool.query(
          'SELECT * FROM leads WHERE id = $1 AND tenant_id = $2 AND deleted_at IS NULL',
          [lead_id, tenant_id]
        );
        if (leadRes.rows.length > 0) {
          const lead = leadRes.rows[0];
          
          // 1. Resolve Customer
          if (lead.company_name) {
            const compCheck = await pool.query(
              'SELECT id FROM customers WHERE name = $1 AND tenant_id = $2',
              [lead.company_name, tenant_id]
            );
            if (compCheck.rows.length > 0) {
              resolved_customer_id = compCheck.rows[0].id;
            } else {
              const compRes = await pool.query(
                `INSERT INTO customers (tenant_id, name, industry, website, owner_id)
                 VALUES ($1, $2, $3, $4, $5) RETURNING id`,
                [tenant_id, lead.company_name, lead.industry, lead.website, lead.owner_id || user_id]
              );
              resolved_customer_id = compRes.rows[0].id;
            }
          }

          // 2. Resolve Contact
          if (lead.email) {
            const contactCheck = await pool.query(
              'SELECT id FROM contacts WHERE email = $1 AND tenant_id = $2',
              [lead.email, tenant_id]
            );
            if (contactCheck.rows.length > 0) {
              resolved_contact_id = contactCheck.rows[0].id;
            } else {
              const contactRes = await pool.query(
                `INSERT INTO contacts (tenant_id, first_name, last_name, email, phone, customer_id, owner_id, position)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
                [tenant_id, lead.first_name, lead.last_name, lead.email, lead.phone, resolved_customer_id, lead.owner_id || user_id, lead.job_title]
              );
              resolved_contact_id = contactRes.rows[0].id;
            }
          }
        }
      }
    }

    if (title !== undefined) {
      updates.push(`title = $${paramCount++}`);
      values.push(title);
    }
    if (amount !== undefined) {
      updates.push(`amount = $${paramCount++}`);
      values.push(amount);
    }
    if (priority !== undefined) {
      updates.push(`priority = $${paramCount++}`);
      values.push(priority);
    }
    if (expected_close_date !== undefined) {
      updates.push(`expected_close_date = $${paramCount++}`);
      values.push(expected_close_date);
    }
    if (contact_id !== undefined) {
      updates.push(`contact_id = $${paramCount++}`);
      values.push(contact_id);
    } else if (resolved_contact_id !== undefined) {
      updates.push(`contact_id = $${paramCount++}`);
      values.push(resolved_contact_id);
    }
    if (customer_id !== undefined) {
      updates.push(`customer_id = $${paramCount++}`);
      values.push(customer_id);
    } else if (resolved_customer_id !== undefined) {
      updates.push(`customer_id = $${paramCount++}`);
      values.push(resolved_customer_id);
    }
    if (status !== undefined) {
      updates.push(`status = $${paramCount++}`);
      values.push(status);

      if (status === 'won') {
        updates.push(`won_at = CURRENT_TIMESTAMP`);
      } else if (status === 'lost') {
        updates.push(`lost_at = CURRENT_TIMESTAMP`);
      }
    }
    if (loss_reason !== undefined) {
      updates.push(`loss_reason = $${paramCount++}`);
      values.push(loss_reason);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id, tenant_id);

    // Ownership check: Only owner, admin, or user with edit permissions can update
    const isSuperAdmin = req.user.is_super_admin;

    // Check for permissions in DB
    const permRes = await pool.query(
      `SELECT p.slug FROM role_permissions rp
       JOIN permissions p ON rp.permission_id = p.id
       WHERE rp.role_id = $1 AND p.slug IN ('edit_all_deals', 'edit_deal', 'assign_all_deals', 'assign_deal')
       UNION
       SELECT p.slug FROM user_custom_permissions ucp
       JOIN permissions p ON ucp.permission_id = p.id
       WHERE ucp.user_id = $2 AND ucp.action = 'GRANT' AND p.slug IN ('edit_all_deals', 'edit_deal', 'assign_all_deals', 'assign_deal')`,
      [req.user.role_id, user_id]
    );

    const userPerms = permRes.rows.map(r => r.slug);

    // Also check if they are an Admin role (fallback)
    const roleRes = await pool.query('SELECT name FROM roles WHERE id = $1', [req.user.role_id]);
    const isAdmin = isSuperAdmin || (roleRes.rows.length > 0 && roleRes.rows[0].name === 'Admin');

    const isOwner = oldDeal.owner_id === user_id;

    // Determine if any fields other than owner_id or updated_at are being changed
    const isUpdatingOtherFields = updates.some(u => !u.startsWith('owner_id') && !u.startsWith('updated_at'));

    // 1. General Edit Check (Only if updating fields other than owner)
    if (isUpdatingOtherFields) {
      const canEditAll = isAdmin || userPerms.includes('edit_all_deals');
      const canEditOwn = userPerms.includes('edit_deal');

      if (!canEditAll && !(canEditOwn && isOwner)) {
        return res.status(403).json({ success: false, message: 'Permission denied: You do not have permission to update this deal fields' });
      }
    }

    // 2. Assign Specific Check (if owner_id is being changed)
    if (tryingToAssign) {
      const canAssignAll = isAdmin || userPerms.includes('assign_all_deals');
      const canAssignOwn = userPerms.includes('assign_deal');

      if (!canAssignAll && !(canAssignOwn && isOwner)) {
        return res.status(403).json({ success: false, message: 'Permission denied: You do not have permission to reassign this deal' });
      }
    }

    const result = await pool.query(
      `UPDATE deals SET ${updates.join(', ')} 
       WHERE id = $${paramCount++} AND tenant_id = $${paramCount++}
       RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Deal not found' });
    }

    await auditLogger({
      tenant_id,
      user_id,
      action: 'UPDATE',
      entity_table: 'deals',
      entity_id: id,
      old_values: oldDeal,
      new_values: result.rows[0],
    });

    return res.json({
      success: true,
      message: 'Deal updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ========== DELETE DEAL ==========
const deleteDeal = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id, id: user_id } = req.user;

    const oldDeal = await pool.query(
      'SELECT * FROM deals WHERE id = $1 AND tenant_id = $2',
      [id, tenant_id]
    );

    if (oldDeal.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Deal not found' });
    }

    const deal = oldDeal.rows[0];

    // Ownership check: Only owner, admin, or user with delete permissions can delete
    const isSuperAdmin = req.user.is_super_admin;

    // Check for permissions in DB
    const permRes = await pool.query(
      `SELECT p.slug FROM role_permissions rp
       JOIN permissions p ON rp.permission_id = p.id
       WHERE rp.role_id = $1 AND p.slug IN ('delete_all_deals', 'delete_deal')
       UNION
       SELECT p.slug FROM user_custom_permissions ucp
       JOIN permissions p ON ucp.permission_id = p.id
       WHERE ucp.user_id = $2 AND ucp.action = 'GRANT' AND p.slug IN ('delete_all_deals', 'delete_deal')`,
      [req.user.role_id, user_id]
    );

    const userPerms = permRes.rows.map(r => r.slug);
    const canDeleteAll = isSuperAdmin || userPerms.includes('delete_all_deals');
    const canDeleteOwn = userPerms.includes('delete_deal');

    // Also check if they are an Admin role (fallback)
    const roleRes = await pool.query('SELECT name FROM roles WHERE id = $1', [req.user.role_id]);
    const isAdmin = isSuperAdmin || (roleRes.rows.length > 0 && roleRes.rows[0].name === 'Admin');

    const isOwner = deal.owner_id === user_id;

    if (!isAdmin && !canDeleteAll && !(canDeleteOwn && isOwner)) {
      return res.status(403).json({ success: false, message: 'Permission denied: You do not have permission to delete this deal' });
    }

    await pool.query(
      'DELETE FROM deals WHERE id = $1 AND tenant_id = $2',
      [id, tenant_id]
    );

    await auditLogger({
      tenant_id,
      user_id,
      action: 'DELETE',
      entity_table: 'deals',
      entity_id: id,
      old_values: deal,
    });

    return res.json({
      success: true,
      message: 'Deal deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// ========== GET PIPELINES WITH STAGES ==========
const getPipelines = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;

    const pipelinesResult = await pool.query(
      `SELECT id, name, is_default, created_at
       FROM pipelines
       WHERE tenant_id = $1
       ORDER BY is_default DESC, created_at ASC`,
      [tenant_id]
    );

    const stagesResult = await pool.query(
      `SELECT id, pipeline_id, name, win_probability, position, stage_category
       FROM pipeline_stages
       WHERE tenant_id = $1
       ORDER BY pipeline_id, position ASC`,
      [tenant_id]
    );

    // Group stages by pipeline
    const pipelines = pipelinesResult.rows.map(pipeline => ({
      ...pipeline,
      stages: stagesResult.rows
        .filter(stage => stage.pipeline_id === pipeline.id)
        .map(stage => ({
          id: stage.id,
          name: stage.name,
          position: stage.position,
          winProbability: stage.win_probability,
          category: stage.stage_category,
        })),
    }));

    return res.json({
      success: true,
      data: pipelines,
    });
  } catch (error) {
    next(error);
  }
};

// ========== CREATE PIPELINE ==========
const createPipeline = async (req, res, next) => {
  try {
    const { name, is_default } = req.body;
    const { tenant_id, id: user_id } = req.user;

    // If setting as default, unset other defaults first
    if (is_default) {
      await pool.query(
        'UPDATE pipelines SET is_default = false WHERE tenant_id = $1',
        [tenant_id]
      );
    }

    const result = await pool.query(
      `INSERT INTO pipelines (tenant_id, name, is_default)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [tenant_id, name, is_default || false]
    );

    // Log in audit trail
    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'pipelines',
      entity_id: result.rows[0].id,
      new_values: { name, is_default: is_default || false }
    });

    return res.status(201).json({
      success: true,
      message: 'Pipeline created successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ========== UPDATE PIPELINE ==========
const updatePipeline = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, is_default } = req.body;
    const { tenant_id, id: user_id } = req.user;

    // If setting as default, unset other defaults first
    if (is_default) {
      await pool.query(
        'UPDATE pipelines SET is_default = false WHERE tenant_id = $1 AND id != $2',
        [tenant_id, id]
      );
    }

    const oldPipeline = await pool.query('SELECT * FROM pipelines WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);

    if (oldPipeline.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pipeline not found'
      });
    }

    const result = await pool.query(
      `UPDATE pipelines 
       SET name = COALESCE($1, name), 
           is_default = COALESCE($2, is_default)
       WHERE id = $3 AND tenant_id = $4
       RETURNING *`,
      [name, is_default, id, tenant_id]
    );

    // Log in audit trail
    await auditLogger({
      tenant_id,
      user_id,
      action: 'UPDATE',
      entity_table: 'pipelines',
      entity_id: id,
      old_values: oldPipeline.rows[0],
      new_values: result.rows[0]
    });

    return res.json({
      success: true,
      message: 'Pipeline updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ========== CREATE PIPELINE STAGE ==========
const createPipelineStage = async (req, res, next) => {
  try {
    const { pipelineId } = req.params;
    const { name, position, win_probability, stage_category } = req.body;
    const { tenant_id, id: user_id } = req.user;

    // Get max position if not provided
    let stagePosition = position;
    if (stagePosition === undefined) {
      const maxPosResult = await pool.query(
        'SELECT COALESCE(MAX(position), -1) + 1 as next_pos FROM pipeline_stages WHERE pipeline_id = $1',
        [pipelineId]
      );
      stagePosition = maxPosResult.rows[0].next_pos;
    }

    const result = await pool.query(
      `INSERT INTO pipeline_stages (tenant_id, pipeline_id, name, position, win_probability, stage_category)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [tenant_id, pipelineId, name, stagePosition, win_probability || 0, stage_category || 'Open']
    );

    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'pipeline_stages',
      entity_id: result.rows[0].id,
      new_values: { name, position: stagePosition },
    });

    return res.status(201).json({
      success: true,
      message: 'Pipeline stage created successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ========== UPDATE PIPELINE STAGE ==========
const updatePipelineStage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, position, win_probability, stage_category } = req.body;
    const { tenant_id, id: user_id } = req.user;

    // Build dynamic update query
    const updates = [];
    const values = [];
    let paramCount = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramCount++}`);
      values.push(name);
    }
    if (position !== undefined) {
      updates.push(`position = $${paramCount++}`);
      values.push(position);
    }
    if (win_probability !== undefined) {
      updates.push(`win_probability = $${paramCount++}`);
      values.push(win_probability);
    }
    if (stage_category !== undefined) {
      updates.push(`stage_category = $${paramCount++}`);
      values.push(stage_category);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    const oldStage = await pool.query('SELECT * FROM pipeline_stages WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);

    if (oldStage.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pipeline stage not found' });
    }

    values.push(id, tenant_id);

    const result = await pool.query(
      `UPDATE pipeline_stages 
       SET ${updates.join(', ')}
       WHERE id = $${paramCount++} AND tenant_id = $${paramCount++}
       RETURNING *`,
      values
    );

    await auditLogger({
      tenant_id,
      user_id,
      action: 'UPDATE',
      entity_table: 'pipeline_stages',
      entity_id: id,
      old_values: oldStage.rows[0],
      new_values: result.rows[0],
    });

    return res.json({
      success: true,
      message: 'Pipeline stage updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ========== DELETE PIPELINE STAGE ==========
const deletePipelineStage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id, id: user_id } = req.user;

    // Check if there are any deals in this stage
    const dealsCheck = await pool.query(
      'SELECT COUNT(*) as count FROM deals WHERE stage_id = $1 AND tenant_id = $2',
      [id, tenant_id]
    );

    if (parseInt(dealsCheck.rows[0].count) > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete stage with existing deals. Please move or delete the deals first.',
      });
    }

    const result = await pool.query(
      'DELETE FROM pipeline_stages WHERE id = $1 AND tenant_id = $2 RETURNING name, pipeline_id',
      [id, tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pipeline stage not found' });
    }

    await auditLogger({
      tenant_id,
      user_id,
      action: 'DELETE',
      entity_table: 'pipeline_stages',
      entity_id: id,
      old_values: { name: result.rows[0].name },
    });

    return res.json({
      success: true,
      message: 'Pipeline stage deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// ========== GET AVAILABLE OWNERS (FOR FILTERS) ==========
const getAvailableOwners = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;

    // Fetch all active users in the tenant
    const result = await pool.query(
      `SELECT id, first_name, last_name, email, avatar 
       FROM users 
       WHERE tenant_id = $1 AND is_active = TRUE
       ORDER BY first_name ASC`,
      [tenant_id]
    );

    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};

// ========== EXPORT DEALS ==========
const exportDeals = async (req, res, next) => {
  try {
    const { tenant_id, id: user_id } = req.user;
    const { format = 'json', pipeline_id } = req.query;

    let query = 'SELECT * FROM deals WHERE tenant_id = $1';
    const params = [tenant_id];

    if (pipeline_id) {
      query += ' AND pipeline_id = $2';
      params.push(pipeline_id);
    }

    const result = await pool.query(query, params);

    await auditLogger({
      tenant_id,
      user_id,
      action: 'EXPORT',
      entity_table: 'deals',
      new_values: {
        format,
        record_count: result.rows.length,
        filters: { pipeline_id }
      },
    });

    return res.json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};

// ========== EXPORTS ==========
module.exports = {
  setSalesGoal,
  createDeal,
  addDealProducts,
  updateDealStage,
  getDeals,
  getDealById,
  updateDeal,
  deleteDeal,
  getPipelines,
  createPipeline,
  updatePipeline,
  createPipelineStage,
  updatePipelineStage,
  deletePipelineStage,
  getAvailableOwners,
  exportDeals,
};
