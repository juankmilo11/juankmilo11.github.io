CREATE TABLE lbds_users(id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, alias TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', password_hash TEXT NOT NULL, guardian INTEGER NOT NULL DEFAULT 0, consent_version TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE lbds_devices(device_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE);
CREATE TABLE lbds_sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE lbds_presence(user_id TEXT PRIMARY KEY REFERENCES lbds_users(id) ON DELETE CASCADE,x REAL NOT NULL,y REAL NOT NULL,palette INTEGER NOT NULL DEFAULT 0, seen_at INTEGER NOT NULL);
CREATE INDEX lbds_presence_seen ON lbds_presence(seen_at);
CREATE TABLE lbds_journeys(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE,kind TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'preparing',due TEXT NOT NULL DEFAULT '',reference TEXT NOT NULL DEFAULT '',version INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE INDEX lbds_journey_user ON lbds_journeys(user_id);
