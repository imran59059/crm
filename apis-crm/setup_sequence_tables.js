const pool = require('./src/config/database');

const setupSequenceTables = async () => {
    try {
        // 1. Email Sequences Table
        await pool.query(`
      CREATE TABLE IF NOT EXISTS email_sequences (
        id SERIAL PRIMARY KEY,
        tenant_id INTEGER NOT NULL,
        name VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'draft', -- draft, active, paused
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
        console.log('✅ email_sequences table created');

        // 2. Sequence Steps Table
        await pool.query(`
      CREATE TABLE IF NOT EXISTS sequence_steps (
        id SERIAL PRIMARY KEY,
        sequence_id INTEGER REFERENCES email_sequences(id) ON DELETE CASCADE,
        step_type VARCHAR(50) NOT NULL, -- email, delay, condition
        order_index INTEGER NOT NULL,
        subject VARCHAR(255),
        body TEXT,
        delay_days INTEGER DEFAULT 0,
        delay_hours INTEGER DEFAULT 0,
        condition_type VARCHAR(50), -- opened, clicked, replied
        condition_value VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
        console.log('✅ sequence_steps table created');

        // 3. Sequence Enrollments Table
        await pool.query(`
      CREATE TABLE IF NOT EXISTS sequence_enrollments (
        id SERIAL PRIMARY KEY,
        tenant_id INTEGER NOT NULL,
        sequence_id INTEGER REFERENCES email_sequences(id) ON DELETE CASCADE,
        lead_id INTEGER NOT NULL, -- Could link to leads or contacts table
        current_step_id INTEGER REFERENCES sequence_steps(id),
        status VARCHAR(50) DEFAULT 'enrolled', -- enrolled, active, completed, stopped, failed
        next_run_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(sequence_id, lead_id)
      );
    `);
        console.log('✅ sequence_enrollments table created');

        console.log('🚀 All sequence tables setup successfully');
        process.exit(0);
    } catch (err) {
        console.error('❌ Error setting up sequence tables:', err);
        process.exit(1);
    }
};

setupSequenceTables();
