const pool = require('./src/config/database');

const seedPricing = async () => {
    try {
        console.log('⏳ Seeding service_pricing table...');

        const query = `
            INSERT INTO service_pricing (service_name, cost_in_credits, is_active) 
            VALUES 
                ('COMPANY_SEARCH', 0, true),
                ('COMPANY_ENRICH', 1, true),
                ('PERSON_SEARCH', 0, true),
                ('ADVANCED_FILTER_SEARCH', 1, true),
                ('UNLOCK_EMAIL', 1, true),
                ('UNLOCK_PHONE', 8, true),
                ('EXPORT_LEAD', 1, true),
                ('ENRICH_BASIC', 1, true),
                ('ENRICH_FULL', 5, true)
            ON CONFLICT (service_name) 
            DO UPDATE SET 
                cost_in_credits = EXCLUDED.cost_in_credits,
                updated_at = CURRENT_TIMESTAMP;
        `;

        await pool.query(query);
        console.log('✅ Service pricing seeded successfully.');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding service pricing:', error);
        process.exit(1);
    }
};

seedPricing();
