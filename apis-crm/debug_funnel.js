const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
async function work() {
    try {
        const tenant_id = '88888888-8888-4888-a888-888888888888'; // Sample or check first
        const tRes = await pool.query("SELECT id FROM tenants LIMIT 1");
        const tid = tRes.rows[0].id;

        const stagesRes = await pool.query("SELECT value, label, order_index FROM lead_statuses WHERE tenant_id = $1 OR tenant_id IS NULL ORDER BY order_index ASC", [tid]);
        const stages = stagesRes.rows;

        const leadsRes = await pool.query("SELECT id, status FROM leads WHERE tenant_id = $1", [tid]);
        const leads = leadsRes.rows;

        console.log('Stages:', stages);
        console.log('Total Leads:', leads.length);

        const distribution = {};
        leads.forEach(l => {
            distribution[l.status] = (distribution[l.status] || 0) + 1;
        });
        console.log('Current Distribution:', distribution);

        // Cumulative logic simulation
        const leadMaxOrder = {};
        leads.forEach(l => {
            const s = stages.find(st => st.value === l.status);
            leadMaxOrder[l.id] = s ? s.order_index : 0;
        });

        const funnel = stages.map(s => {
            let count = 0;
            leads.forEach(l => {
                if (leadMaxOrder[l.id] >= s.order_index) count++;
            });
            return { label: s.label, count };
        });

        console.log('Calculated Funnel (Cumulative):', funnel);

    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}
work();
