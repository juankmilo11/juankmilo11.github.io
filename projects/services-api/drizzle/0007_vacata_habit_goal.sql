ALTER TABLE vacata_habits ADD COLUMN goal TEXT NOT NULL DEFAULT 'build' CHECK(goal IN ('build','leave'));
--> statement-breakpoint
ALTER TABLE vacata_reviews ADD COLUMN goal TEXT NOT NULL DEFAULT 'build' CHECK(goal IN ('build','leave'));
--> statement-breakpoint
ALTER TABLE vacata_reviews ADD COLUMN generic INTEGER NOT NULL DEFAULT 0 CHECK(generic IN (0,1));
