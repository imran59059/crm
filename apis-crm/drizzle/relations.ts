import { relations } from "drizzle-orm/relations";
import { contacts, deals, customers, leads, users, pipelines, pipelineStages, tenants, leadStatuses, campaigns, campaignTargets, customFieldDefinitions, files, customFieldValues, dealProducts, products, auditLogs, campaignMembers, leadListMembers, leadLists, contactLists, dealStageHistory, smtpConfigs, emailSequences, notes, leadScores, salesGoals, roles, scoringRules, sequenceEnrollments, sequenceLogs, sequenceSteps, scoringRuleOverrides, permissions, userCustomPermissions, tickets, tasks, scoringFrameworkConfigs, leadStatusOverrides, activities, rolePermissions, contactListMembers } from "./schema";

export const dealsRelations = relations(deals, ({one, many}) => ({
	contact: one(contacts, {
		fields: [deals.contactId],
		references: [contacts.id]
	}),
	customer: one(customers, {
		fields: [deals.customerId],
		references: [customers.id]
	}),
	lead: one(leads, {
		fields: [deals.leadId],
		references: [leads.id]
	}),
	user: one(users, {
		fields: [deals.ownerId],
		references: [users.id]
	}),
	pipeline: one(pipelines, {
		fields: [deals.pipelineId],
		references: [pipelines.id]
	}),
	pipelineStage: one(pipelineStages, {
		fields: [deals.stageId],
		references: [pipelineStages.id]
	}),
	tenant: one(tenants, {
		fields: [deals.tenantId],
		references: [tenants.id]
	}),
	dealProducts: many(dealProducts),
	dealStageHistories: many(dealStageHistory),
	activities: many(activities),
}));

export const contactsRelations = relations(contacts, ({one, many}) => ({
	deals: many(deals),
	customer: one(customers, {
		fields: [contacts.customerId],
		references: [customers.id]
	}),
	user: one(users, {
		fields: [contacts.ownerId],
		references: [users.id]
	}),
	tenant: one(tenants, {
		fields: [contacts.tenantId],
		references: [tenants.id]
	}),
	campaignMembers: many(campaignMembers),
	tickets: many(tickets),
	tasks: many(tasks),
	activities: many(activities),
	contactListMembers: many(contactListMembers),
}));

export const customersRelations = relations(customers, ({one, many}) => ({
	deals: many(deals),
	contacts: many(contacts),
	user: one(users, {
		fields: [customers.ownerId],
		references: [users.id]
	}),
	tenant: one(tenants, {
		fields: [customers.tenantId],
		references: [tenants.id]
	}),
	tasks: many(tasks),
	activities: many(activities),
}));

export const leadsRelations = relations(leads, ({one, many}) => ({
	deals: many(deals),
	campaignMembers: many(campaignMembers),
	leadListMembers: many(leadListMembers),
	leadScores: many(leadScores),
	activities: many(activities),
	user_createdBy: one(users, {
		fields: [leads.createdBy],
		references: [users.id],
		relationName: "leads_createdBy_users_id"
	}),
	user_ownerId: one(users, {
		fields: [leads.ownerId],
		references: [users.id],
		relationName: "leads_ownerId_users_id"
	}),
	tenant: one(tenants, {
		fields: [leads.tenantId],
		references: [tenants.id]
	}),
}));

export const usersRelations = relations(users, ({one, many}) => ({
	deals: many(deals),
	contacts: many(contacts),
	files: many(files),
	auditLogs: many(auditLogs),
	customers: many(customers),
	contactLists: many(contactLists),
	dealStageHistories: many(dealStageHistory),
	notes: many(notes),
	leadScores: many(leadScores),
	salesGoals: many(salesGoals),
	role: one(roles, {
		fields: [users.roleId],
		references: [roles.id]
	}),
	tenant: one(tenants, {
		fields: [users.tenantId],
		references: [tenants.id]
	}),
	userCustomPermissions: many(userCustomPermissions),
	tickets: many(tickets),
	tasks_assignedTo: many(tasks, {
		relationName: "tasks_assignedTo_users_id"
	}),
	tasks_createdBy: many(tasks, {
		relationName: "tasks_createdBy_users_id"
	}),
	activities: many(activities),
	leads_createdBy: many(leads, {
		relationName: "leads_createdBy_users_id"
	}),
	leads_ownerId: many(leads, {
		relationName: "leads_ownerId_users_id"
	}),
}));

export const pipelinesRelations = relations(pipelines, ({one, many}) => ({
	deals: many(deals),
	pipelineStages: many(pipelineStages),
	tenant: one(tenants, {
		fields: [pipelines.tenantId],
		references: [tenants.id]
	}),
	salesGoals: many(salesGoals),
}));

export const pipelineStagesRelations = relations(pipelineStages, ({one, many}) => ({
	deals: many(deals),
	pipeline: one(pipelines, {
		fields: [pipelineStages.pipelineId],
		references: [pipelines.id]
	}),
	tenant: one(tenants, {
		fields: [pipelineStages.tenantId],
		references: [tenants.id]
	}),
	dealStageHistories_newStageId: many(dealStageHistory, {
		relationName: "dealStageHistory_newStageId_pipelineStages_id"
	}),
	dealStageHistories_oldStageId: many(dealStageHistory, {
		relationName: "dealStageHistory_oldStageId_pipelineStages_id"
	}),
}));

export const tenantsRelations = relations(tenants, ({many}) => ({
	deals: many(deals),
	leadStatuses: many(leadStatuses),
	pipelineStages: many(pipelineStages),
	contacts: many(contacts),
	customFieldDefinitions: many(customFieldDefinitions),
	files: many(files),
	auditLogs: many(auditLogs),
	customers: many(customers),
	contactLists: many(contactLists),
	campaigns: many(campaigns),
	notes: many(notes),
	pipelines: many(pipelines),
	leadScores: many(leadScores),
	salesGoals: many(salesGoals),
	roles: many(roles),
	scoringRules: many(scoringRules),
	scoringRuleOverrides: many(scoringRuleOverrides),
	users: many(users),
	tickets: many(tickets),
	tasks: many(tasks),
	scoringFrameworkConfigs: many(scoringFrameworkConfigs),
	leadStatusOverrides: many(leadStatusOverrides),
	activities: many(activities),
	leads: many(leads),
	products: many(products),
}));

export const leadStatusesRelations = relations(leadStatuses, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [leadStatuses.tenantId],
		references: [tenants.id]
	}),
	leadStatusOverrides: many(leadStatusOverrides),
}));

export const campaignTargetsRelations = relations(campaignTargets, ({one}) => ({
	campaign: one(campaigns, {
		fields: [campaignTargets.campaignId],
		references: [campaigns.id]
	}),
}));

export const campaignsRelations = relations(campaigns, ({one, many}) => ({
	campaignTargets: many(campaignTargets),
	campaignMembers: many(campaignMembers),
	tenant: one(tenants, {
		fields: [campaigns.tenantId],
		references: [tenants.id]
	}),
}));

export const customFieldDefinitionsRelations = relations(customFieldDefinitions, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [customFieldDefinitions.tenantId],
		references: [tenants.id]
	}),
	customFieldValues: many(customFieldValues),
}));

export const filesRelations = relations(files, ({one}) => ({
	tenant: one(tenants, {
		fields: [files.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [files.uploadedBy],
		references: [users.id]
	}),
}));

export const customFieldValuesRelations = relations(customFieldValues, ({one}) => ({
	customFieldDefinition: one(customFieldDefinitions, {
		fields: [customFieldValues.definitionId],
		references: [customFieldDefinitions.id]
	}),
}));

export const dealProductsRelations = relations(dealProducts, ({one}) => ({
	deal: one(deals, {
		fields: [dealProducts.dealId],
		references: [deals.id]
	}),
	product: one(products, {
		fields: [dealProducts.productId],
		references: [products.id]
	}),
}));

export const productsRelations = relations(products, ({one, many}) => ({
	dealProducts: many(dealProducts),
	tenant: one(tenants, {
		fields: [products.tenantId],
		references: [tenants.id]
	}),
}));

export const auditLogsRelations = relations(auditLogs, ({one}) => ({
	tenant: one(tenants, {
		fields: [auditLogs.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [auditLogs.userId],
		references: [users.id]
	}),
}));

export const campaignMembersRelations = relations(campaignMembers, ({one}) => ({
	campaign: one(campaigns, {
		fields: [campaignMembers.campaignId],
		references: [campaigns.id]
	}),
	contact: one(contacts, {
		fields: [campaignMembers.contactId],
		references: [contacts.id]
	}),
	lead: one(leads, {
		fields: [campaignMembers.leadId],
		references: [leads.id]
	}),
}));

export const leadListMembersRelations = relations(leadListMembers, ({one}) => ({
	lead: one(leads, {
		fields: [leadListMembers.leadId],
		references: [leads.id]
	}),
	leadList: one(leadLists, {
		fields: [leadListMembers.listId],
		references: [leadLists.id]
	}),
}));

export const leadListsRelations = relations(leadLists, ({many}) => ({
	leadListMembers: many(leadListMembers),
}));

export const contactListsRelations = relations(contactLists, ({one, many}) => ({
	user: one(users, {
		fields: [contactLists.createdBy],
		references: [users.id]
	}),
	tenant: one(tenants, {
		fields: [contactLists.tenantId],
		references: [tenants.id]
	}),
	contactListMembers: many(contactListMembers),
}));

export const dealStageHistoryRelations = relations(dealStageHistory, ({one}) => ({
	deal: one(deals, {
		fields: [dealStageHistory.dealId],
		references: [deals.id]
	}),
	user: one(users, {
		fields: [dealStageHistory.movedBy],
		references: [users.id]
	}),
	pipelineStage_newStageId: one(pipelineStages, {
		fields: [dealStageHistory.newStageId],
		references: [pipelineStages.id],
		relationName: "dealStageHistory_newStageId_pipelineStages_id"
	}),
	pipelineStage_oldStageId: one(pipelineStages, {
		fields: [dealStageHistory.oldStageId],
		references: [pipelineStages.id],
		relationName: "dealStageHistory_oldStageId_pipelineStages_id"
	}),
}));

export const emailSequencesRelations = relations(emailSequences, ({one, many}) => ({
	smtpConfig: one(smtpConfigs, {
		fields: [emailSequences.smtpConfigId],
		references: [smtpConfigs.id]
	}),
	sequenceSteps: many(sequenceSteps),
	sequenceEnrollments: many(sequenceEnrollments),
}));

export const smtpConfigsRelations = relations(smtpConfigs, ({many}) => ({
	emailSequences: many(emailSequences),
	sequenceLogs: many(sequenceLogs),
}));

export const notesRelations = relations(notes, ({one}) => ({
	user: one(users, {
		fields: [notes.createdBy],
		references: [users.id]
	}),
	tenant: one(tenants, {
		fields: [notes.tenantId],
		references: [tenants.id]
	}),
}));

export const leadScoresRelations = relations(leadScores, ({one}) => ({
	user: one(users, {
		fields: [leadScores.agentId],
		references: [users.id]
	}),
	lead: one(leads, {
		fields: [leadScores.leadId],
		references: [leads.id]
	}),
	tenant: one(tenants, {
		fields: [leadScores.tenantId],
		references: [tenants.id]
	}),
}));

export const salesGoalsRelations = relations(salesGoals, ({one}) => ({
	pipeline: one(pipelines, {
		fields: [salesGoals.pipelineId],
		references: [pipelines.id]
	}),
	tenant: one(tenants, {
		fields: [salesGoals.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [salesGoals.userId],
		references: [users.id]
	}),
}));

export const rolesRelations = relations(roles, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [roles.tenantId],
		references: [tenants.id]
	}),
	users: many(users),
	rolePermissions: many(rolePermissions),
}));

export const scoringRulesRelations = relations(scoringRules, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [scoringRules.tenantId],
		references: [tenants.id]
	}),
	scoringRuleOverrides: many(scoringRuleOverrides),
}));

export const sequenceLogsRelations = relations(sequenceLogs, ({one}) => ({
	sequenceEnrollment: one(sequenceEnrollments, {
		fields: [sequenceLogs.enrollmentId],
		references: [sequenceEnrollments.id]
	}),
	smtpConfig: one(smtpConfigs, {
		fields: [sequenceLogs.smtpConfigId],
		references: [smtpConfigs.id]
	}),
	sequenceStep: one(sequenceSteps, {
		fields: [sequenceLogs.stepId],
		references: [sequenceSteps.id]
	}),
}));

export const sequenceEnrollmentsRelations = relations(sequenceEnrollments, ({one, many}) => ({
	sequenceLogs: many(sequenceLogs),
	sequenceStep: one(sequenceSteps, {
		fields: [sequenceEnrollments.currentStepId],
		references: [sequenceSteps.id]
	}),
	emailSequence: one(emailSequences, {
		fields: [sequenceEnrollments.sequenceId],
		references: [emailSequences.id]
	}),
}));

export const sequenceStepsRelations = relations(sequenceSteps, ({one, many}) => ({
	sequenceLogs: many(sequenceLogs),
	emailSequence: one(emailSequences, {
		fields: [sequenceSteps.sequenceId],
		references: [emailSequences.id]
	}),
	sequenceEnrollments: many(sequenceEnrollments),
}));

export const scoringRuleOverridesRelations = relations(scoringRuleOverrides, ({one}) => ({
	scoringRule: one(scoringRules, {
		fields: [scoringRuleOverrides.ruleId],
		references: [scoringRules.id]
	}),
	tenant: one(tenants, {
		fields: [scoringRuleOverrides.tenantId],
		references: [tenants.id]
	}),
}));

export const userCustomPermissionsRelations = relations(userCustomPermissions, ({one}) => ({
	permission: one(permissions, {
		fields: [userCustomPermissions.permissionId],
		references: [permissions.id]
	}),
	user: one(users, {
		fields: [userCustomPermissions.userId],
		references: [users.id]
	}),
}));

export const permissionsRelations = relations(permissions, ({many}) => ({
	userCustomPermissions: many(userCustomPermissions),
	rolePermissions: many(rolePermissions),
}));

export const ticketsRelations = relations(tickets, ({one}) => ({
	user: one(users, {
		fields: [tickets.assignedTo],
		references: [users.id]
	}),
	contact: one(contacts, {
		fields: [tickets.contactId],
		references: [contacts.id]
	}),
	tenant: one(tenants, {
		fields: [tickets.tenantId],
		references: [tenants.id]
	}),
}));

export const tasksRelations = relations(tasks, ({one}) => ({
	user_assignedTo: one(users, {
		fields: [tasks.assignedTo],
		references: [users.id],
		relationName: "tasks_assignedTo_users_id"
	}),
	contact: one(contacts, {
		fields: [tasks.contactId],
		references: [contacts.id]
	}),
	user_createdBy: one(users, {
		fields: [tasks.createdBy],
		references: [users.id],
		relationName: "tasks_createdBy_users_id"
	}),
	customer: one(customers, {
		fields: [tasks.customerId],
		references: [customers.id]
	}),
	tenant: one(tenants, {
		fields: [tasks.tenantId],
		references: [tenants.id]
	}),
}));

export const scoringFrameworkConfigsRelations = relations(scoringFrameworkConfigs, ({one}) => ({
	tenant: one(tenants, {
		fields: [scoringFrameworkConfigs.tenantId],
		references: [tenants.id]
	}),
}));

export const leadStatusOverridesRelations = relations(leadStatusOverrides, ({one}) => ({
	leadStatus: one(leadStatuses, {
		fields: [leadStatusOverrides.statusId],
		references: [leadStatuses.id]
	}),
	tenant: one(tenants, {
		fields: [leadStatusOverrides.tenantId],
		references: [tenants.id]
	}),
}));

export const activitiesRelations = relations(activities, ({one}) => ({
	contact: one(contacts, {
		fields: [activities.contactId],
		references: [contacts.id]
	}),
	user: one(users, {
		fields: [activities.createdBy],
		references: [users.id]
	}),
	customer: one(customers, {
		fields: [activities.customerId],
		references: [customers.id]
	}),
	deal: one(deals, {
		fields: [activities.dealId],
		references: [deals.id]
	}),
	lead: one(leads, {
		fields: [activities.leadId],
		references: [leads.id]
	}),
	tenant: one(tenants, {
		fields: [activities.tenantId],
		references: [tenants.id]
	}),
}));

export const rolePermissionsRelations = relations(rolePermissions, ({one}) => ({
	permission: one(permissions, {
		fields: [rolePermissions.permissionId],
		references: [permissions.id]
	}),
	role: one(roles, {
		fields: [rolePermissions.roleId],
		references: [roles.id]
	}),
}));

export const contactListMembersRelations = relations(contactListMembers, ({one}) => ({
	contact: one(contacts, {
		fields: [contactListMembers.contactId],
		references: [contacts.id]
	}),
	contactList: one(contactLists, {
		fields: [contactListMembers.listId],
		references: [contactLists.id]
	}),
}));