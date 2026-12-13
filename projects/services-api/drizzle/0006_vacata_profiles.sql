ALTER TABLE vacata_game ADD COLUMN accepted TEXT NOT NULL DEFAULT '[]';
--> statement-breakpoint
CREATE TABLE vacata_delivery (user_id TEXT PRIMARY KEY REFERENCES lbds_users(id) ON DELETE CASCADE, ready INTEGER NOT NULL DEFAULT 0 CHECK(ready IN (0,1)), version INTEGER NOT NULL DEFAULT 1);
