/**
 * Internal app database — PostgreSQL (Aiven)
 * Stores user profiles and AES-256 encrypted MySQL/PG connection credentials.
 */

const { Pool, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');
neonConfig.webSocketConstructor = ws;
const bcrypt   = require('bcryptjs');
const crypto   = require('crypto');
const fs       = require('fs');
const path     = require('path');
const { app }  = require('electron');

// ── Encryption key (machine-local) ────────────────────────────────────────────
const KEY_PATH = path.join(app.getPath('userData'), 'enc.key');

function getEncKey() {
  if (fs.existsSync(KEY_PATH)) return fs.readFileSync(KEY_PATH);
  const key = crypto.randomBytes(32);
  fs.writeFileSync(KEY_PATH, key);
  return key;
}

let ENC_KEY;

function encrypt(text) {
  if (!text) return '';
  const iv     = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENC_KEY, iv);
  const enc    = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag    = cipher.getAuthTag();
  return [iv.toString('hex'), tag.toString('hex'), enc.toString('hex')].join(':');
}

function decrypt(data) {
  if (!data) return '';
  try {
    const [ivHex, tagHex, encHex] = data.split(':');
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm', ENC_KEY, Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    return decipher.update(Buffer.from(encHex, 'hex')) + decipher.final('utf8');
  } catch { return ''; }
}

// ── PostgreSQL pool ────────────────────────────────────────────────────────────
let pool;

async function initDb() {
  ENC_KEY = getEncKey();

  pool = new Pool({
    connectionString: 'postgresql://neondb_owner:npg_MCdFs1gwxfu3@ep-summer-voice-ac4o90zr.sa-east-1.aws.neon.tech/neondb?sslmode=require',
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  // Test connection
  try {
    const client = await pool.connect();
    client.release();
  } catch (err) {
    throw new Error(
      'No se puede conectar al servidor de autenticación.\n\n' +
      'Verificá tu conexión a internet e intentá de nuevo.\n\n' +
      'Detalle: ' + err.message
    );
  }

  // 1️⃣ Crear tablas primero (si no existen) — luego vienen las migraciones
  await pool.query(`
    CREATE TABLE IF NOT EXISTS mgr_users (
      id           SERIAL PRIMARY KEY,
      email        TEXT UNIQUE NOT NULL DEFAULT '',
      display_name TEXT NOT NULL,
      avatar_color TEXT NOT NULL DEFAULT 'blue',
      pin_hash     TEXT,
      created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS mgr_connections (
      id            SERIAL PRIMARY KEY,
      user_id       INTEGER NOT NULL REFERENCES mgr_users(id) ON DELETE CASCADE,
      name          TEXT NOT NULL,
      color         TEXT NOT NULL DEFAULT 'blue',
      host          TEXT NOT NULL,
      port          INTEGER NOT NULL DEFAULT 3306,
      db_user       TEXT NOT NULL,
      db_password   TEXT,
      database_name TEXT,
      db_type       TEXT NOT NULL DEFAULT 'mysql',
      ssl_ca        TEXT,
      ssl_cert      TEXT,
      ssl_key       TEXT,
      last_used     TIMESTAMPTZ,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      sort_order    INTEGER NOT NULL DEFAULT 0
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS mgr_query_history (
      id            SERIAL PRIMARY KEY,
      user_id       INTEGER NOT NULL REFERENCES mgr_users(id) ON DELETE CASCADE,
      sql_text      TEXT NOT NULL,
      database_name TEXT,
      ok            BOOLEAN NOT NULL,
      elapsed       INTEGER,
      row_count     INTEGER,
      error_msg     TEXT,
      executed_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS mgr_invitations (
      id            SERIAL PRIMARY KEY,
      from_user_id  INTEGER NOT NULL REFERENCES mgr_users(id) ON DELETE CASCADE,
      to_user_id    INTEGER NOT NULL REFERENCES mgr_users(id) ON DELETE CASCADE,
      connection_id INTEGER NOT NULL REFERENCES mgr_connections(id) ON DELETE CASCADE,
      status        TEXT NOT NULL DEFAULT 'pending',
      created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(to_user_id, connection_id)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS mgr_shared_access (
      id            SERIAL PRIMARY KEY,
      user_id       INTEGER NOT NULL REFERENCES mgr_users(id) ON DELETE CASCADE,
      connection_id INTEGER NOT NULL REFERENCES mgr_connections(id) ON DELETE CASCADE,
      granted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(user_id, connection_id)
    )
  `);

  // 2️⃣ Migraciones para DBs existentes (se saltean si las columnas ya están)
  await pool.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='mgr_users' AND column_name='username') AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='mgr_users' AND column_name='email') THEN ALTER TABLE mgr_users RENAME COLUMN username TO email; END IF; END $$`);
  await pool.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='mgr_connections' AND column_name='db_type') THEN ALTER TABLE mgr_connections ADD COLUMN db_type TEXT NOT NULL DEFAULT 'mysql'; END IF; END $$`);
  await pool.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='mgr_connections' AND column_name='ssl_ca') THEN ALTER TABLE mgr_connections ADD COLUMN ssl_ca TEXT; END IF; END $$`);
  await pool.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='mgr_connections' AND column_name='ssl_cert') THEN ALTER TABLE mgr_connections ADD COLUMN ssl_cert TEXT; END IF; END $$`);
  await pool.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='mgr_connections' AND column_name='ssl_key') THEN ALTER TABLE mgr_connections ADD COLUMN ssl_key TEXT; END IF; END $$`);
  await pool.query(`DO $$ BEGIN UPDATE mgr_users SET email = 'temp_' || id || '@migration.local' WHERE email = '' OR email IS NULL; IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'mgr_users_email_key') THEN ALTER TABLE mgr_users ADD CONSTRAINT mgr_users_email_key UNIQUE (email); END IF; END $$`);
}

// ── Serialize row to plain object (safe for Electron IPC) ─────────────────────
const row = (r) => r ? JSON.parse(JSON.stringify(r)) : null;
const rows = (rs) => rs.map(row);

// ── Users ─────────────────────────────────────────────────────────────────────
async function getUsers() {
  const { rows: rs } = await pool.query(`
    SELECT u.*, COUNT(c.id)::int AS conn_count
    FROM mgr_users u
    LEFT JOIN mgr_connections c ON c.user_id = u.id
    GROUP BY u.id
    ORDER BY u.display_name
  `);
  return rows(rs);
}

async function getUserById(id) {
  const { rows: rs } = await pool.query('SELECT * FROM mgr_users WHERE id = $1', [id]);
  return row(rs[0]) || null;
}

async function createUser({ displayName, email, avatarColor, password }) {
  if (!password) throw new Error('La contraseña es obligatoria');
  if (!email) throw new Error('El correo electrónico es obligatorio');
  
  // Verificar si el email ya existe
  const existing = await getUserByEmail(email);
  if (existing) throw new Error('Este correo electrónico ya está registrado');
  
  const passwordHash = bcrypt.hashSync(password, 10);
  const { rows: rs } = await pool.query(`
    INSERT INTO mgr_users (display_name, email, avatar_color, pin_hash)
    VALUES ($1, $2, $3, $4) RETURNING *
  `, [displayName, email, avatarColor || 'blue', passwordHash]);
  return row(rs[0]);
}

async function updateUser({ id, displayName, email, avatarColor, password, removePassword }) {
  const user = await getUserById(id);
  if (!user) return null;
  
  // Si se está cambiando el email, verificar que no exista
  if (email && email !== user.email) {
    const existing = await getUserByEmail(email);
    if (existing && existing.id !== id) {
      throw new Error('Este correo electrónico ya está registrado');
    }
  }
  
  const passwordHash = removePassword ? null : (password ? bcrypt.hashSync(password, 10) : user.pin_hash);
  const { rows: rs } = await pool.query(`
    UPDATE mgr_users
    SET display_name = $1, email = $2, avatar_color = $3, pin_hash = $4
    WHERE id = $5 RETURNING *
  `, [
    displayName ?? user.display_name,
    email       ?? user.email,
    avatarColor ?? user.avatar_color,
    passwordHash,
    id,
  ]);
  return row(rs[0]);
}

async function deleteUser(id) {
  await pool.query('DELETE FROM mgr_users WHERE id = $1', [id]);
}

async function verifyPassword(email, password) {
  const user = await getUserByEmail(email);
  if (!user) return { valid: false, error: 'Usuario no encontrado' };
  if (!user.pin_hash) return { valid: false, error: 'Usuario sin contraseña configurada' };
  const valid = bcrypt.compareSync(password, user.pin_hash);
  return { valid, user: valid ? user : null, error: valid ? null : 'Contraseña incorrecta' };
}

// ── Connections ───────────────────────────────────────────────────────────────
async function getConnections(userId) {
  const { rows: rs } = await pool.query(
    'SELECT * FROM mgr_connections WHERE user_id = $1 ORDER BY sort_order, name',
    [userId]
  );
  return rows(rs).map(r => ({ 
    ...r, 
    db_password: decrypt(r.db_password),
    ssl_ca: r.ssl_ca ? decrypt(r.ssl_ca) : null,
    ssl_cert: r.ssl_cert ? decrypt(r.ssl_cert) : null,
    ssl_key: r.ssl_key ? decrypt(r.ssl_key) : null,
  }));
}

async function getConnectionById(id) {
  const { rows: rs } = await pool.query(
    'SELECT * FROM mgr_connections WHERE id = $1', [id]
  );
  if (!rs[0]) return null;
  const conn = rs[0];
  return { 
    ...row(conn), 
    db_password: decrypt(conn.db_password),
    ssl_ca: conn.ssl_ca ? decrypt(conn.ssl_ca) : null,
    ssl_cert: conn.ssl_cert ? decrypt(conn.ssl_cert) : null,
    ssl_key: conn.ssl_key ? decrypt(conn.ssl_key) : null,
  };
}

async function createConnection(userId, data) {
  const { rows: rs } = await pool.query(`
    INSERT INTO mgr_connections
      (user_id, name, color, host, port, db_user, db_password, database_name, db_type, ssl_ca, ssl_cert, ssl_key, sort_order)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *
  `, [
    userId,
    data.name,
    data.color        || 'blue',
    data.host,
    data.port         || 3306,
    data.dbUser,
    encrypt(data.dbPassword || ''),
    data.databaseName || null,
    data.dbType       || 'mysql',
    data.sslCa        ? encrypt(data.sslCa) : null,
    data.sslCert      ? encrypt(data.sslCert) : null,
    data.sslKey       ? encrypt(data.sslKey) : null,
    data.sortOrder    || 0,
  ]);
  const conn = row(rs[0]);
  return { 
    ...conn, 
    db_password: decrypt(conn.db_password),
    ssl_ca: conn.ssl_ca ? decrypt(conn.ssl_ca) : null,
    ssl_cert: conn.ssl_cert ? decrypt(conn.ssl_cert) : null,
    ssl_key: conn.ssl_key ? decrypt(conn.ssl_key) : null,
  };
}

async function updateConnection(id, data) {
  const conn = await getConnectionById(id);
  if (!conn) return null;
  const { rows: rs } = await pool.query(`
    UPDATE mgr_connections SET
      name          = $1, color     = $2, host        = $3,
      port          = $4, db_user   = $5, db_password = $6,
      database_name = $7, sort_order = $8, db_type = $9,
      ssl_ca = $10, ssl_cert = $11, ssl_key = $12
    WHERE id = $13 RETURNING *
  `, [
    data.name          ?? conn.name,
    data.color         ?? conn.color,
    data.host          ?? conn.host,
    data.port          ?? conn.port,
    data.dbUser        ?? conn.db_user,
    data.dbPassword !== undefined ? encrypt(data.dbPassword) : encrypt(conn.db_password),
    data.databaseName  !== undefined ? (data.databaseName || null) : conn.database_name,
    data.sortOrder     ?? conn.sort_order,
    data.dbType        ?? conn.db_type ?? 'mysql',
    data.sslCa !== undefined ? (data.sslCa ? encrypt(data.sslCa) : null) : conn.ssl_ca,
    data.sslCert !== undefined ? (data.sslCert ? encrypt(data.sslCert) : null) : conn.ssl_cert,
    data.sslKey !== undefined ? (data.sslKey ? encrypt(data.sslKey) : null) : conn.ssl_key,
    id,
  ]);
  const updated = rs[0];
  return { 
    ...row(updated), 
    db_password: decrypt(updated.db_password),
    ssl_ca: updated.ssl_ca ? decrypt(updated.ssl_ca) : null,
    ssl_cert: updated.ssl_cert ? decrypt(updated.ssl_cert) : null,
    ssl_key: updated.ssl_key ? decrypt(updated.ssl_key) : null,
  };
}

async function deleteConnection(id) {
  await pool.query('DELETE FROM mgr_connections WHERE id = $1', [id]);
}

async function touchConnection(id) {
  await pool.query(
    'UPDATE mgr_connections SET last_used = NOW() WHERE id = $1', [id]
  );
}

// ── Query history ─────────────────────────────────────────────────────────────
async function addQueryHistory(userId, { sql, database, ok, elapsed, rowCount, error }) {
  const { rows: rs } = await pool.query(`
    INSERT INTO mgr_query_history (user_id, sql_text, database_name, ok, elapsed, row_count, error_msg)
    VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *
  `, [userId, sql, database || null, ok, elapsed || null, rowCount ?? null, error || null]);
  return row(rs[0]);
}

async function getQueryHistory(userId, limit = 100) {
  const { rows: rs } = await pool.query(
    'SELECT * FROM mgr_query_history WHERE user_id = $1 ORDER BY executed_at DESC LIMIT $2',
    [userId, limit]
  );
  return rows(rs);
}

async function deleteQueryHistoryEntry(userId, id) {
  await pool.query('DELETE FROM mgr_query_history WHERE id = $1 AND user_id = $2', [id, userId]);
}

async function clearQueryHistory(userId) {
  await pool.query('DELETE FROM mgr_query_history WHERE user_id = $1', [userId]);
}

// ── Invitations & sharing ─────────────────────────────────────────────────────
async function getUserByEmail(email) {
  const { rows: rs } = await pool.query('SELECT * FROM mgr_users WHERE email = $1', [email]);
  return row(rs[0]) || null;
}

async function sendInvitation(fromUserId, toEmail, connectionId) {
  const toUser = await getUserByEmail(toEmail);
  if (!toUser) return { ok: false, error: 'Usuario no encontrado' };
  if (toUser.id === fromUserId) return { ok: false, error: 'No puedes invitarte a ti mismo' };

  // Check connection belongs to fromUser
  const { rows: connRows } = await pool.query(
    'SELECT id FROM mgr_connections WHERE id = $1 AND user_id = $2', [connectionId, fromUserId]
  );
  if (!connRows[0]) return { ok: false, error: 'Conexión no encontrada' };

  // Check if already has access
  const { rows: access } = await pool.query(
    'SELECT id FROM mgr_shared_access WHERE user_id = $1 AND connection_id = $2', [toUser.id, connectionId]
  );
  if (access[0]) return { ok: false, error: `${toEmail} ya tiene acceso a esta conexión` };

  try {
    const { rows: rs } = await pool.query(`
      INSERT INTO mgr_invitations (from_user_id, to_user_id, connection_id)
      VALUES ($1,$2,$3)
      ON CONFLICT (to_user_id, connection_id) DO UPDATE SET status = 'pending', created_at = NOW()
      RETURNING *
    `, [fromUserId, toUser.id, connectionId]);
    return { ok: true, data: row(rs[0]) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

async function getPendingInvitations(userId) {
  const { rows: rs } = await pool.query(`
    SELECT i.*,
      u.display_name AS from_display_name, u.email AS from_email, u.avatar_color AS from_avatar_color,
      c.name AS conn_name, c.color AS conn_color, c.host, c.port, c.db_user, c.database_name
    FROM mgr_invitations i
    JOIN mgr_users u ON u.id = i.from_user_id
    JOIN mgr_connections c ON c.id = i.connection_id
    WHERE i.to_user_id = $1 AND i.status = 'pending'
    ORDER BY i.created_at DESC
  `, [userId]);
  return rows(rs);
}

async function getSentInvitations(userId) {
  const { rows: rs } = await pool.query(`
    SELECT i.*,
      u.display_name AS to_display_name, u.email AS to_email, u.avatar_color AS to_avatar_color,
      c.name AS conn_name
    FROM mgr_invitations i
    JOIN mgr_users u ON u.id = i.to_user_id
    JOIN mgr_connections c ON c.id = i.connection_id
    WHERE i.from_user_id = $1
    ORDER BY i.created_at DESC
  `, [userId]);
  return rows(rs);
}

async function respondInvitation(invitationId, toUserId, accept) {
  const { rows: rs } = await pool.query(
    `UPDATE mgr_invitations SET status = $1 WHERE id = $2 AND to_user_id = $3 RETURNING *`,
    [accept ? 'accepted' : 'declined', invitationId, toUserId]
  );
  if (!rs[0]) return { ok: false, error: 'Invitación no encontrada' };
  if (accept) {
    await pool.query(`
      INSERT INTO mgr_shared_access (user_id, connection_id)
      VALUES ($1,$2) ON CONFLICT DO NOTHING
    `, [toUserId, rs[0].connection_id]);
  }
  return { ok: true };
}

async function getSharedConnections(userId) {
  const { rows: rs } = await pool.query(`
    SELECT c.*, sa.granted_at,
      ou.display_name AS owner_display_name, ou.email AS owner_email, ou.avatar_color AS owner_avatar_color
    FROM mgr_shared_access sa
    JOIN mgr_connections c ON c.id = sa.connection_id
    JOIN mgr_users ou ON ou.id = c.user_id
    WHERE sa.user_id = $1
    ORDER BY sa.granted_at DESC
  `, [userId]);
  return rows(rs).map(r => ({ 
    ...r, 
    db_password: decrypt(r.db_password),
    ssl_ca: r.ssl_ca ? decrypt(r.ssl_ca) : null,
    ssl_cert: r.ssl_cert ? decrypt(r.ssl_cert) : null,
    ssl_key: r.ssl_key ? decrypt(r.ssl_key) : null,
    shared: true 
  }));
}

async function getConnectionSharedWith(connectionId) {
  const { rows: rs } = await pool.query(`
    SELECT u.id, u.display_name, u.username, u.avatar_color
    FROM mgr_shared_access sa
    JOIN mgr_users u ON u.id = sa.user_id
    WHERE sa.connection_id = $1
  `, [connectionId]);
  return rows(rs);
}

async function revokeAccess(connectionId, targetUserId) {
  await pool.query(
    'DELETE FROM mgr_shared_access WHERE connection_id = $1 AND user_id = $2',
    [connectionId, targetUserId]
  );
  await pool.query(
    `UPDATE mgr_invitations SET status = 'revoked' WHERE connection_id = $1 AND to_user_id = $2`,
    [connectionId, targetUserId]
  );
}

async function cancelInvitation(invitationId, fromUserId) {
  await pool.query(
    'DELETE FROM mgr_invitations WHERE id = $1 AND from_user_id = $2',
    [invitationId, fromUserId]
  );
}

module.exports = {
  initDb,
  getUsers, getUserById, getUserByEmail, createUser, updateUser, deleteUser, verifyPassword,
  getConnections, getConnectionById, createConnection, updateConnection,
  deleteConnection, touchConnection, getConnectionSharedWith,
  addQueryHistory, getQueryHistory, deleteQueryHistoryEntry, clearQueryHistory,
  sendInvitation, getPendingInvitations, getSentInvitations, respondInvitation,
  getSharedConnections, revokeAccess, cancelInvitation,
};
