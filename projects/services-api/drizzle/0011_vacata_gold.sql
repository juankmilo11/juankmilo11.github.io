CREATE TABLE vacata_gold_events (
  user_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE,
  reward_key TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('exploration','daily')),
  subject TEXT NOT NULL,
  day TEXT NOT NULL,
  points INTEGER NOT NULL DEFAULT 1 CHECK(points=1),
  created_at INTEGER NOT NULL,
  PRIMARY KEY(user_id,reward_key)
);
--> statement-breakpoint
CREATE INDEX vacata_gold_history ON vacata_gold_events(user_id,created_at);
--> statement-breakpoint
CREATE TABLE vacata_gold_unlocks (
  user_id TEXT PRIMARY KEY REFERENCES lbds_users(id) ON DELETE CASCADE,
  unlocked_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE vacata_daily_deliveries (
  user_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  mission TEXT NOT NULL CHECK(mission IN ('animals','people')),
  target TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(user_id,day,mission,target)
);
--> statement-breakpoint
-- Preserve the exploration already earned by existing accounts.
INSERT OR IGNORE INTO vacata_gold_events(user_id,reward_key,kind,subject,day,points,created_at)
SELECT p.user_id,'exploration:'||j.value,'exploration',j.value,date('now','-5 hours'),1,CAST(strftime('%s','now') AS INTEGER)*1000
FROM vacata_profiles p,json_each(p.visited) j
WHERE j.value IN ('town','pharmacy','insurance','university','clinic','library','gym','home','park','bank');
