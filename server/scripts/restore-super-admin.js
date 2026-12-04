const path = require('node:path');
const { createInterface } = require('node:readline/promises');
const { stdin, stdout } = require('node:process');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

async function restoreSuperAdmin() {
  let ssoId = process.argv[2]?.trim();
  if (ssoId) {
    if (process.argv[3] !== `--confirm=${ssoId}`) {
      throw new Error(`Konfirmasi wajib: --confirm=${ssoId}`);
    }
  } else {
    const prompt = createInterface({ input: stdin, output: stdout });
    ssoId = (await prompt.question('SSO ID akun yang akan dipulihkan: ')).trim();

    if (!ssoId) {
      prompt.close();
      throw new Error('SSO ID wajib diisi.');
    }

    const confirmation = await prompt.question(`Ketik RESTORE ${ssoId} untuk melanjutkan: `);
    prompt.close();
    if (confirmation !== `RESTORE ${ssoId}`) {
      throw new Error('Konfirmasi tidak cocok; tidak ada perubahan yang dilakukan.');
    }
  }

  const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'cbijak_db',
    waitForConnections: true,
    connectionLimit: 1,
    connectTimeout: 10000,
  });

  let connection;
  let transactionStarted = false;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [roles] = await connection.query(
      'SELECT id FROM roles WHERE slug = ? FOR UPDATE',
      ['super_admin']
    );
    if (roles.length === 0) {
      throw new Error('Peran Super Admin tidak ditemukan di database.');
    }

    const [currentAdmins] = await connection.query(`
      SELECT COUNT(DISTINCT u.id) AS total
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      WHERE u.role = 'super_admin' OR r.slug = 'super_admin'
    `);
    if (Number(currentAdmins[0].total) > 0) {
      throw new Error('Akun Super Admin masih ada; pemulihan darurat dibatalkan.');
    }

    const [users] = await connection.query(
      'SELECT id FROM users WHERE sso_id = ? FOR UPDATE',
      [ssoId]
    );
    if (users.length === 0) {
      throw new Error('Akun dengan SSO ID tersebut tidak ditemukan.');
    }

    const userId = users[0].id;
    await connection.query(
      'UPDATE users SET role = ? WHERE id = ?',
      ['super_admin', userId]
    );
    await connection.query(`
      INSERT IGNORE INTO user_roles (user_id, role_id)
      SELECT ?, id FROM roles WHERE slug = 'super_admin'
    `, [userId]);
    await connection.query(`
      INSERT IGNORE INTO role_permissions (role_id, perm_key)
      SELECT r.id, p.perm_key
      FROM roles r CROSS JOIN permissions p
      WHERE r.slug = 'super_admin'
    `);

    await connection.commit();
    transactionStarted = false;
    console.log('Akses Super Admin dipulihkan. Kata sandi akun tidak diubah.');
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Gagal membatalkan transaksi pemulihan:', rollbackError.message);
      }
    }
    throw error;
  } finally {
    if (connection) connection.release();
    await pool.end();
  }
}

restoreSuperAdmin().catch((error) => {
  console.error(`Pemulihan gagal: ${error.message}`);
  process.exitCode = 1;
});
