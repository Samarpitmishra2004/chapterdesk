CREATE TABLE `lessons` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`title` text NOT NULL,
	`track` text NOT NULL,
	`topic` text NOT NULL,
	`source` text NOT NULL,
	`draft` text,
	`published` text,
	`share` text,
	`version` integer DEFAULT 1 NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lessons_share_unique` ON `lessons` (`share`);--> statement-breakpoint
CREATE INDEX `owner_updated` ON `lessons` (`owner`,`updated`);--> statement-breakpoint
CREATE TABLE `generation_usage` (
	`bucket` text PRIMARY KEY NOT NULL,
	`requests` integer NOT NULL
);
