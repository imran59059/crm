import { pgTable, foreignKey, pgPolicy, uuid, varchar, numeric, date, timestamp, text, unique, integer, boolean, check, uniqueIndex, jsonb, inet, index, serial, primaryKey, pgEnum } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

export const statusCategoryEnum = pgEnum("status_category_enum", ['OPEN', 'WORKING', 'DISQUALIFIED', 'CONVERTED', 'ON_HOLD_NURTURING', 'UNQUALIFIED'])


export const deals = pgTable("deals", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	title: varchar({ length: 255 }).notNull(),
	amount: numeric({ precision: 15, scale: 2 }).default('0'),
	currency: varchar({ length: 10 }).default('USD'),
	customerId: uuid("customer_id"),
	contactId: uuid("contact_id"),
	pipelineId: uuid("pipeline_id"),
	stageId: uuid("stage_id"),
	ownerId: uuid("owner_id"),
	expectedCloseDate: date("expected_close_date"),
	priority: varchar({ length: 20 }).default('medium'),
	status: varchar({ length: 50 }).default('open'),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	wonAt: timestamp("won_at", { mode: 'string' }),
	lostAt: timestamp("lost_at", { mode: 'string' }),
	lossReason: text("loss_reason"),
	leadId: uuid("lead_id"),
}, (table) => [
	foreignKey({
		columns: [table.contactId],
		foreignColumns: [contacts.id],
		name: "deals_contact_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.customerId],
		foreignColumns: [customers.id],
		name: "deals_customer_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.leadId],
		foreignColumns: [leads.id],
		name: "deals_lead_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.ownerId],
		foreignColumns: [users.id],
		name: "deals_owner_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.pipelineId],
		foreignColumns: [pipelines.id],
		name: "deals_pipeline_id_fkey"
	}),
	foreignKey({
		columns: [table.stageId],
		foreignColumns: [pipelineStages.id],
		name: "deals_stage_id_fkey"
	}),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "deals_tenant_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("tenant_isolation_policy", { as: "permissive", for: "all", to: ["public"], using: sql`(tenant_id = current_tenant_id())` }),
]);

export const leadStatuses = pgTable("lead_statuses", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id"),
	label: varchar({ length: 50 }).notNull(),
	value: varchar({ length: 50 }).notNull(),
	color: varchar({ length: 20 }).default('#64748b'),
	orderIndex: integer("order_index").default(0),
	isActive: boolean("is_active").default(true),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	statusCategory: statusCategoryEnum("status_category").default('OPEN'),
}, (table) => [
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "lead_statuses_tenant_id_fkey"
	}).onDelete("cascade"),
	unique("lead_statuses_tenant_id_value_key").on(table.tenantId, table.value),
]);

export const pipelineStages = pgTable("pipeline_stages", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	pipelineId: uuid("pipeline_id"),
	name: varchar({ length: 100 }).notNull(),
	winProbability: integer("win_probability").default(0),
	position: integer().notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	stageCategory: varchar("stage_category", { length: 50 }).default('Open'),
}, (table) => [
	foreignKey({
		columns: [table.pipelineId],
		foreignColumns: [pipelines.id],
		name: "pipeline_stages_pipeline_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "pipeline_stages_tenant_id_fkey"
	}).onDelete("cascade"),
	check("pipeline_stages_stage_category_check", sql`(stage_category)::text = ANY (ARRAY[('Open'::character varying)::text, ('Closed Won'::character varying)::text, ('Closed Lost'::character varying)::text])`),
]);

export const contacts = pgTable("contacts", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	customerId: uuid("customer_id"),
	firstName: varchar("first_name", { length: 100 }),
	lastName: varchar("last_name", { length: 100 }),
	email: varchar({ length: 255 }),
	phone: varchar({ length: 50 }),
	position: varchar({ length: 100 }),
	isVip: boolean("is_vip").default(false),
	ownerId: uuid("owner_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.customerId],
		foreignColumns: [customers.id],
		name: "contacts_customer_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.ownerId],
		foreignColumns: [users.id],
		name: "contacts_owner_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "contacts_tenant_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("tenant_isolation_policy", { as: "permissive", for: "all", to: ["public"], using: sql`(tenant_id = current_tenant_id())` }),
]);

export const campaignTargets = pgTable("campaign_targets", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	campaignId: uuid("campaign_id").notNull(),
	targetId: uuid("target_id"),
	targetType: varchar("target_type", { length: 50 }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	targetValue: varchar("target_value", { length: 100 }),
}, (table) => [
	uniqueIndex("idx_campaign_targets_unique").using("btree", sql`campaign_id`, sql`target_type`, sql`COALESCE(target_id, '00000000-0000-0000-0000-000000000000'::uuid)`, sql`COALESCE(target_value, ''::character varying)`),
	foreignKey({
		columns: [table.campaignId],
		foreignColumns: [campaigns.id],
		name: "campaign_targets_campaign_id_fkey"
	}).onDelete("cascade"),
]);

export const customFieldDefinitions = pgTable("custom_field_definitions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	module: varchar({ length: 50 }).notNull(),
	fieldName: varchar("field_name", { length: 100 }).notNull(),
	fieldLabel: varchar("field_label", { length: 100 }).notNull(),
	fieldType: varchar("field_type", { length: 50 }).notNull(),
	options: jsonb(),
	isRequired: boolean("is_required").default(false),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "custom_field_definitions_tenant_id_fkey"
	}).onDelete("cascade"),
]);

export const files = pgTable("files", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	fileName: varchar("file_name", { length: 255 }),
	fileUrl: text("file_url").notNull(),
	fileSize: integer("file_size"),
	entityType: varchar("entity_type", { length: 50 }),
	entityId: uuid("entity_id"),
	uploadedBy: uuid("uploaded_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "files_tenant_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.uploadedBy],
		foreignColumns: [users.id],
		name: "files_uploaded_by_fkey"
	}),
]);

export const customFieldValues = pgTable("custom_field_values", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	definitionId: uuid("definition_id"),
	entityId: uuid("entity_id").notNull(),
	value: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.definitionId],
		foreignColumns: [customFieldDefinitions.id],
		name: "custom_field_values_definition_id_fkey"
	}).onDelete("cascade"),
]);

export const dealProducts = pgTable("deal_products", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	dealId: uuid("deal_id"),
	productId: uuid("product_id"),
	quantity: integer().default(1).notNull(),
	priceAtSale: numeric("price_at_sale", { precision: 15, scale: 2 }).notNull(),
	discount: numeric({ precision: 15, scale: 2 }).default('0'),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	totalAmount: numeric("total_amount", { precision: 15, scale: 2 }).generatedAlwaysAs(sql`(((quantity)::numeric * price_at_sale) - discount)`),
}, (table) => [
	foreignKey({
		columns: [table.dealId],
		foreignColumns: [deals.id],
		name: "deal_products_deal_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.productId],
		foreignColumns: [products.id],
		name: "deal_products_product_id_fkey"
	}).onDelete("set null"),
]);

export const auditLogs = pgTable("audit_logs", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	userId: uuid("user_id"),
	action: varchar({ length: 50 }).notNull(),
	entityTable: varchar("entity_table", { length: 50 }).notNull(),
	entityId: uuid("entity_id"),
	oldValues: jsonb("old_values"),
	newValues: jsonb("new_values"),
	ipAddress: inet("ip_address"),
	userAgent: text("user_agent"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "audit_logs_tenant_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.userId],
		foreignColumns: [users.id],
		name: "audit_logs_user_id_fkey"
	}).onDelete("set null"),
]);

export const campaignMembers = pgTable("campaign_members", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	campaignId: uuid("campaign_id"),
	leadId: uuid("lead_id"),
	contactId: uuid("contact_id"),
	status: varchar({ length: 50 }).default('sent'),
	responded: boolean().default(false),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.campaignId],
		foreignColumns: [campaigns.id],
		name: "campaign_members_campaign_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.contactId],
		foreignColumns: [contacts.id],
		name: "campaign_members_contact_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.leadId],
		foreignColumns: [leads.id],
		name: "campaign_members_lead_id_fkey"
	}).onDelete("cascade"),
]);

export const leadListMembers = pgTable("lead_list_members", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	listId: uuid("list_id").notNull(),
	leadId: uuid("lead_id").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.leadId],
		foreignColumns: [leads.id],
		name: "lead_list_members_lead_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.listId],
		foreignColumns: [leadLists.id],
		name: "lead_list_members_list_id_fkey"
	}).onDelete("cascade"),
	unique("lead_list_members_list_id_lead_id_key").on(table.leadId, table.listId),
]);

export const customers = pgTable("customers", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: varchar({ length: 255 }).notNull(),
	industry: varchar({ length: 100 }),
	employees: integer(),
	website: varchar({ length: 255 }),
	revenue: numeric({ precision: 15, scale: 2 }).default('0'),
	address: text(),
	city: varchar({ length: 100 }),
	country: varchar({ length: 100 }),
	ownerId: uuid("owner_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.ownerId],
		foreignColumns: [users.id],
		name: "companies_owner_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "companies_tenant_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("tenant_isolation_policy", { as: "permissive", for: "all", to: ["public"], using: sql`(tenant_id = current_tenant_id())` }),
]);

export const contactLists = pgTable("contact_lists", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: varchar({ length: 100 }).notNull(),
	description: text(),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.createdBy],
		foreignColumns: [users.id],
		name: "contact_lists_created_by_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "contact_lists_tenant_id_fkey"
	}).onDelete("cascade"),
]);

export const dealStageHistory = pgTable("deal_stage_history", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	dealId: uuid("deal_id").notNull(),
	oldStageId: uuid("old_stage_id"),
	newStageId: uuid("new_stage_id").notNull(),
	movedAt: timestamp("moved_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	movedBy: uuid("moved_by"),
}, (table) => [
	foreignKey({
		columns: [table.dealId],
		foreignColumns: [deals.id],
		name: "deal_stage_history_deal_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.movedBy],
		foreignColumns: [users.id],
		name: "deal_stage_history_moved_by_fkey"
	}),
	foreignKey({
		columns: [table.newStageId],
		foreignColumns: [pipelineStages.id],
		name: "deal_stage_history_new_stage_id_fkey"
	}),
	foreignKey({
		columns: [table.oldStageId],
		foreignColumns: [pipelineStages.id],
		name: "deal_stage_history_old_stage_id_fkey"
	}),
]);

export const emailSequences = pgTable("email_sequences", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: varchar({ length: 255 }).notNull(),
	status: varchar({ length: 50 }).default('draft'),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	smtpConfigId: uuid("smtp_config_id"),
	dailySendLimit: integer("daily_send_limit").default(50),
	senderEmail: varchar("sender_email"),
}, (table) => [
	foreignKey({
		columns: [table.smtpConfigId],
		foreignColumns: [smtpConfigs.id],
		name: "email_sequences_smtp_config_id_fkey"
	}).onDelete("set null"),
]);

export const campaigns = pgTable("campaigns", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: varchar({ length: 255 }).notNull(),
	type: varchar({ length: 50 }),
	status: varchar({ length: 50 }).default('planned'),
	budget: numeric({ precision: 15, scale: 2 }),
	expectedRevenue: numeric("expected_revenue", { precision: 15, scale: 2 }),
	startDate: date("start_date"),
	endDate: date("end_date"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	description: text(),
	spent: numeric({ precision: 15, scale: 2 }).default('0'),
	reach: integer().default(0),
	leadsGenerated: integer("leads_generated").default(0),
	owner: varchar({ length: 255 }),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "campaigns_tenant_id_fkey"
	}).onDelete("cascade"),
]);

export const permissions = pgTable("permissions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	slug: varchar({ length: 100 }).notNull(),
	description: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	unique("permissions_slug_key").on(table.slug),
]);

export const notes = pgTable("notes", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	body: text().notNull(),
	entityType: varchar("entity_type", { length: 50 }),
	entityId: uuid("entity_id").notNull(),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.createdBy],
		foreignColumns: [users.id],
		name: "notes_created_by_fkey"
	}),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "notes_tenant_id_fkey"
	}).onDelete("cascade"),
]);

export const pipelines = pgTable("pipelines", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: varchar({ length: 100 }).notNull(),
	isDefault: boolean("is_default").default(false),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "pipelines_tenant_id_fkey"
	}).onDelete("cascade"),
]);

export const leadLists = pgTable("lead_lists", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: varchar({ length: 100 }).notNull(),
	description: text(),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
});

export const leadScores = pgTable("lead_scores", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	leadId: uuid("lead_id").notNull(),
	agentId: uuid("agent_id"),
	frameworkType: varchar("framework_type", { length: 20 }).notNull(),
	score: numeric({ precision: 10, scale: 2 }).default('0').notNull(),
	data: jsonb().notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	index("idx_lead_scores_lead_id").using("btree", table.leadId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
		columns: [table.agentId],
		foreignColumns: [users.id],
		name: "lead_scores_agent_id_fkey"
	}),
	foreignKey({
		columns: [table.leadId],
		foreignColumns: [leads.id],
		name: "lead_scores_lead_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "lead_scores_tenant_id_fkey"
	}),
]);

export const salesGoals = pgTable("sales_goals", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	userId: uuid("user_id"),
	pipelineId: uuid("pipeline_id"),
	goalAmount: numeric("goal_amount", { precision: 15, scale: 2 }).notNull(),
	periodStart: date("period_start").notNull(),
	periodEnd: date("period_end").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.pipelineId],
		foreignColumns: [pipelines.id],
		name: "sales_goals_pipeline_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "sales_goals_tenant_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.userId],
		foreignColumns: [users.id],
		name: "sales_goals_user_id_fkey"
	}).onDelete("cascade"),
]);

export const roles = pgTable("roles", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id"),
	name: varchar({ length: 100 }).notNull(),
	description: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "roles_tenant_id_fkey"
	}).onDelete("cascade"),
]);

export const scoringRules = pgTable("scoring_rules", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id"),
	ruleName: varchar("rule_name", { length: 255 }).notNull(),
	fieldName: varchar("field_name", { length: 100 }).notNull(),
	condition: varchar({ length: 50 }).notNull(),
	value: varchar({ length: 255 }),
	points: integer().default(0).notNull(),
	isActive: boolean("is_active").default(true),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	index("idx_scoring_rules_tenant_id").using("btree", table.tenantId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "scoring_rules_tenant_id_fkey"
	}).onDelete("cascade"),
]);

export const sequenceLogs = pgTable("sequence_logs", {
	id: serial().primaryKey().notNull(),
	enrollmentId: uuid("enrollment_id"),
	stepId: uuid("step_id"),
	eventType: varchar("event_type", { length: 50 }),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	smtpConfigId: uuid("smtp_config_id"),
}, (table) => [
	foreignKey({
		columns: [table.enrollmentId],
		foreignColumns: [sequenceEnrollments.id],
		name: "sequence_logs_enrollment_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.smtpConfigId],
		foreignColumns: [smtpConfigs.id],
		name: "sequence_logs_smtp_config_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.stepId],
		foreignColumns: [sequenceSteps.id],
		name: "sequence_logs_step_id_fkey"
	}).onDelete("set null"),
]);

export const scoringRuleOverrides = pgTable("scoring_rule_overrides", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	ruleId: uuid("rule_id").notNull(),
	isActive: boolean("is_active").default(true),
	pointsOverride: integer("points_override"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.ruleId],
		foreignColumns: [scoringRules.id],
		name: "scoring_rule_overrides_rule_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "scoring_rule_overrides_tenant_id_fkey"
	}).onDelete("cascade"),
	unique("scoring_rule_overrides_tenant_id_rule_id_key").on(table.ruleId, table.tenantId),
]);

export const users = pgTable("users", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id"),
	email: varchar({ length: 255 }).notNull(),
	passwordHash: varchar("password_hash", { length: 255 }).notNull(),
	firstName: varchar("first_name", { length: 100 }),
	lastName: varchar("last_name", { length: 100 }),
	avatar: varchar({ length: 255 }),
	isSuperAdmin: boolean("is_super_admin").default(false),
	isPlatformAdmin: boolean("is_platform_admin").default(false),
	isActive: boolean("is_active").default(true),
	lastLogin: timestamp("last_login", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	roleId: uuid("role_id"),
}, (table) => [
	foreignKey({
		columns: [table.roleId],
		foreignColumns: [roles.id],
		name: "users_role_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "users_tenant_id_fkey"
	}).onDelete("cascade"),
	unique("users_email_key").on(table.email),
]);

export const smtpConfigs = pgTable("smtp_configs", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id"),
	providerName: varchar("provider_name", { length: 100 }).notNull(),
	smtpHost: varchar("smtp_host", { length: 255 }).notNull(),
	smtpPort: integer("smtp_port").notNull(),
	smtpUser: varchar("smtp_user", { length: 255 }).notNull(),
	smtpPass: text("smtp_pass").notNull(),
	fromEmail: varchar("from_email", { length: 255 }).notNull(),
	fromName: varchar("from_name", { length: 255 }),
	encryption: varchar({ length: 20 }).default('tls'),
	isActive: boolean("is_active").default(true),
	isDefault: boolean("is_default").default(false),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	providerLimit: integer("provider_limit").default(500),
	senderEmails: jsonb("sender_emails").default([]),
});

export const userCustomPermissions = pgTable("user_custom_permissions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id"),
	permissionId: uuid("permission_id"),
	action: varchar({ length: 10 }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.permissionId],
		foreignColumns: [permissions.id],
		name: "user_custom_permissions_permission_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.userId],
		foreignColumns: [users.id],
		name: "user_custom_permissions_user_id_fkey"
	}).onDelete("cascade"),
	unique("user_custom_permissions_user_permission_unique").on(table.permissionId, table.userId),
	check("user_custom_permissions_action_check", sql`(action)::text = ANY (ARRAY[('GRANT'::character varying)::text, ('REVOKE'::character varying)::text])`),
]);

export const tickets = pgTable("tickets", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	subject: varchar({ length: 255 }).notNull(),
	description: text(),
	priority: varchar({ length: 20 }).default('low'),
	status: varchar({ length: 50 }).default('open'),
	contactId: uuid("contact_id"),
	assignedTo: uuid("assigned_to"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	ticketNumber: varchar("ticket_number", { length: 100 }),
	source: varchar({ length: 50 }).default('Manual'),
	category: varchar({ length: 100 }),
	productId: uuid("product_id"),
	createdBy: uuid("created_by"),
	closedAt: timestamp("closed_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	foreignKey({
		columns: [table.assignedTo],
		foreignColumns: [users.id],
		name: "tickets_assigned_to_fkey"
	}),
	foreignKey({
		columns: [table.contactId],
		foreignColumns: [contacts.id],
		name: "tickets_contact_id_fkey"
	}),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "tickets_tenant_id_fkey"
	}).onDelete("cascade"),
	unique("tickets_ticket_number_key").on(table.ticketNumber),
]);

export const tenants = pgTable("tenants", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: varchar({ length: 255 }).notNull(),
	subdomain: varchar({ length: 100 }).notNull(),
	plan: varchar({ length: 50 }).default('free'),
	status: varchar({ length: 50 }).default('active'),
	settings: jsonb().default({}),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	publicApiKey: uuid("public_api_key").defaultRandom(),
	publicTicketApiKey: uuid("public_ticket_api_key"),
}, (table) => [
	index("idx_tenants_public_api_key").using("btree", table.publicApiKey.asc().nullsLast().op("uuid_ops")),
	unique("tenants_public_api_key_key").on(table.publicApiKey),
	unique("tenants_subdomain_key").on(table.subdomain),
]);

export const sequenceSteps = pgTable("sequence_steps", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	sequenceId: uuid("sequence_id"),
	stepType: varchar("step_type", { length: 50 }).notNull(),
	orderIndex: integer("order_index").notNull(),
	subject: varchar({ length: 255 }),
	body: text(),
	delayDays: integer("delay_days").default(0),
	delayHours: integer("delay_hours").default(0),
	conditionType: varchar("condition_type", { length: 50 }),
	conditionValue: varchar("condition_value", { length: 255 }),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	delayMinutes: integer("delay_minutes").default(0),
	trueStepIndex: integer("true_step_index"),
	falseStepIndex: integer("false_step_index"),
	nextStepIndex: integer("next_step_index"),
}, (table) => [
	foreignKey({
		columns: [table.sequenceId],
		foreignColumns: [emailSequences.id],
		name: "sequence_steps_sequence_id_fkey"
	}).onDelete("cascade"),
]);

export const tasks = pgTable("tasks", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	title: varchar({ length: 255 }).notNull(),
	description: text(),
	priority: varchar({ length: 50 }).default('Medium'),
	status: varchar({ length: 50 }).default('todo'),
	dueDate: timestamp("due_date", { mode: 'string' }),
	assignedTo: uuid("assigned_to"),
	customerId: uuid("customer_id"),
	contactId: uuid("contact_id"),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	index("idx_tasks_assigned_to").using("btree", table.assignedTo.asc().nullsLast().op("uuid_ops")),
	index("idx_tasks_status").using("btree", table.status.asc().nullsLast().op("text_ops")),
	index("idx_tasks_tenant_id").using("btree", table.tenantId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
		columns: [table.assignedTo],
		foreignColumns: [users.id],
		name: "tasks_assigned_to_fkey"
	}),
	foreignKey({
		columns: [table.contactId],
		foreignColumns: [contacts.id],
		name: "tasks_contact_id_fkey"
	}),
	foreignKey({
		columns: [table.createdBy],
		foreignColumns: [users.id],
		name: "tasks_created_by_fkey"
	}),
	foreignKey({
		columns: [table.customerId],
		foreignColumns: [customers.id],
		name: "tasks_customer_id_fkey"
	}),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "tasks_tenant_id_fkey"
	}),
]);

export const scoringFrameworkConfigs = pgTable("scoring_framework_configs", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	activeFramework: varchar("active_framework", { length: 20 }).default('BANT').notNull(),
	weights: jsonb().notNull(),
	layerWeights: jsonb("layer_weights").default({ "manual": 50, "automated": 50 }).notNull(),
	thresholds: jsonb().default({ "hot": 80, "warm": 40 }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "scoring_framework_configs_tenant_id_fkey"
	}).onDelete("cascade"),
	unique("scoring_framework_configs_tenant_id_key").on(table.tenantId),
]);

export const leadStatusOverrides = pgTable("lead_status_overrides", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	statusId: uuid("status_id").notNull(),
	isActive: boolean("is_active").default(true),
	customLabel: varchar("custom_label", { length: 50 }),
	customColor: varchar("custom_color", { length: 20 }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.statusId],
		foreignColumns: [leadStatuses.id],
		name: "lead_status_overrides_status_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "lead_status_overrides_tenant_id_fkey"
	}).onDelete("cascade"),
	unique("lead_status_overrides_tenant_id_status_id_key").on(table.statusId, table.tenantId),
]);

export const sequenceEnrollments = pgTable("sequence_enrollments", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	sequenceId: uuid("sequence_id"),
	leadId: uuid("lead_id").notNull(),
	currentStepId: uuid("current_step_id"),
	status: varchar({ length: 50 }).default('enrolled'),
	nextRunAt: timestamp("next_run_at", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.currentStepId],
		foreignColumns: [sequenceSteps.id],
		name: "sequence_enrollments_current_step_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.sequenceId],
		foreignColumns: [emailSequences.id],
		name: "sequence_enrollments_sequence_id_fkey"
	}).onDelete("cascade"),
	unique("sequence_enrollments_sequence_id_lead_id_key").on(table.leadId, table.sequenceId),
]);

export const activities = pgTable("activities", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	type: varchar({ length: 50 }).notNull(),
	subject: varchar({ length: 255 }),
	description: text(),
	occurredAt: timestamp("occurred_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	durationMinutes: integer("duration_minutes"),
	dealId: uuid("deal_id"),
	contactId: uuid("contact_id"),
	leadId: uuid("lead_id"),
	customerId: uuid("customer_id"),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	callDirection: varchar("call_direction", { length: 20 }),
	callOutcome: varchar("call_outcome", { length: 50 }),
	nextFollowUp: timestamp("next_follow_up", { withTimezone: true, mode: 'string' }),
	ticketId: uuid("ticket_id"),
}, (table) => [
	foreignKey({
		columns: [table.contactId],
		foreignColumns: [contacts.id],
		name: "activities_contact_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.createdBy],
		foreignColumns: [users.id],
		name: "activities_created_by_fkey"
	}),
	foreignKey({
		columns: [table.customerId],
		foreignColumns: [customers.id],
		name: "activities_customer_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.dealId],
		foreignColumns: [deals.id],
		name: "activities_deal_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.leadId],
		foreignColumns: [leads.id],
		name: "activities_lead_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "activities_tenant_id_fkey"
	}).onDelete("cascade"),
]);

export const leads = pgTable("leads", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	firstName: varchar("first_name", { length: 100 }),
	lastName: varchar("last_name", { length: 100 }),
	email: varchar({ length: 255 }),
	phone: varchar({ length: 50 }),
	companyName: varchar("company_name", { length: 255 }),
	source: varchar({ length: 100 }),
	status: varchar({ length: 50 }).default('new'),
	ownerId: uuid("owner_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	currentScore: numeric("current_score", { precision: 10, scale: 2 }).default('0'),
	leadQuality: varchar("lead_quality", { length: 20 }).default('cold'),
	lastScoredAt: timestamp("last_scored_at", { withTimezone: true, mode: 'string' }),
	scoringType: varchar("scoring_type", { length: 20 }).default('automated'),
	jobTitle: varchar("job_title", { length: 255 }),
	industry: varchar({ length: 255 }),
	companySize: varchar("company_size", { length: 50 }),
	annualRevenue: varchar("annual_revenue", { length: 100 }),
	country: varchar({ length: 100 }),
	website: varchar({ length: 255 }),
	campaignId: uuid("campaign_id"),
	disqualificationReason: text("disqualification_reason"),
	disqualifiedAt: timestamp("disqualified_at", { withTimezone: true, mode: 'string' }),
	deletedAt: timestamp("deleted_at", { withTimezone: true, mode: 'string' }),
	subStatus: varchar("sub_status", { length: 50 }),
	createdBy: uuid("created_by"),
}, (table) => [
	index("idx_leads_current_score").using("btree", table.currentScore.asc().nullsLast().op("numeric_ops")),
	foreignKey({
		columns: [table.createdBy],
		foreignColumns: [users.id],
		name: "leads_created_by_fkey"
	}),
	foreignKey({
		columns: [table.ownerId],
		foreignColumns: [users.id],
		name: "leads_owner_id_fkey"
	}).onDelete("set null"),
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "leads_tenant_id_fkey"
	}).onDelete("cascade"),
	pgPolicy("tenant_isolation_policy", { as: "permissive", for: "all", to: ["public"], using: sql`(tenant_id = current_tenant_id())` }),
]);

export const products = pgTable("products", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: varchar({ length: 255 }).notNull(),
	sku: varchar({ length: 100 }),
	description: text(),
	unitPrice: numeric("unit_price", { precision: 15, scale: 2 }).default('0').notNull(),
	isActive: boolean("is_active").default(true),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.tenantId],
		foreignColumns: [tenants.id],
		name: "products_tenant_id_fkey"
	}).onDelete("cascade"),
]);

export const rolePermissions = pgTable("role_permissions", {
	roleId: uuid("role_id").notNull(),
	permissionId: uuid("permission_id").notNull(),
}, (table) => [
	foreignKey({
		columns: [table.permissionId],
		foreignColumns: [permissions.id],
		name: "role_permissions_permission_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.roleId],
		foreignColumns: [roles.id],
		name: "role_permissions_role_id_fkey"
	}).onDelete("cascade"),
	primaryKey({ columns: [table.permissionId, table.roleId], name: "role_permissions_pkey" }),
]);

export const contactListMembers = pgTable("contact_list_members", {
	listId: uuid("list_id").notNull(),
	contactId: uuid("contact_id").notNull(),
	addedAt: timestamp("added_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
		columns: [table.contactId],
		foreignColumns: [contacts.id],
		name: "contact_list_members_contact_id_fkey"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.listId],
		foreignColumns: [contactLists.id],
		name: "contact_list_members_list_id_fkey"
	}).onDelete("cascade"),
	primaryKey({ columns: [table.contactId, table.listId], name: "contact_list_members_pkey" }),
]);
export const tenantCredits = pgTable("tenant_credits", {
	id: uuid("id")
		.default(sql`gen_random_uuid()`)
		.primaryKey(),

	tenantId: uuid("tenant_id")
		.notNull()
		.unique()
		.references(() => tenants.id, {
			onDelete: "cascade",
		}),

	creditBalance: integer("credit_balance")
		.notNull()
		.default(0),

	createdAt: timestamp("created_at", {
		withTimezone: true,
		mode: "string",
	}).default(sql`CURRENT_TIMESTAMP`),

	updatedAt: timestamp("updated_at", {
		withTimezone: true,
		mode: "string",
	}).default(sql`CURRENT_TIMESTAMP`),
});
export const creditLogs = pgTable("credit_logs", {
	id: uuid("id")
		.default(sql`gen_random_uuid()`)
		.primaryKey(),

	tenantId: uuid("tenant_id")
		.notNull()
		.references(() => tenants.id, {
			onDelete: "cascade",
		}),

	userId: uuid("user_id")
		.references(() => users.id, {
			onDelete: "set null",
		}),

	amount: integer("amount").notNull(),

	transactionType: varchar("transaction_type", {
		length: 50,
	}).notNull(),

	description: text("description"),

	createdAt: timestamp("created_at", {
		withTimezone: true,
		mode: "string",
	}).default(sql`CURRENT_TIMESTAMP`),
});
export const servicePricing = pgTable("service_pricing", {
	id: uuid("id")
		.default(sql`gen_random_uuid()`)
		.primaryKey(),

	serviceName: varchar("service_name", {
		length: 100,
	})
		.notNull()
		.unique(),

	costInCredits: integer("cost_in_credits").notNull(),

	isActive: boolean("is_active")
		.notNull()
		.default(true),

	createdAt: timestamp("created_at", {
		withTimezone: true,
		mode: "string",
	}).default(sql`CURRENT_TIMESTAMP`),

	updatedAt: timestamp("updated_at", {
		withTimezone: true,
		mode: "string",
	}).default(sql`CURRENT_TIMESTAMP`),
});
export const creditSettings = pgTable("credit_settings", {
	key: varchar("key", {
		length: 255,
	}).primaryKey(),

	value: varchar("value", {
		length: 255,
	}).notNull(),

	updatedAt: timestamp("updated_at", {
		withTimezone: true,
		mode: "string",
	}).default(sql`CURRENT_TIMESTAMP`),
});