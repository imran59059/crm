# Permission Naming Convention Analysis

## Current vs Recommended

### ✅ CORRECT (Keep as is):
```
create_contact    ✅ (singular - creating ONE contact)
edit_contact      ✅ (singular - editing ONE contact)
delete_contact    ✅ (singular - deleting ONE contact)
import_contact    ✅ (singular - import action)
export_contact    ✅ (singular - export action)
assign_lead       ✅ (singular - assigning ONE lead)
convert_lead      ✅ (singular - converting ONE lead)
close_ticket      ✅ (singular - closing ONE ticket)
```

### ⚠️ SHOULD BE PLURAL (List/Collection Access):
```
view_contact      → view_contacts     (viewing LIST of contacts)
view_company      → view_companies    (viewing LIST of companies)
view_deal         → view_deals        (viewing LIST of deals)
view_lead         → view_leads        (viewing LIST of leads)
view_task         → view_tasks        (viewing LIST of tasks)
view_campaign     → view_campaigns    (viewing LIST of campaigns)
view_ticket       → view_tickets      (viewing LIST of tickets)
view_product      → view_products     (viewing LIST of products)
view_pipeline     → view_pipelines    (viewing LIST of pipelines)
view_user         → view_users        (viewing LIST of users)
view_role         → view_roles        (viewing LIST of roles)
view_document     → view_documents    (viewing LIST of documents)
view_email        → view_emails       (viewing LIST of emails)
view_event        → view_events       (viewing LIST of events)
view_note         → view_notes        (viewing LIST of notes)
```

### 🤔 SPECIAL CASES:
```
view_reports      ✅ (already plural - correct!)
view_calendar     ✅ (calendar is singular concept)
view_audit_logs   ✅ (already plural - correct!)
manage_settings   ✅ (settings is always plural)
manage_users      ✅ (managing collection)
manage_roles      ✅ (managing collection)
```

## Recommendation:

### Option 1: Add Both (More Granular)
```sql
-- List permissions (plural)
view_contacts, view_companies, view_deals, etc.

-- Detail permissions (singular) 
view_contact_detail, view_company_detail, view_deal_detail, etc.
```

### Option 2: Use Plural for View (Simpler)
```sql
-- Just change all view_* to plural
view_contacts, view_companies, view_deals, etc.
-- Implies both list and detail access
```

### Option 3: Keep Current (Simplest)
```
-- Keep as is, understand view_contact means "can access contacts"
-- Less granular but simpler
```

## My Recommendation: **Option 2**

Change all `view_*` permissions to plural form because:
1. ✅ More intuitive (viewing contacts = accessing contact list)
2. ✅ Matches industry standard
3. ✅ Consistent with existing `view_reports`, `view_audit_logs`
4. ✅ Simpler than Option 1 (no need for _detail suffix)

## SQL Update Script:

```sql
-- Update permission slugs to plural
UPDATE permissions SET slug = 'view_contacts' WHERE slug = 'view_contact';
UPDATE permissions SET slug = 'view_companies' WHERE slug = 'view_company';
UPDATE permissions SET slug = 'view_deals' WHERE slug = 'view_deal';
UPDATE permissions SET slug = 'view_leads' WHERE slug = 'view_lead';
UPDATE permissions SET slug = 'view_tasks' WHERE slug = 'view_task';
UPDATE permissions SET slug = 'view_campaigns' WHERE slug = 'view_campaign';
UPDATE permissions SET slug = 'view_tickets' WHERE slug = 'view_ticket';
UPDATE permissions SET slug = 'view_products' WHERE slug = 'view_product';
UPDATE permissions SET slug = 'view_pipelines' WHERE slug = 'view_pipeline';
UPDATE permissions SET slug = 'view_users' WHERE slug = 'view_user';
UPDATE permissions SET slug = 'view_roles' WHERE slug = 'view_role';
UPDATE permissions SET slug = 'view_documents' WHERE slug = 'view_document';
UPDATE permissions SET slug = 'view_emails' WHERE slug = 'view_email';
UPDATE permissions SET slug = 'view_events' WHERE slug = 'view_event';
UPDATE permissions SET slug = 'view_notes' WHERE slug = 'view_note';
```

Total: 15 permissions to update
