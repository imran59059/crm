const pool = require('./src/config/database');

async function main() {
  try {
    const usersRes = await pool.query('SELECT id, email, first_name, last_name FROM users');
    console.log('--- ALL USERS ---');
    console.log(usersRes.rows);

    const leadCountRes = await pool.query(`
      SELECT owner_id, status, count(*) 
      FROM leads 
      GROUP BY owner_id, status
    `);
    console.log('--- LEAD COUNTS BY OWNER AND STATUS ---');
    console.log(leadCountRes.rows);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}

main();
