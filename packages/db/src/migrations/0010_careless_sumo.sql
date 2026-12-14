CREATE TABLE `auth_audit_log` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`session_id` text,
	`action` text NOT NULL,
	`status` text NOT NULL,
	`severity` text NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`metadata` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `auth_audit_log_userId_idx` ON `auth_audit_log` (`user_id`);--> statement-breakpoint
CREATE INDEX `auth_audit_log_createdAt_idx` ON `auth_audit_log` (`created_at`);--> statement-breakpoint
CREATE INDEX `auth_audit_log_action_idx` ON `auth_audit_log` (`action`);