CREATE TABLE `role_groups` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`is_system` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `role_groups_key_unique` ON `role_groups` (`key`);--> statement-breakpoint
CREATE TABLE `role_group_permissions` (
	`role_group_id` text NOT NULL,
	`permission` text NOT NULL,
	PRIMARY KEY(`role_group_id`, `permission`),
	FOREIGN KEY (`role_group_id`) REFERENCES `role_groups`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `role_group_permissions_permission_idx` ON `role_group_permissions` (`permission`);--> statement-breakpoint
CREATE TABLE `user_role_groups` (
	`user_id` text NOT NULL,
	`role_group_id` text NOT NULL,
	`assigned_by_id` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	PRIMARY KEY(`user_id`, `role_group_id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`role_group_id`) REFERENCES `role_groups`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assigned_by_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `user_role_groups_role_idx` ON `user_role_groups` (`role_group_id`);--> statement-breakpoint
INSERT OR IGNORE INTO `role_groups` (`id`, `key`, `name`, `description`, `is_system`) VALUES
  ('system-user', 'user', 'User', 'Read-only operational access.', 1),
  ('system-receptionist', 'receptionist', 'Receptionist', 'Appointments, customers and notes without finance access.', 1),
  ('system-finance', 'finance', 'Finance', 'Financial and banking operations.', 1),
  ('system-manager', 'manager', 'Manager', 'Operational access with selected finance visibility.', 1),
  ('system-admin', 'admin', 'Administrator', 'Full access to the application.', 1);--> statement-breakpoint
INSERT OR IGNORE INTO `role_group_permissions` (`role_group_id`, `permission`) VALUES
  ('system-user', 'appointments.read'), ('system-user', 'customers.read'), ('system-user', 'notes.read'),
  ('system-receptionist', 'appointments.read'), ('system-receptionist', 'appointments.create'), ('system-receptionist', 'appointments.update'), ('system-receptionist', 'customers.read'), ('system-receptionist', 'customers.create'), ('system-receptionist', 'customers.update'), ('system-receptionist', 'notes.read'), ('system-receptionist', 'notes.create'), ('system-receptionist', 'notes.update'),
  ('system-finance', 'appointments.read'), ('system-finance', 'customers.read'), ('system-finance', 'notes.read'), ('system-finance', 'finance.read'), ('system-finance', 'finance.create'), ('system-finance', 'finance.update'), ('system-finance', 'banking.read'), ('system-finance', 'banking.create'), ('system-finance', 'banking.update'),
  ('system-manager', 'appointments.read'), ('system-manager', 'appointments.create'), ('system-manager', 'appointments.update'), ('system-manager', 'customers.read'), ('system-manager', 'customers.create'), ('system-manager', 'customers.update'), ('system-manager', 'notes.read'), ('system-manager', 'notes.create'), ('system-manager', 'notes.update'), ('system-manager', 'finance.read'), ('system-manager', 'banking.read'), ('system-manager', 'documents.read'),
  ('system-admin', 'appointments.read'), ('system-admin', 'appointments.create'), ('system-admin', 'appointments.update'), ('system-admin', 'appointments.delete'), ('system-admin', 'customers.read'), ('system-admin', 'customers.create'), ('system-admin', 'customers.update'), ('system-admin', 'customers.delete'), ('system-admin', 'notes.read'), ('system-admin', 'notes.create'), ('system-admin', 'notes.update'), ('system-admin', 'notes.delete'), ('system-admin', 'finance.read'), ('system-admin', 'finance.create'), ('system-admin', 'finance.update'), ('system-admin', 'finance.delete'), ('system-admin', 'banking.read'), ('system-admin', 'banking.create'), ('system-admin', 'banking.update'), ('system-admin', 'banking.delete'), ('system-admin', 'documents.read'), ('system-admin', 'documents.create'), ('system-admin', 'documents.delete'), ('system-admin', 'users.manage');
