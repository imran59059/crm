const pool = require('./src/config/database');

async function test() {
    try {
        const res = await pool.query("SELECT slug FROM permissions WHERE slug LIKE '%deal%'");
        console.log("Slugs in DB:", res.rows.map(r => r.slug));
    } catch (e) {
        console.error(e);
    } finally {
        pool.end();
    }
}
test();
