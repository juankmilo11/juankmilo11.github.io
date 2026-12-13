CREATE TABLE vacata_permissions (user_id TEXT PRIMARY KEY REFERENCES lbds_users(id) ON DELETE CASCADE, can_order INTEGER NOT NULL DEFAULT 0 CHECK(can_order IN (0,1)), version INTEGER NOT NULL DEFAULT 1);
--> statement-breakpoint
CREATE TABLE vacata_sara_orders (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE, flavors TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','offered','confirmed','rejected','completed','cancelled','expired')), locations TEXT NOT NULL DEFAULT '[]', slots TEXT NOT NULL DEFAULT '[]', location_index INTEGER, slot_index INTEGER, confirmation_hash TEXT, confirmation_expires_at INTEGER, confirmed_at INTEGER, version INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX vacata_sara_orders_user_date ON vacata_sara_orders(user_id,created_at DESC);
--> statement-breakpoint
CREATE INDEX vacata_sara_orders_status_date ON vacata_sara_orders(status,created_at);
--> statement-breakpoint
INSERT INTO vacata_sara_orders(id,user_id,flavors,status,version,created_at,updated_at) SELECT id,user_id,flavors,status,version,created_at,updated_at FROM vacata_sara_requests;
--> statement-breakpoint
CREATE TRIGGER vacata_order_cooldown BEFORE INSERT ON vacata_sara_orders WHEN EXISTS(SELECT 1 FROM vacata_sara_orders WHERE user_id=NEW.user_id AND created_at>NEW.created_at-43200000) OR EXISTS(SELECT 1 FROM vacata_sara_requests WHERE user_id=NEW.user_id AND created_at>NEW.created_at-43200000) BEGIN SELECT RAISE(ABORT,'sara_cooldown'); END;
--> statement-breakpoint
CREATE TRIGGER vacata_order_permission BEFORE INSERT ON vacata_sara_orders WHEN NOT EXISTS(SELECT 1 FROM vacata_permissions WHERE user_id=NEW.user_id AND can_order=1) BEGIN SELECT RAISE(ABORT,'sara_unavailable'); END;
