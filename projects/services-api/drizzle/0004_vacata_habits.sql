CREATE TABLE vacata_profiles (user_id TEXT PRIMARY KEY REFERENCES lbds_users(id) ON DELETE CASCADE, character TEXT NOT NULL DEFAULT 'male', visited TEXT NOT NULL DEFAULT '[]');
--> statement-breakpoint
CREATE TABLE vacata_habits (user_id TEXT PRIMARY KEY REFERENCES lbds_users(id) ON DELETE CASCADE, kind TEXT NOT NULL, minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 60), cue TEXT NOT NULL, plan_b INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1, next_review_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE vacata_checkins (user_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE, day TEXT NOT NULL, done INTEGER NOT NULL CHECK(done IN (0,1)), updated_at INTEGER NOT NULL, PRIMARY KEY(user_id,day));
--> statement-breakpoint
CREATE TABLE vacata_reviews (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE, q1 TEXT NOT NULL, q2 TEXT, q3 TEXT, q4 TEXT, q5 TEXT, status TEXT NOT NULL CHECK(status IN ('applied','clinical_pause','simplify')), base_version INTEGER NOT NULL, created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE UNIQUE INDEX vacata_applied_version ON vacata_reviews(user_id,base_version) WHERE status='applied';
--> statement-breakpoint
CREATE INDEX vacata_review_user ON vacata_reviews(user_id,created_at);
