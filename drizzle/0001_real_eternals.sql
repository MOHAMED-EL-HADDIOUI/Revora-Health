CREATE TABLE `appealDrafts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`caseId` int NOT NULL,
	`version` int NOT NULL,
	`content` text NOT NULL,
	`status` enum('draft','in_review','approved','rejected','superseded') NOT NULL DEFAULT 'draft',
	`generatedByModel` varchar(120),
	`promptVersion` varchar(64),
	`sourceReferences` json NOT NULL,
	`approvedById` int,
	`approvedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `appealDrafts_id` PRIMARY KEY(`id`),
	CONSTRAINT `appeal_draft_case_version_unique` UNIQUE(`caseId`,`version`)
);
--> statement-breakpoint
CREATE TABLE `auditLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`actorId` int,
	`action` varchar(120) NOT NULL,
	`entityType` varchar(100) NOT NULL,
	`entityId` varchar(100) NOT NULL,
	`metadataJson` json,
	`ipAddressHash` varchar(128),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `auditLogs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `caseAnalyses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`caseId` int NOT NULL,
	`modelName` varchar(120) NOT NULL,
	`promptVersion` varchar(64) NOT NULL,
	`summary` text NOT NULL,
	`denialClassification` varchar(255),
	`missingInformation` json NOT NULL,
	`recommendedActions` json NOT NULL,
	`confidence` decimal(4,3) NOT NULL,
	`sourceReferences` json NOT NULL,
	`outputHash` varchar(128) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `caseAnalyses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cases` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`patientReferenceId` int NOT NULL,
	`caseType` enum('claim_denial','prior_authorization') NOT NULL,
	`status` enum('intake','needs_information','under_analysis','drafting_appeal','awaiting_clinical_review','awaiting_approval','ready_for_submission','submitted','payer_response_pending','additional_information_requested','approved','partially_approved','denied','closed','escalated') NOT NULL DEFAULT 'intake',
	`payerName` varchar(160) NOT NULL,
	`maskedMemberId` varchar(32),
	`claimNumber` varchar(100),
	`authorizationNumber` varchar(100),
	`providerName` varchar(160),
	`facilityName` varchar(160),
	`serviceDate` timestamp,
	`requestedServiceDate` timestamp,
	`denialDate` timestamp,
	`appealDeadline` timestamp,
	`amountAtRisk` decimal(13,2) NOT NULL DEFAULT '0',
	`recoveredAmount` decimal(13,2) NOT NULL DEFAULT '0',
	`denialReason` varchar(300),
	`priority` enum('low','normal','high','critical') NOT NULL DEFAULT 'normal',
	`assigneeId` int,
	`createdById` int NOT NULL,
	`deletedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cases_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `documents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`caseId` int NOT NULL,
	`fileName` varchar(255) NOT NULL,
	`mimeType` varchar(120) NOT NULL,
	`fileSize` bigint NOT NULL,
	`storageKey` varchar(512) NOT NULL,
	`documentType` enum('denial_letter','payer_policy','clinical_note','eob','claim_form','supporting_evidence','other') NOT NULL DEFAULT 'other',
	`processingStatus` enum('queued','processing','ready','failed','review_required') NOT NULL DEFAULT 'queued',
	`checksum` varchar(128),
	`uploadedById` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `documents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `extractedFacts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`documentId` int NOT NULL,
	`caseId` int NOT NULL,
	`factType` varchar(100) NOT NULL,
	`value` text NOT NULL,
	`normalizedValue` text,
	`confidence` decimal(4,3) NOT NULL,
	`sourcePage` int,
	`sourceTextReference` varchar(500),
	`reviewStatus` enum('pending','confirmed','corrected','rejected') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `extractedFacts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`userId` int NOT NULL,
	`caseId` int,
	`type` varchar(100) NOT NULL,
	`title` varchar(255) NOT NULL,
	`message` text NOT NULL,
	`readAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `organizationMembers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('owner','admin','billing_specialist','clinical_reviewer','read_only_reviewer') NOT NULL,
	`status` enum('invited','active','suspended') NOT NULL DEFAULT 'invited',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `organizationMembers_id` PRIMARY KEY(`id`),
	CONSTRAINT `member_org_user_unique` UNIQUE(`organizationId`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `organizationPlans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`planCode` varchar(64) NOT NULL DEFAULT 'starter',
	`monthlyCaseLimit` int NOT NULL DEFAULT 100,
	`aiUsageLimit` int NOT NULL DEFAULT 500,
	`storageLimitBytes` bigint NOT NULL DEFAULT 5368709120,
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `organizationPlans_id` PRIMARY KEY(`id`),
	CONSTRAINT `organization_plan_org_unique` UNIQUE(`organizationId`)
);
--> statement-breakpoint
CREATE TABLE `organizations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(180) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`timezone` varchar(64) NOT NULL DEFAULT 'America/New_York',
	`retentionDays` int NOT NULL DEFAULT 2555,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `organizations_id` PRIMARY KEY(`id`),
	CONSTRAINT `organizations_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `patientReferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`internalReference` varchar(100) NOT NULL,
	`displayName` varchar(140),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `patientReferences_id` PRIMARY KEY(`id`),
	CONSTRAINT `patient_reference_org_unique` UNIQUE(`organizationId`,`internalReference`)
);
--> statement-breakpoint
CREATE TABLE `payerRules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int,
	`payerName` varchar(160) NOT NULL,
	`state` varchar(4),
	`serviceCategory` varchar(160),
	`title` varchar(255) NOT NULL,
	`content` text NOT NULL,
	`structuredRequirements` json,
	`effectiveDate` timestamp NOT NULL,
	`expirationDate` timestamp,
	`sourceUrl` varchar(500),
	`sourceDocumentId` int,
	`version` int NOT NULL DEFAULT 1,
	`verificationStatus` enum('draft','reviewed','verified','expired') NOT NULL DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `payerRules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `simulatedSubmissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`caseId` int NOT NULL,
	`appealDraftId` int NOT NULL,
	`idempotencyKey` varchar(128) NOT NULL,
	`status` enum('simulated_accepted','simulated_failed') NOT NULL,
	`adapterName` varchar(120) NOT NULL DEFAULT 'MockPayerSubmissionAdapter',
	`referenceNumber` varchar(100) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `simulatedSubmissions_id` PRIMARY KEY(`id`),
	CONSTRAINT `simulation_idempotency_unique` UNIQUE(`idempotencyKey`)
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`caseId` int NOT NULL,
	`assignedToId` int,
	`title` varchar(255) NOT NULL,
	`description` text,
	`priority` enum('low','normal','high','critical') NOT NULL DEFAULT 'normal',
	`dueDate` timestamp,
	`status` enum('open','in_progress','completed','cancelled') NOT NULL DEFAULT 'open',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `timelineEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`caseId` int NOT NULL,
	`eventType` varchar(100) NOT NULL,
	`actorId` int,
	`metadataJson` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `timelineEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `appealDrafts` ADD CONSTRAINT `appealDrafts_caseId_cases_id_fk` FOREIGN KEY (`caseId`) REFERENCES `cases`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `appealDrafts` ADD CONSTRAINT `appealDrafts_approvedById_users_id_fk` FOREIGN KEY (`approvedById`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `auditLogs` ADD CONSTRAINT `auditLogs_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `auditLogs` ADD CONSTRAINT `auditLogs_actorId_users_id_fk` FOREIGN KEY (`actorId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `caseAnalyses` ADD CONSTRAINT `caseAnalyses_caseId_cases_id_fk` FOREIGN KEY (`caseId`) REFERENCES `cases`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cases` ADD CONSTRAINT `cases_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cases` ADD CONSTRAINT `cases_patientReferenceId_patientReferences_id_fk` FOREIGN KEY (`patientReferenceId`) REFERENCES `patientReferences`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cases` ADD CONSTRAINT `cases_assigneeId_users_id_fk` FOREIGN KEY (`assigneeId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cases` ADD CONSTRAINT `cases_createdById_users_id_fk` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `documents` ADD CONSTRAINT `documents_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `documents` ADD CONSTRAINT `documents_caseId_cases_id_fk` FOREIGN KEY (`caseId`) REFERENCES `cases`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `documents` ADD CONSTRAINT `documents_uploadedById_users_id_fk` FOREIGN KEY (`uploadedById`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `extractedFacts` ADD CONSTRAINT `extractedFacts_documentId_documents_id_fk` FOREIGN KEY (`documentId`) REFERENCES `documents`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `extractedFacts` ADD CONSTRAINT `extractedFacts_caseId_cases_id_fk` FOREIGN KEY (`caseId`) REFERENCES `cases`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_caseId_cases_id_fk` FOREIGN KEY (`caseId`) REFERENCES `cases`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `organizationMembers` ADD CONSTRAINT `organizationMembers_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `organizationMembers` ADD CONSTRAINT `organizationMembers_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `organizationPlans` ADD CONSTRAINT `organizationPlans_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `patientReferences` ADD CONSTRAINT `patientReferences_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payerRules` ADD CONSTRAINT `payerRules_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payerRules` ADD CONSTRAINT `payerRules_sourceDocumentId_documents_id_fk` FOREIGN KEY (`sourceDocumentId`) REFERENCES `documents`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `simulatedSubmissions` ADD CONSTRAINT `simulatedSubmissions_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `simulatedSubmissions` ADD CONSTRAINT `simulatedSubmissions_caseId_cases_id_fk` FOREIGN KEY (`caseId`) REFERENCES `cases`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `simulatedSubmissions` ADD CONSTRAINT `simulatedSubmissions_appealDraftId_appealDrafts_id_fk` FOREIGN KEY (`appealDraftId`) REFERENCES `appealDrafts`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_caseId_cases_id_fk` FOREIGN KEY (`caseId`) REFERENCES `cases`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_assignedToId_users_id_fk` FOREIGN KEY (`assignedToId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `timelineEvents` ADD CONSTRAINT `timelineEvents_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `timelineEvents` ADD CONSTRAINT `timelineEvents_caseId_cases_id_fk` FOREIGN KEY (`caseId`) REFERENCES `cases`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `timelineEvents` ADD CONSTRAINT `timelineEvents_actorId_users_id_fk` FOREIGN KEY (`actorId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `audit_org_created_idx` ON `auditLogs` (`organizationId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `case_analysis_case_idx` ON `caseAnalyses` (`caseId`);--> statement-breakpoint
CREATE INDEX `case_org_status_idx` ON `cases` (`organizationId`,`status`);--> statement-breakpoint
CREATE INDEX `case_org_payer_idx` ON `cases` (`organizationId`,`payerName`);--> statement-breakpoint
CREATE INDEX `case_org_deadline_idx` ON `cases` (`organizationId`,`appealDeadline`);--> statement-breakpoint
CREATE INDEX `case_org_assignee_idx` ON `cases` (`organizationId`,`assigneeId`);--> statement-breakpoint
CREATE INDEX `case_org_created_idx` ON `cases` (`organizationId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `document_case_idx` ON `documents` (`caseId`);--> statement-breakpoint
CREATE INDEX `document_org_idx` ON `documents` (`organizationId`);--> statement-breakpoint
CREATE INDEX `fact_case_idx` ON `extractedFacts` (`caseId`);--> statement-breakpoint
CREATE INDEX `fact_document_idx` ON `extractedFacts` (`documentId`);--> statement-breakpoint
CREATE INDEX `notification_user_unread_idx` ON `notifications` (`userId`,`readAt`);--> statement-breakpoint
CREATE INDEX `member_organization_idx` ON `organizationMembers` (`organizationId`);--> statement-breakpoint
CREATE INDEX `patient_reference_org_idx` ON `patientReferences` (`organizationId`);--> statement-breakpoint
CREATE INDEX `payer_rule_lookup_idx` ON `payerRules` (`payerName`,`state`,`serviceCategory`);--> statement-breakpoint
CREATE INDEX `simulation_case_idx` ON `simulatedSubmissions` (`caseId`);--> statement-breakpoint
CREATE INDEX `task_org_status_idx` ON `tasks` (`organizationId`,`status`);--> statement-breakpoint
CREATE INDEX `task_case_idx` ON `tasks` (`caseId`);--> statement-breakpoint
CREATE INDEX `timeline_case_created_idx` ON `timelineEvents` (`caseId`,`createdAt`);