const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'family.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uid TEXT UNIQUE,
    username TEXT UNIQUE,
    phone TEXT UNIQUE,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    password TEXT,
    avatar TEXT,
    role TEXT DEFAULT 'user',
    settings TEXT DEFAULT '{}',
    google_id TEXT UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    is_group INTEGER DEFAULT 0,
    created_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS room_members (
    user_id INTEGER NOT NULL,
    room_id INTEGER NOT NULL,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, room_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (room_id) REFERENCES rooms(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT,
    type TEXT DEFAULT 'TEXT',
    file_url TEXT,
    file_name TEXT,
    file_size INTEGER,
    sender_id INTEGER NOT NULL,
    room_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (room_id) REFERENCES rooms(id)
  );

  CREATE TABLE IF NOT EXISTS reactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    emoji TEXT NOT NULL,
    UNIQUE(message_id, user_id, emoji),
    FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS invites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    token TEXT UNIQUE NOT NULL,
    created_by INTEGER NOT NULL,
    used INTEGER DEFAULT 0,
    used_by INTEGER,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
  );
`);

// 기존 DB 마이그레이션
const addCol = (table, col, def) => {
  try { db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`) } catch {}
};
// SQLite ALTER TABLE은 UNIQUE 제약 불가 → 제약 없이 추가
addCol('users', 'uid', 'TEXT');
addCol('users', 'username', 'TEXT');
addCol('users', 'phone', 'TEXT');
addCol('users', 'role', "TEXT DEFAULT 'user'");
addCol('users', 'settings', "TEXT DEFAULT '{}'");
addCol('users', 'google_id', 'TEXT');
addCol('rooms', 'created_by', 'INTEGER');
addCol('users', 'birth_date', 'TEXT');
addCol('users', 'birth_hour', 'INTEGER');
addCol('users', 'mbti', 'TEXT');

// uid 없는 기존 유저에 uid 부여
const usersWithoutUid = db.prepare('SELECT id FROM users WHERE uid IS NULL').all();
for (const u of usersWithoutUid) {
  const uid = 'FM' + String(u.id).padStart(6, '0');
  try { db.prepare('UPDATE users SET uid=? WHERE id=?').run(uid, u.id) } catch {}
}

// 첫 번째 유저를 admin으로
const firstUser = db.prepare('SELECT id FROM users ORDER BY id LIMIT 1').get();
if (firstUser) {
  db.prepare("UPDATE users SET role='admin' WHERE id=?").run(firstUser.id);
}

module.exports = db;
