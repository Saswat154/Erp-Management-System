const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function initDb() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8');
    console.log('Running schema.sql...');
    await connection.query(schemaSql);
    console.log('Schema created successfully.');

    const seedSql = fs.readFileSync(path.join(__dirname, '../database/seed.sql'), 'utf8');
    console.log('Running seed.sql...');
    await connection.query(seedSql);
    console.log('Seed data inserted successfully.');
  } finally {
    await connection.end();
  }
}

initDb()
  .then(() => {
    console.log('Database initialization complete.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Database initialization failed:', err.message);
    process.exit(1);
  });
