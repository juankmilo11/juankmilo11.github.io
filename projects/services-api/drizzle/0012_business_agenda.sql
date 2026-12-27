CREATE TABLE businesses(id TEXT PRIMARY KEY,name TEXT NOT NULL,config TEXT NOT NULL,version INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE business_users(id TEXT PRIMARY KEY,business_id TEXT NOT NULL REFERENCES businesses(id),username TEXT NOT NULL COLLATE NOCASE UNIQUE,password_hash TEXT,invite_hash TEXT UNIQUE,invite_expires INTEGER,disabled INTEGER NOT NULL DEFAULT 0 CHECK(disabled IN(0,1)),created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE business_sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES business_users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL,password_version TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX business_sessions_expiry ON business_sessions(expires_at);
--> statement-breakpoint
CREATE TABLE business_appointments(id TEXT PRIMARY KEY,business_id TEXT NOT NULL REFERENCES businesses(id),name TEXT NOT NULL,email TEXT NOT NULL,phone TEXT NOT NULL DEFAULT '',service TEXT NOT NULL,date TEXT NOT NULL,time TEXT NOT NULL,start_minute INTEGER NOT NULL,end_minute INTEGER NOT NULL,duration INTEGER NOT NULL,time_zone TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','confirmed','completed','cancelled')),message TEXT NOT NULL DEFAULT '',notes TEXT NOT NULL DEFAULT '',reserved_until INTEGER NOT NULL DEFAULT 0,version INTEGER NOT NULL DEFAULT 1,idempotency_hash TEXT NOT NULL,request_hash TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,UNIQUE(business_id,idempotency_hash));
--> statement-breakpoint
CREATE INDEX business_appointments_calendar ON business_appointments(business_id,date,status,start_minute);
--> statement-breakpoint
CREATE TABLE business_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,business_id TEXT NOT NULL,appointment_id TEXT NOT NULL,action TEXT NOT NULL,version INTEGER NOT NULL,created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TRIGGER business_overlap_insert BEFORE INSERT ON business_appointments WHEN NEW.status='confirmed' OR (NEW.status='pending' AND NEW.reserved_until>unixepoch()*1000) BEGIN SELECT RAISE(ABORT,'business_overlap') WHERE EXISTS(SELECT 1 FROM business_appointments a WHERE a.business_id=NEW.business_id AND a.date=NEW.date AND (a.status='confirmed' OR (a.status='pending' AND a.reserved_until>unixepoch()*1000)) AND a.start_minute<NEW.end_minute AND a.end_minute>NEW.start_minute); END;
--> statement-breakpoint
CREATE TRIGGER business_overlap_update BEFORE UPDATE ON business_appointments WHEN NEW.status='confirmed' OR (NEW.status='pending' AND NEW.reserved_until>unixepoch()*1000) BEGIN SELECT RAISE(ABORT,'business_overlap') WHERE EXISTS(SELECT 1 FROM business_appointments a WHERE a.id<>NEW.id AND a.business_id=NEW.business_id AND a.date=NEW.date AND (a.status='confirmed' OR (a.status='pending' AND a.reserved_until>unixepoch()*1000)) AND a.start_minute<NEW.end_minute AND a.end_minute>NEW.start_minute); END;
--> statement-breakpoint
CREATE TRIGGER business_appointment_created AFTER INSERT ON business_appointments BEGIN INSERT INTO business_audit(business_id,appointment_id,action,version,created_at) VALUES(NEW.business_id,NEW.id,'created',NEW.version,NEW.created_at); END;
--> statement-breakpoint
CREATE TRIGGER business_appointment_updated AFTER UPDATE ON business_appointments BEGIN INSERT INTO business_audit(business_id,appointment_id,action,version,created_at) VALUES(NEW.business_id,NEW.id,'updated',NEW.version,NEW.updated_at); END;
