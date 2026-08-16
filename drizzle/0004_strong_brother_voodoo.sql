ALTER TABLE `organizationInvitations` ADD `emailDeliveryStatus` enum('pending','sent','failed','not_configured') DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE `organizationInvitations` ADD `emailSentAt` timestamp;--> statement-breakpoint
ALTER TABLE `organizationInvitations` ADD `emailDeliveryError` varchar(500);