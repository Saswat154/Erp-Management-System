const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function createSuperAdmin() {
  const name = process.argv[2] || 'Super Admin';
  const email = process.argv[3] || 'admin@nexoraerp.local';
  const password = process.argv[4] || 'Admin@123456';

  const [roles] = await pool.query('SELECT id FROM roles WHERE name = ?', ['Super Admin']);
  if (roles.length === 0) {
    throw new Error('Super Admin role not found. Run setupDb.js first.');
  }
  const roleId = roles[0].id;

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    console.log(`User with email ${email} already exists (id=${existing[0].id}). Skipping.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash, role_id, is_active) VALUES (?, ?, ?, ?, TRUE)',
    [name, email, passwordHash, roleId]
  );

  console.log(`Super Admin created successfully! ID: ${result.insertId}, Email: ${email}`);
}

createSuperAdmin()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Failed to create Super Admin:', err.message);
    process.exit(1);
  });
