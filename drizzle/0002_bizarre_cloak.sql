CREATE TABLE `organizationTranslationOverrides` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`language` enum('fr','en','es') NOT NULL,
	`translationKey` varchar(180) NOT NULL,
	`value` text NOT NULL,
	`updatedById` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `organizationTranslationOverrides_id` PRIMARY KEY(`id`),
	CONSTRAINT `translation_override_org_language_key_unique` UNIQUE(`organizationId`,`language`,`translationKey`)
);
--> statement-breakpoint
ALTER TABLE `organizationTranslationOverrides` ADD CONSTRAINT `organizationTranslationOverrides_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `organizationTranslationOverrides` ADD CONSTRAINT `organizationTranslationOverrides_updatedById_users_id_fk` FOREIGN KEY (`updatedById`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `translation_override_org_language_idx` ON `organizationTranslationOverrides` (`organizationId`,`language`);