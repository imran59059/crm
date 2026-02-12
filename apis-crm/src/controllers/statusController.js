const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');

const getLeadStatuses = async (req, res, next) => {
    try {
        const { tenant_id } = req.user;

        const result = await pool.query(
            `SELECT 
                ls.*, 
                lso.is_active as override_active,
                lso.custom_label,
                lso.custom_color
             FROM lead_statuses ls
             LEFT JOIN lead_status_overrides lso ON ls.id = lso.status_id AND lso.tenant_id = $1
             WHERE ls.tenant_id = $1 OR ls.tenant_id IS NULL 
             ORDER BY ls.order_index ASC`,
            [tenant_id]
        );

        // Map overrides and determine active status
        const data = result.rows.map(row => ({
            id: row.id,
            tenant_id: row.tenant_id,
            label: row.custom_label || row.label,
            value: row.value,
            color: row.custom_color || row.color,
            category: row.status_category,
            order_index: row.order_index,
            is_active: row.tenant_id === null ? (row.override_active !== false) : row.is_active,
            is_global: row.tenant_id === null,
            original_label: row.label,
            original_color: row.color
        }));

        res.json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const createLeadStatus = async (req, res, next) => {
    try {
        const { tenant_id, id: user_id } = req.user;
        const { label, color, order_index, category } = req.body;
        const value = label.toLowerCase().replace(/[^a-z0-9]/g, '_');

        const result = await pool.query(
            `INSERT INTO lead_statuses (tenant_id, label, value, color, order_index, status_category)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [tenant_id, label, value, color, order_index || 0, category || 'OPEN']
        );

        await auditLogger({
            tenant_id,
            user_id,
            action: 'CREATE',
            entity_table: 'lead_statuses',
            entity_id: result.rows[0].id,
            new_values: result.rows[0]
        });

        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(400).json({ success: false, message: 'Status with this label already exists' });
        }
        next(error);
    }
};

const updateLeadStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id, id: user_id } = req.user;
        const { label, color, order_index, is_active, category } = req.body;

        // Check if it's a tenant status or global status
        const statusRes = await pool.query('SELECT * FROM lead_statuses WHERE id = $1', [id]);
        if (statusRes.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Status not found' });
        }

        const status = statusRes.rows[0];

        if (status.tenant_id === null) {
            // It's a global status, update or create override
            await pool.query(
                `INSERT INTO lead_status_overrides (tenant_id, status_id, is_active, custom_label, custom_color)
                 VALUES ($1, $2, $3, $4, $5)
                 ON CONFLICT (tenant_id, status_id) 
                 DO UPDATE SET 
                    is_active = EXCLUDED.is_active, 
                    custom_label = EXCLUDED.custom_label, 
                    custom_color = EXCLUDED.custom_color, 
                    updated_at = CURRENT_TIMESTAMP`,
                [tenant_id, id, is_active !== undefined ? is_active : true, label, color]
            );

            await auditLogger({
                tenant_id,
                user_id,
                action: 'UPDATE',
                entity_table: 'lead_status_overrides',
                entity_id: id,
                new_values: { is_active, custom_label: label, custom_color: color }
            });
        } else if (status.tenant_id === tenant_id) {
            // It's a tenant-specific status, update directly
            const result = await pool.query(
                `UPDATE lead_statuses SET 
                    label = COALESCE($1, label), 
                    color = COALESCE($2, color), 
                    order_index = COALESCE($3, order_index),
                    is_active = COALESCE($4, is_active),
                    status_category = COALESCE($5, status_category),
                    updated_at = CURRENT_TIMESTAMP
                 WHERE id = $6 AND tenant_id = $7
                 RETURNING *`,
                [label, color, order_index, is_active, category, id, tenant_id]
            );

            await auditLogger({
                tenant_id,
                user_id,
                action: 'UPDATE',
                entity_table: 'lead_statuses',
                entity_id: id,
                old_values: status,
                new_values: result.rows[0]
            });
        } else {
            return res.status(403).json({ success: false, message: 'Unauthorized' });
        }

        res.json({ success: true, message: 'Status updated successfully' });
    } catch (error) {
        next(error);
    }
};

const deleteLeadStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id, id: user_id } = req.user;

        const statusRes = await pool.query('SELECT * FROM lead_statuses WHERE id = $1', [id]);
        if (statusRes.rows.length === 0) return res.status(404).json({ success: false, message: 'Status not found' });

        const status = statusRes.rows[0];

        if (status.tenant_id === null) {
            // Can't delete global status, but can hide it via override
            await pool.query(
                `INSERT INTO lead_status_overrides (tenant_id, status_id, is_active)
                 VALUES ($1, $2, false)
                 ON CONFLICT (tenant_id, status_id) 
                 DO UPDATE SET is_active = false, updated_at = CURRENT_TIMESTAMP`,
                [tenant_id, id]
            );

            await auditLogger({
                tenant_id,
                user_id,
                action: 'UPDATE',
                entity_table: 'lead_status_overrides',
                entity_id: id,
                new_values: { is_active: false, reason: 'Hide global status' }
            });
        } else if (status.tenant_id === tenant_id) {
            await pool.query('DELETE FROM lead_statuses WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);

            await auditLogger({
                tenant_id,
                user_id,
                action: 'DELETE',
                entity_table: 'lead_statuses',
                entity_id: id,
                old_values: status
            });
        } else {
            return res.status(403).json({ success: false, message: 'Unauthorized' });
        }

        res.json({ success: true, message: 'Status removed successfully' });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getLeadStatuses,
    createLeadStatus,
    updateLeadStatus,
    deleteLeadStatus
};
