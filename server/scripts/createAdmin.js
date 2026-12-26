const path = require('path');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function createAdmin() {
  const name = process.argv[2] || 'System Super Admin';
  const email = process.argv[3] || 'admin@nexoraerp.local';
  const password = process.argv[4] || 'Admin@123456';

  try {
    const [roles] = await pool.query('SELECT id FROM roles WHERE name = ?', ['Super Admin']);
    if (roles.length === 0) {
      console.error('Super Admin role not found. Run initDb.js first.');
      process.exit(1);
    }

    const roleId = roles[0].id;
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      console.log(`User with email ${email} already exists.`);
      process.exit(0);
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    await pool.query(
      'INSERT INTO users (name, email, password_hash, role_id, is_active) VALUES (?, ?, ?, ?, 1)',
      [name, email, passwordHash, roleId]
    );

    console.log('Initial Super Admin created successfully!');
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log('Please change this password after first login.');
    process.exit(0);
  } catch (err) {
    console.error('Error creating Super Admin:', err.message);
    process.exit(1);
  }
}

createAdmin();
