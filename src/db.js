/* MY - LOFT storage layer.
 * Android: SQLite through @capacitor-community/sqlite.
 * Browser/PWA preview: IndexedDB fallback.
 * No network connection is required for local records.
 */
const DB_NAME = 'my-loft';
const DB_VERSION = 1;
const TABLES = ['birds', 'pairs', 'incubations', 'health_records', 'preventive_tasks', 'feed_records', 'finance_entries'];
let sqlite = null;
let webDbPromise = null;
let nativeReady = false;

const schema = `
CREATE TABLE IF NOT EXISTS birds (
 id TEXT PRIMARY KEY NOT NULL, bird_code TEXT UNIQUE, category TEXT NOT NULL CHECK(category IN ('main','foster')),
 name TEXT NOT NULL, ring_number TEXT, sex TEXT, breed TEXT, hatch_date TEXT, father_id TEXT, mother_id TEXT,
 foster_father_id TEXT, foster_mother_id TEXT, photo_uri TEXT, purchase_price REAL, estimated_value REAL,
 status TEXT NOT NULL DEFAULT 'active', notes TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_birds_category ON birds(category);
CREATE INDEX IF NOT EXISTS idx_birds_ring ON birds(ring_number);
CREATE TABLE IF NOT EXISTS pairs (
 id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, male_id TEXT, female_id TEXT, box_number TEXT,
 start_date TEXT, end_date TEXT, status TEXT NOT NULL DEFAULT 'active', notes TEXT,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS incubations (
 id TEXT PRIMARY KEY NOT NULL, source_pair_id TEXT NOT NULL, foster_pair_id TEXT, egg1_date TEXT NOT NULL,
 egg2_date TEXT, incubation_start TEXT, expected_hatch_date TEXT, egg_count INTEGER DEFAULT 2,
 hatched_count INTEGER DEFAULT 0, box_number TEXT, status TEXT DEFAULT 'active', notes TEXT,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS health_records (
 id TEXT PRIMARY KEY NOT NULL, bird_id TEXT, record_date TEXT NOT NULL, diagnosis TEXT, product TEXT,
 instructions TEXT, veterinarian TEXT, cost REAL DEFAULT 0, notes TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS preventive_tasks (
 id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, target TEXT, start_date TEXT, recurrence TEXT,
 product TEXT, instructions TEXT, next_due TEXT, status TEXT DEFAULT 'active', notes TEXT,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS feed_records (
 id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, batch_kg REAL, ingredients_json TEXT,
 cost_per_kg REAL, record_date TEXT, notes TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS finance_entries (
 id TEXT PRIMARY KEY NOT NULL, entry_type TEXT NOT NULL CHECK(entry_type IN ('income','expense')),
 category TEXT, amount REAL NOT NULL, currency TEXT DEFAULT 'EGP', entry_date TEXT NOT NULL,
 bird_id TEXT, pair_id TEXT, description TEXT, attachment_uri TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
`;

function uid(prefix='ML') { return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`.toUpperCase(); }
function now() { return new Date().toISOString(); }

async function openWebDb() {
  if (webDbPromise) return webDbPromise;
  webDbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const table of TABLES) if (!db.objectStoreNames.contains(table)) db.createObjectStore(table, { keyPath: 'id' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return webDbPromise;
}

export async function initDatabase() {
  if (nativeReady) return { engine: 'sqlite' };
  try {
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      const { CapacitorSQLite, SQLiteConnection } = await import('@capacitor-community/sqlite');
      const connection = new SQLiteConnection(CapacitorSQLite);
      const consistency = await connection.checkConnectionsConsistency();
      const exists = await connection.isConnection(DB_NAME, false);
      sqlite = exists.result && consistency.result
        ? await connection.retrieveConnection(DB_NAME, false)
        : await connection.createConnection(DB_NAME, false, 'no-encryption', DB_VERSION, false);
      await sqlite.open();
      await sqlite.execute(schema);
      nativeReady = true;
      return { engine: 'sqlite' };
    }
  } catch (error) {
    console.warn('Native SQLite unavailable; using IndexedDB for this browser session.', error);
  }
  await openWebDb();
  return { engine: 'indexeddb' };
}

export async function insertRecord(table, data) {
  if (!TABLES.includes(table)) throw new Error('Unknown table');
  await initDatabase();
  const record = { ...data, id: data.id || uid(table.slice(0,2)), created_at: data.created_at || now(), updated_at: now() };
  if (sqlite) {
    const keys = Object.keys(record);
    const sql = `INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(()=>'?').join(',')})`;
    await sqlite.run(sql, keys.map(k => record[k] ?? null));
  } else {
    const db = await openWebDb();
    await new Promise((resolve,reject) => {
      const tx = db.transaction(table, 'readwrite');
      tx.objectStore(table).add(record);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
  }
  return record;
}

export async function listRecords(table, { category, orderBy='created_at' }={}) {
  if (!TABLES.includes(table)) throw new Error('Unknown table');
  await initDatabase();
  let rows;
  if (sqlite) {
    const result = await sqlite.query(`SELECT * FROM ${table} ORDER BY ${orderBy === 'name' ? 'name' : 'created_at'} DESC`);
    rows = result.values || [];
  } else {
    const db = await openWebDb();
    rows = await new Promise((resolve,reject) => {
      const tx = db.transaction(table, 'readonly'); const req = tx.objectStore(table).getAll();
      req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
    });
    rows.sort((a,b) => String(b[orderBy]||'').localeCompare(String(a[orderBy]||'')));
  }
  return category ? rows.filter(row => row.category === category) : rows;
}

export async function deleteRecord(table, id) {
  if (!TABLES.includes(table)) throw new Error('Unknown table');
  await initDatabase();
  if (sqlite) await sqlite.run(`DELETE FROM ${table} WHERE id = ?`, [id]);
  else {
    const db = await openWebDb();
    await new Promise((resolve,reject) => { const tx=db.transaction(table,'readwrite'); tx.objectStore(table).delete(id); tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error); });
  }
}

export async function storageEngine() { return (await initDatabase()).engine; }
export { uid };
