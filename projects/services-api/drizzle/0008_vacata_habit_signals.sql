ALTER TABLE vacata_habits ADD COLUMN signals TEXT NOT NULL DEFAULT '["morning"]' CHECK(json_valid(signals));
--> statement-breakpoint
ALTER TABLE vacata_habits ADD COLUMN cycle INTEGER NOT NULL DEFAULT 1 CHECK(cycle>=1);
--> statement-breakpoint
ALTER TABLE vacata_habits ADD COLUMN started_at INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
UPDATE vacata_habits SET signals=CASE cue WHEN 'lunch' THEN '["afternoon"]' WHEN 'evening' THEN '["night"]' ELSE '["morning"]' END, started_at=updated_at;
--> statement-breakpoint
CREATE TABLE vacata_habit_cycles (
 user_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE,
 cycle INTEGER NOT NULL CHECK(cycle>=1),
 goal TEXT NOT NULL CHECK(goal IN ('build','leave')),
 signals TEXT NOT NULL CHECK(json_valid(signals)),
 started_at INTEGER NOT NULL,
 ended_at INTEGER,
 PRIMARY KEY(user_id,cycle)
);
--> statement-breakpoint
CREATE TABLE vacata_habit_entries (
 user_id TEXT NOT NULL,
 cycle INTEGER NOT NULL,
 day TEXT NOT NULL CHECK(length(day)=10 AND day GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
 signal TEXT NOT NULL CHECK(signal IN ('morning','afternoon','night')),
 done INTEGER NOT NULL CHECK(done IN (0,1)),
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(user_id,cycle,day,signal),
 FOREIGN KEY(user_id,cycle) REFERENCES vacata_habit_cycles(user_id,cycle) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX vacata_habit_entries_user ON vacata_habit_entries(user_id,cycle,day);
--> statement-breakpoint
INSERT INTO vacata_habit_cycles(user_id,cycle,goal,signals,started_at) SELECT user_id,cycle,goal,signals,started_at FROM vacata_habits;
--> statement-breakpoint
INSERT INTO vacata_habit_entries(user_id,cycle,day,signal,done,updated_at) SELECT c.user_id,1,c.day,CASE h.cue WHEN 'lunch' THEN 'afternoon' WHEN 'evening' THEN 'night' ELSE 'morning' END,c.done,c.updated_at FROM vacata_checkins c JOIN vacata_habits h ON h.user_id=c.user_id;
