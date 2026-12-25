const pool = require('../config/db');

async function generateCode(table, column, prefix, padLength = 4) {
  const [rows] = await pool.query(`SELECT COUNT(*) AS cnt FROM ${table}`);
  const nextNum = (rows[0]?.cnt || 0) + 1;
  return `${prefix}-${String(nextNum).padStart(padLength, '0')}`;
}

module.exports = { generateCode };
