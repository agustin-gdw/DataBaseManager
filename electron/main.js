const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const mysql = require('mysql2/promise');
const { Pool: PgPool } = require('pg');
const appDb = require('./appdb');
const { initUpdater } = require('./updater');

let mainWindow;
const connections = new Map(); // connectionId -> { pool, type: 'mysql'|'postgres' }

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getConn(id) { return connections.get(id); }

function pgSerializeRow(r) {
  const out = {};
  for (const k of Object.keys(r)) {
    const v = r[k];
    out[k] = v instanceof Date ? v.toISOString() : Buffer.isBuffer(v) ? `0x${v.toString('hex')}` : v;
  }
  return out;
}
function mysqlSerializeRow(r) {
  const out = {};
  for (const k of Object.keys(r)) {
    const v = r[k];
    out[k] = v instanceof Date ? v.toISOString() : Buffer.isBuffer(v) ? `0x${v.toString('hex')}` : v;
  }
  return out;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 600,
    frame: false,
    backgroundColor: '#0f1117',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    icon: path.join(__dirname, '../public/icon.png'),
    titleBarStyle: 'hidden',
    show: false, // No mostrar hasta que esté listo
  });

  // Mostrar cuando esté listo
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged;
  
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../build/index.html'))
      .catch(() => mainWindow.loadFile(path.join(__dirname, 'build/index.html')));
  }

  // Bloquear apertura de ventanas/pestañas externas
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  Menu.setApplicationMenu(null);

  // Inicializar auto-updater
  initUpdater(mainWindow);
}

let dbInitError = null; // guardamos el error para enviárselo al frontend

app.whenReady().then(async () => {
  try {
    if (app.isPackaged) require('./debug.js');
    await appDb.initDb();
    console.log('[appdb] PostgreSQL conectado ✓');
  } catch (err) {
    console.error('[appdb] Error conectando a PostgreSQL:', err.message);
    dbInitError = err.message;
  }
  createWindow();
});

// El frontend pregunta si hubo error al iniciar la BD
ipcMain.handle('app-init-status', () => {
  return dbInitError
    ? { ok: false, error: dbInitError }
    : { ok: true };
});
app.on('window-all-closed', () => app.quit());

// ─── Window controls ────────────────────────────────────────────────────────
ipcMain.handle('app-get-version', () => app.getVersion());
ipcMain.on('window-minimize', () => mainWindow.minimize());
ipcMain.on('window-maximize', () =>
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()
);
ipcMain.on('window-close', () => mainWindow.close());

// ─── Connection management ───────────────────────────────────────────────────
ipcMain.handle('db-connect', async (_, config) => {
  const type = config.dbType || 'mysql';
  try {
    const id = `${type}:${config.host}:${config.port}:${config.user}:${Date.now()}`;
    if (type === 'postgres') {
      const sslConfig = config.ssl ? {
        rejectUnauthorized: false,
        ca: config.sslCa || undefined,
        cert: config.sslCert || undefined,
        key: config.sslKey || undefined,
      } : false;
      
      const pool = new PgPool({
        host: config.host,
        port: config.port || 5432,
        user: config.user,
        password: config.password,
        database: config.database || 'postgres',
        ssl: sslConfig,
        max: 5,
        connectionTimeoutMillis: 30000, // Aumentado a 30 segundos
      });
      const client = await pool.connect();
      client.release();
      connections.set(id, { pool, type: 'postgres' });
    } else {
      const sslConfig = config.ssl ? {
        ca: config.sslCa || undefined,
        cert: config.sslCert || undefined,
        key: config.sslKey || undefined,
        rejectUnauthorized: false,
      } : undefined;
      
      const pool = mysql.createPool({
        host: config.host,
        port: config.port || 3306,
        user: config.user,
        password: config.password,
        database: config.database || undefined,
        ssl: sslConfig,
        waitForConnections: true,
        connectionLimit: 5,
        connectTimeout: 30000, // Aumentado a 30 segundos
      });
      const conn = await pool.getConnection();
      conn.release();
      connections.set(id, { pool, type: 'mysql' });
    }
    return { ok: true, id };
  } catch (err) {
    // Mejorar el mensaje de error
    let errorMsg = err.message;
    if (err.code === 'ETIMEDOUT') {
      errorMsg = `Timeout: No se puede conectar a ${config.host}:${config.port}. Verifica:\n` +
                 `• El servidor está en línea\n` +
                 `• Tu IP está permitida en el firewall\n` +
                 `• El host y puerto son correctos\n` +
                 `• No hay VPN requerida`;
    } else if (err.code === 'ECONNREFUSED') {
      errorMsg = `Conexión rechazada: El servidor en ${config.host}:${config.port} no acepta conexiones.\n` +
                 `Verifica que el servidor esté corriendo.`;
    } else if (err.code === 'ENOTFOUND') {
      errorMsg = `Host no encontrado: No se puede resolver ${config.host}.\n` +
                 `Verifica que el hostname sea correcto.`;
    } else if (err.code === 'ER_ACCESS_DENIED_ERROR' || err.message.includes('Access denied')) {
      errorMsg = `Acceso denegado: Usuario o contraseña incorrectos.`;
    }
    return { ok: false, error: errorMsg, code: err.code };
  }
});

ipcMain.handle('db-disconnect', async (_, id) => {
  const entry = connections.get(id);
  if (entry) {
    await entry.pool.end();
    connections.delete(id);
  }
  return { ok: true };
});

// ─── Schema browsing ─────────────────────────────────────────────────────────
ipcMain.handle('db-get-databases', async (_, id) => {
  const entry = getConn(id);
  if (!entry) return { ok: false, error: 'Not connected' };
  try {
    if (entry.type === 'postgres') {
      const { rows } = await entry.pool.query(
        `SELECT schema_name FROM information_schema.schemata
         WHERE schema_name NOT IN ('pg_catalog','information_schema','pg_toast','pg_temp_1','pg_toast_temp_1')
         ORDER BY schema_name`
      );
      return { ok: true, data: rows.map(r => r.schema_name) };
    } else {
      const [rows] = await entry.pool.query('SHOW DATABASES');
      return { ok: true, data: rows.map(r => Object.values(r)[0]) };
    }
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('db-get-tables', async (_, { id, database }) => {
  const entry = getConn(id);
  if (!entry) return { ok: false, error: 'Not connected' };
  try {
    if (entry.type === 'postgres') {
      const { rows } = await entry.pool.query(
        `SELECT table_name AS name, table_type AS type
         FROM information_schema.tables
         WHERE table_schema = $1 ORDER BY table_name`,
        [database]
      );
      return { ok: true, data: rows.map(r => ({ name: r.name, type: r.type === 'VIEW' ? 'VIEW' : 'BASE TABLE' })) };
    } else {
      const [rows] = await entry.pool.query(`SHOW FULL TABLES FROM \`${database}\``);
      return { ok: true, data: rows.map(r => { const v = Object.values(r); return { name: v[0], type: v[1] }; }) };
    }
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('db-get-columns', async (_, { id, database, table }) => {
  const entry = getConn(id);
  if (!entry) return { ok: false, error: 'Not connected' };
  try {
    if (entry.type === 'postgres') {
      const { rows } = await entry.pool.query(
        `SELECT column_name AS "Field", data_type AS "Type", is_nullable AS "Null",
                column_default AS "Default", '' AS "Key", '' AS "Extra", '' AS "Collation", '' AS "Comment"
         FROM information_schema.columns
         WHERE table_schema = $1 AND table_name = $2 ORDER BY ordinal_position`,
        [database, table]
      );
      return { ok: true, data: rows };
    } else {
      const [rows] = await entry.pool.query(`SHOW FULL COLUMNS FROM \`${database}\`.\`${table}\``);
      return { ok: true, data: rows };
    }
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('db-get-indexes', async (_, { id, database, table }) => {
  const entry = getConn(id);
  if (!entry) return { ok: false, error: 'Not connected' };
  try {
    if (entry.type === 'postgres') {
      const { rows } = await entry.pool.query(
        `SELECT indexname AS "Key_name", indexdef AS "Index_type"
         FROM pg_indexes WHERE schemaname = $1 AND tablename = $2`,
        [database, table]
      );
      return { ok: true, data: rows };
    } else {
      const [rows] = await entry.pool.query(`SHOW INDEX FROM \`${database}\`.\`${table}\``);
      return { ok: true, data: rows };
    }
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// ─── Query execution ─────────────────────────────────────────────────────────
ipcMain.handle('db-query', async (_, { id, sql, database }) => {
  const entry = getConn(id);
  if (!entry) return { ok: false, error: 'Not connected' };
  const start = Date.now();
  try {
    if (entry.type === 'postgres') {
      const client = await entry.pool.connect();
      if (database) await client.query(`SET search_path TO "${database}"`);
      let result;
      try { result = await client.query(sql); }
      finally { client.release(); }
      const elapsed = Date.now() - start;
      if (result.rows !== undefined && result.fields) {
        return {
          ok: true, type: 'select',
          columns: result.fields.map(f => ({ name: f.name, type: f.dataTypeID })),
          rows: result.rows.map(pgSerializeRow),
          elapsed, rowCount: result.rows.length,
        };
      } else {
        return { ok: true, type: 'mutation', affectedRows: result.rowCount, insertId: null, elapsed };
      }
    } else {
      const conn = await entry.pool.getConnection();
      if (database) await conn.query(`USE \`${database}\``);
      const [rows, fields] = await conn.query({ sql, rowsAsArray: false });
      conn.release();
      const elapsed = Date.now() - start;
      if (Array.isArray(rows)) {
        return {
          ok: true, type: 'select',
          columns: fields ? fields.map(f => ({ name: f.name, type: f.type })) : [],
          rows: rows.map(mysqlSerializeRow),
          elapsed, rowCount: rows.length,
        };
      } else {
        return { ok: true, type: 'mutation', affectedRows: rows.affectedRows, insertId: rows.insertId, elapsed };
      }
    }
  } catch (err) {
    return { ok: false, error: err.message, elapsed: Date.now() - start };
  }
});

// ─── Table data viewer ───────────────────────────────────────────────────────
ipcMain.handle('db-table-data', async (_, { id, database, table, limit, offset }) => {
  const entry = getConn(id);
  if (!entry) return { ok: false, error: 'Not connected' };
  const lim = limit || 200;
  const off = offset || 0;
  try {
    if (entry.type === 'postgres') {
      const countRes = await entry.pool.query(`SELECT COUNT(*) AS total FROM "${database}"."${table}"`);
      const total = parseInt(countRes.rows[0].total, 10);
      const dataRes = await entry.pool.query(`SELECT * FROM "${database}"."${table}" LIMIT $1 OFFSET $2`, [lim, off]);
      return {
        ok: true, total,
        columns: dataRes.fields.map(f => ({ name: f.name, type: f.dataTypeID })),
        rows: dataRes.rows.map(pgSerializeRow),
      };
    } else {
      const [[{ total }]] = await entry.pool.query(`SELECT COUNT(*) as total FROM \`${database}\`.\`${table}\``);
      const [rows, fields] = await entry.pool.query(`SELECT * FROM \`${database}\`.\`${table}\` LIMIT ? OFFSET ?`, [lim, off]);
      return {
        ok: true, total,
        columns: fields.map(f => ({ name: f.name, type: f.type })),
        rows: rows.map(mysqlSerializeRow),
      };
    }
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// ─── Global search ───────────────────────────────────────────────────────────
ipcMain.handle('db-global-search', async (_, { id, database, term, limit }) => {
  const entry = getConn(id);
  const pool = entry?.pool;
  if (!pool) return { ok: false, error: 'Not connected' };
  try {
    // Get all tables
    const [tables] = await pool.query(
      `SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE'`,
      [database]
    );

    const results = [];
    const perTable = limit || 5;

    for (const { TABLE_NAME } of tables) {
      // Get searchable columns (text-like types)
      const [cols] = await pool.query(
        `SELECT COLUMN_NAME, DATA_TYPE FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
         AND DATA_TYPE IN ('varchar','char','text','mediumtext','longtext','tinytext','enum','set','json','decimal','int','bigint','tinyint','smallint','mediumint','float','double')
         ORDER BY ORDINAL_POSITION`,
        [database, TABLE_NAME]
      );
      if (cols.length === 0) continue;

      const conditions = cols.map(c => `CAST(\`${c.COLUMN_NAME}\` AS CHAR) LIKE ?`).join(' OR ');
      const params = cols.map(() => `%${term}%`);

      try {
        const [rows] = await pool.query(
          `SELECT * FROM \`${database}\`.\`${TABLE_NAME}\` WHERE ${conditions} LIMIT ${perTable}`,
          params
        );
        if (rows.length > 0) {
          // Get total count
          const [[{ total }]] = await pool.query(
            `SELECT COUNT(*) as total FROM \`${database}\`.\`${TABLE_NAME}\` WHERE ${conditions}`,
            params
          );
          results.push({
            table: TABLE_NAME,
            total,
            rows: rows.map(r => {
              const out = {};
              for (const k of Object.keys(r)) {
                const v = r[k];
                if (v instanceof Date) out[k] = v.toISOString();
                else if (Buffer.isBuffer(v)) out[k] = `0x${v.toString('hex')}`;
                else out[k] = v;
              }
              return out;
            }),
            columns: cols.map(c => c.COLUMN_NAME),
          });
        }
      } catch (_) { /* skip tables with errors */ }
    }

    return { ok: true, data: results, tablesSearched: tables.length };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// ─── ERD data ─────────────────────────────────────────────────────────────────
ipcMain.handle('db-get-erd', async (_, { id, database }) => {
  const entry = getConn(id);
  if (!entry) return { ok: false, error: 'Not connected' };
  try {
    if (entry.type === 'postgres') {
      const { rows: tables } = await entry.pool.query(
        `SELECT table_name AS "TABLE_NAME" FROM information_schema.tables
         WHERE table_schema = $1 AND table_type = 'BASE TABLE' ORDER BY table_name`,
        [database]
      );
      const { rows: columns } = await entry.pool.query(
        `SELECT table_name AS "TABLE_NAME", column_name AS "COLUMN_NAME", data_type AS "DATA_TYPE",
                CASE WHEN column_name IN (
                  SELECT kcu.column_name FROM information_schema.key_column_usage kcu
                  JOIN information_schema.table_constraints tc ON tc.constraint_name = kcu.constraint_name
                  WHERE tc.constraint_type = 'PRIMARY KEY' AND kcu.table_schema = $1 AND kcu.table_name = t.table_name
                ) THEN 'PRI' ELSE '' END AS "COLUMN_KEY",
                is_nullable AS "IS_NULLABLE", '' AS "EXTRA", column_default AS "COLUMN_DEFAULT"
         FROM information_schema.columns t WHERE table_schema = $1 ORDER BY table_name, ordinal_position`,
        [database]
      );
      const { rows: fkRows } = await entry.pool.query(
        `SELECT kcu.table_name AS "fromTable", kcu.column_name AS "fromCol",
                ccu.table_name AS "toTable", ccu.column_name AS "toCol", kcu.constraint_name AS "name"
         FROM information_schema.key_column_usage kcu
         JOIN information_schema.referential_constraints rc ON rc.constraint_name = kcu.constraint_name AND rc.constraint_schema = kcu.table_schema
         JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = rc.unique_constraint_name AND ccu.constraint_schema = rc.unique_constraint_schema
         WHERE kcu.table_schema = $1`,
        [database]
      );
      const colsByTable = {};
      for (const col of columns) {
        if (!colsByTable[col.TABLE_NAME]) colsByTable[col.TABLE_NAME] = [];
        colsByTable[col.TABLE_NAME].push(col);
      }
      return { ok: true, tables: tables.map(t => ({ name: t.TABLE_NAME, columns: colsByTable[t.TABLE_NAME] || [] })), fks: fkRows };
    } else {
      const [tables] = await entry.pool.query(
        `SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME`,
        [database]
      );
      const [columns] = await entry.pool.query(
        `SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, COLUMN_KEY, IS_NULLABLE, EXTRA, COLUMN_DEFAULT
         FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME, ORDINAL_POSITION`,
        [database]
      );
      const [fks] = await entry.pool.query(
        `SELECT TABLE_NAME as fromTable, COLUMN_NAME as fromCol,
                REFERENCED_TABLE_NAME as toTable, REFERENCED_COLUMN_NAME as toCol, CONSTRAINT_NAME as name
         FROM information_schema.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL`,
        [database]
      );
      const colsByTable = {};
      for (const col of columns) {
        if (!colsByTable[col.TABLE_NAME]) colsByTable[col.TABLE_NAME] = [];
        colsByTable[col.TABLE_NAME].push(col);
      }
      return { ok: true, tables: tables.map(t => ({ name: t.TABLE_NAME, columns: colsByTable[t.TABLE_NAME] || [] })), fks };
    }
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// ─── Server info ─────────────────────────────────────────────────────────────
ipcMain.handle('db-server-info', async (_, id) => {
  const entry = getConn(id);
  if (!entry) return { ok: false, error: 'Not connected' };
  try {
    if (entry.type === 'postgres') {
      const { rows } = await entry.pool.query(`SELECT version(), current_database() AS database, inet_server_addr() AS hostname, pg_postmaster_start_time() AS started_at`);
      return { ok: true, data: { version: rows[0].version, hostname: rows[0].hostname, database: rows[0].database, dbType: 'postgres' } };
    } else {
      const [[info]] = await entry.pool.query(`SELECT @@version as version, @@version_comment as comment, @@hostname as hostname, @@datadir as datadir, @@character_set_server as charset, @@collation_server as collation`);
      const [[{ uptime }]] = await entry.pool.query('SELECT VARIABLE_VALUE as uptime FROM performance_schema.global_status WHERE VARIABLE_NAME="Uptime"');
      return { ok: true, data: { ...info, uptime, dbType: 'mysql' } };
    }
  } catch (err) {
    return { ok: true, data: {} };
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// APP DATABASE — Users & Saved Connections (SQLite)
// ═══════════════════════════════════════════════════════════════════════════════

// Helper: strip NeDB internals so IPC can clone the result
const clean = (v) => JSON.parse(JSON.stringify(v));

// ── Users ─────────────────────────────────────────────────────────────────────
ipcMain.handle('app-get-users', async () => {
  try { return { ok: true, data: clean(await appDb.getUsers()) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-create-user', async (_, data) => {
  try { return { ok: true, data: clean(await appDb.createUser(data)) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-update-user', async (_, data) => {
  try { return { ok: true, data: clean(await appDb.updateUser(data)) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-delete-user', async (_, id) => {
  try { await appDb.deleteUser(id); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-verify-password', async (_, { email, password }) => {
  try { return { ok: true, ...await appDb.verifyPassword(email, password) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

// ── Saved connections (per user) ───────────────────────────────────────────────
ipcMain.handle('app-get-connections', async (_, userId) => {
  try { return { ok: true, data: clean(await appDb.getConnections(userId)) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-create-connection', async (_, { userId, data }) => {
  try { return { ok: true, data: clean(await appDb.createConnection(userId, data)) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-update-connection', async (_, { id, data }) => {
  try { return { ok: true, data: clean(await appDb.updateConnection(id, data)) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-delete-connection', async (_, id) => {
  try { await appDb.deleteConnection(id); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-touch-connection', async (_, id) => {
  try { await appDb.touchConnection(id); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
});

// ── Query history (per user, PostgreSQL) ──────────────────────────────────────
ipcMain.handle('app-add-query-history', async (_, { userId, entry }) => {
  try { return { ok: true, data: clean(await appDb.addQueryHistory(userId, entry)) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-get-query-history', async (_, { userId, limit }) => {
  try { return { ok: true, data: clean(await appDb.getQueryHistory(userId, limit)) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-delete-query-history-entry', async (_, { userId, id }) => {
  try { await appDb.deleteQueryHistoryEntry(userId, id); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-clear-query-history', async (_, userId) => {
  try { await appDb.clearQueryHistory(userId); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
});

// ── Invitations & sharing ─────────────────────────────────────────────────────
ipcMain.handle('app-send-invitation', async (_, { fromUserId, toEmail, connectionId }) => {
  try { return clean(await appDb.sendInvitation(fromUserId, toEmail, connectionId)); }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-get-pending-invitations', async (_, userId) => {
  try { return { ok: true, data: clean(await appDb.getPendingInvitations(userId)) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-get-sent-invitations', async (_, userId) => {
  try { return { ok: true, data: clean(await appDb.getSentInvitations(userId)) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-respond-invitation', async (_, { invitationId, userId, accept }) => {
  try { return clean(await appDb.respondInvitation(invitationId, userId, accept)); }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-get-shared-connections', async (_, userId) => {
  try { return { ok: true, data: clean(await appDb.getSharedConnections(userId)) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-get-connection-shared-with', async (_, connectionId) => {
  try { return { ok: true, data: clean(await appDb.getConnectionSharedWith(connectionId)) }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-revoke-access', async (_, { connectionId, targetUserId }) => {
  try { await appDb.revokeAccess(connectionId, targetUserId); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('app-cancel-invitation', async (_, { invitationId, fromUserId }) => {
  try { await appDb.cancelInvitation(invitationId, fromUserId); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
});
