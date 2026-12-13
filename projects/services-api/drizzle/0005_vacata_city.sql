CREATE TABLE vacata_game (user_id TEXT PRIMARY KEY REFERENCES lbds_users(id) ON DELETE CASCADE, coins TEXT NOT NULL DEFAULT '[]', companions INTEGER NOT NULL DEFAULT 0 CHECK(companions IN (0,1)), cycled INTEGER NOT NULL DEFAULT 0 CHECK(cycled IN (0,1)));
--> statement-breakpoint
CREATE TABLE vacata_sara_requests (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE, flavors TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','completed')), version INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX vacata_sara_user_date ON vacata_sara_requests(user_id,created_at);
--> statement-breakpoint
CREATE TRIGGER vacata_sara_cooldown BEFORE INSERT ON vacata_sara_requests WHEN EXISTS(SELECT 1 FROM vacata_sara_requests WHERE user_id=NEW.user_id AND created_at>NEW.created_at-43200000) BEGIN SELECT RAISE(ABORT,'sara_cooldown'); END;
