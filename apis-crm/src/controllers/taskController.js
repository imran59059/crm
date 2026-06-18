const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');

// ========== GET TASKS ==========
const getTasks = async (req, res, next) => {
    try {
        const { tenant_id } = req.user;
        const { status, priority, limit } = req.query;

        let query = `
      SELECT 
        t.*,
        u.first_name || ' ' || u.last_name as owner_name,
        c.name as customer_name
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      LEFT JOIN customers c ON t.customer_id = c.id
      WHERE t.tenant_id = $1
    `;
        const params = [tenant_id];
        let paramCount = 2;

        if (status) {
            if (status === 'completed') {
                query += ` AND t.status = 'done'`;
            } else if (status === 'pending') {
                query += ` AND t.status = 'todo'`;
            } else {
                query += ` AND t.status = $${paramCount++}`;
                params.push(status);
            }
        }

        if (priority && priority !== 'All') {
            query += ` AND t.priority = $${paramCount++}`;
            params.push(priority);
        }

        query += ` ORDER BY t.due_date ASC`;

        if (limit) {
            query += ` LIMIT $${paramCount++}`;
            params.push(limit);
        }

        const result = await pool.query(query, params);

        // Transform logic to match frontend expectations if needed, 
        // but better to align frontend to API. 
        // Frontend expects: completed: boolean. API has status: 'todo'|'done'.
        const tasks = result.rows.map(row => ({
            ...row,
            completed: row.status === 'done',
            date: row.due_date, // Map due_date to date for frontend
            owner: row.owner_name || 'Unassigned',
            customer: row.customer_name || 'No Customer'
        }));

        return res.json({
            success: true,
            data: tasks,
        });
    } catch (error) {
        next(error);
    }
};

// ========== CREATE TASK ==========
const createTask = async (req, res, next) => {
    try {
        const { title, description, priority, date, assigned_to: req_assigned_to, customer_id: req_customer_id, customer_name } = req.body;

        const { tenant_id, id: user_id } = req.user;

        // Use provided assigned_to or default to current user
        let assigned_to = req_assigned_to || user_id;

        // Use provided customer_id
        let customer_id = req_customer_id || null;

        // If no customer_id but customer_name provided, try to find customer_id
        if (!customer_id && customer_name) {
            const compRes = await pool.query('SELECT id FROM customers WHERE name ILIKE $1 AND tenant_id = $2', [customer_name, tenant_id]);
            if (compRes.rows.length > 0) customer_id = compRes.rows[0].id;
        }

        const result = await pool.query(
            `INSERT INTO tasks (tenant_id, title, description, priority, due_date, status, assigned_to, customer_id, created_by)
       VALUES ($1, $2, $3, $4, $5, 'todo', $6, $7, $8)
       RETURNING *`,
            [tenant_id, title, description, priority, date, assigned_to, customer_id, user_id]
        );

        const match = result.rows[0];

        await auditLogger({
            tenant_id,
            user_id,
            action: 'CREATE',
            entity_table: 'tasks',
            entity_id: match.id,
            new_values: { title, priority }
        });

        return res.status(201).json({
            success: true,
            message: 'Task created successfully',
            data: {
                ...match,
                completed: false, // For frontend
                owner: 'Me', // Temp, since we assigned to self
                customer: customer_name || ''
            }
        });

    } catch (error) {
        next(error);
    }
};

// ========== TOGGLE / UPDATE TASK ==========
const updateTask = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { title, description, priority, date, assigned_to: req_assigned_to, customer_id: req_customer_id, completed } = req.body;
        const { tenant_id, id: user_id } = req.user;

        const oldTask = await pool.query('SELECT * FROM tasks WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);
        if (oldTask.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Task not found' });
        }

        let status = undefined;
        if (completed !== undefined) {
            status = completed ? 'done' : 'todo';
        }

        const result = await pool.query(
            `UPDATE tasks SET 
                title = COALESCE($1, title),
                description = COALESCE($2, description),
                priority = COALESCE($3, priority),
                due_date = COALESCE($4, due_date),
                assigned_to = COALESCE($5, assigned_to),
                customer_id = COALESCE($6, customer_id),
                status = COALESCE($7, status),
                updated_at = CURRENT_TIMESTAMP
             WHERE id = $8 AND tenant_id = $9
             RETURNING *`,
            [title, description, priority, date, req_assigned_to, req_customer_id, status, id, tenant_id]
        );

        await auditLogger({
            tenant_id,
            user_id,
            action: 'UPDATE',
            entity_table: 'tasks',
            entity_id: id,
            old_values: oldTask.rows[0],
            new_values: result.rows[0]
        });

        return res.json({
            success: true,
            message: 'Task updated',
            data: {
                ...result.rows[0],
                completed: result.rows[0].status === 'done'
            }
        });

    } catch (error) {
        next(error);
    }
}

// ========== DELETE TASK ==========
const deleteTask = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id, id: user_id } = req.user;

        const result = await pool.query(
            'DELETE FROM tasks WHERE id = $1 AND tenant_id = $2 RETURNING id',
            [id, tenant_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Task not found' });
        }

        await auditLogger({
            tenant_id,
            user_id,
            action: 'DELETE',
            entity_table: 'tasks',
            entity_id: id,
            old_values: { id }
        });

        return res.json({ success: true, message: 'Task deleted' });

    } catch (error) {
        next(error);
    }
}

module.exports = {
    getTasks,
    createTask,
    updateTask,
    deleteTask
};
