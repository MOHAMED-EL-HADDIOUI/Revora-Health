CREATE TABLE `organizationInvitations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`role` enum('admin','billing_specialist','clinical_reviewer','read_only_reviewer') NOT NULL,
	`timezone` varchar(64),
	`token` varchar(96) NOT NULL,
	`status` enum('pending','accepted','cancelled','expired') NOT NULL DEFAULT 'pending',
	`invitedById` int NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`acceptedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `organizationInvitations_id` PRIMARY KEY(`id`),
	CONSTRAINT `invitation_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
ALTER TABLE `organizationMembers` ADD `timezone` varchar(64);--> statement-breakpoint
ALTER TABLE `organizationInvitations` ADD CONSTRAINT `organizationInvitations_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `organizationInvitations` ADD CONSTRAINT `organizationInvitations_invitedById_users_id_fk` FOREIGN KEY (`invitedById`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `invitation_org_status_idx` ON `organizationInvitations` (`organizationId`,`status`);