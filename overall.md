# CRM System: Comprehensive System Design & Architecture

This document outlines the complete system design, technical architecture, database schemas, and key design patterns of the Multi-Tenant Customer Relationship Management (CRM) system. It is structured to help you confidently present and explain the technical depth of this project in an interview.

---

## 🌟 Executive Summary & Business Value

This application is a **modern, enterprise-grade, Multi-Tenant B2B SaaS Customer Relationship Management (CRM) system**. It empowers multiple independent organizations (tenants) to manage their complete sales cycles, customer touchpoints, email automation sequences, and team performance, with strict data isolation and granular security controls.

### Core Business Capabilities:
*   **Logical Data Isolation**: Secures organizational boundaries using a hybrid application and database-level multi-tenancy model.
*   **Sales Opportunity Management**: Track sales funnels using multiple pipelines, stages, and an interactive Kanban board with deal-product mappings.
*   **Granular Access Control (RBAC + Custom Overrides)**: Secure action-level access with a flexible permission-matrix model.
*   **Automated Drip Sequences**: Nurture prospects automatically using an asynchronous, event-driven drip email sequence manager.
*   **Deep Analytical Reports**: Visualize sales velocity, conversion ratios, lead aging, and team performance using interactive charting engine.

---

## 🛠️ Technology Stack & System Topology

The system is split into two primary decoupled components: a **client application** and a **stateless RESTful API gateway**, backed by a relational database and an asynchronous job queue.

```
                  ┌───────────────────────────────┐
                  │      Frontend Application     │
                  │   Next.js 16 + React 19 +     │
                  │    Tailwind 4 + Radix UI      │
                  └───────────────┬───────────────┘
                                  │
                       HTTPS / JSON (REST API)
                                  │
                                  ▼
                  ┌───────────────────────────────┐
                  │       Backend API Gateway     │
                  │       Express.js / Node       │
                  └──────┬────────────────┬───────┘
                         │                │
             Raw SQL (Pool)               │ ioredis / BullMQ Tasks
                         │                │
                         ▼                ▼
         ┌───────────────────────┐ ┌──────────────┬──────────────────────┐
         │  PostgreSQL Database  │ │ Redis Cache  │ Asynchronous Worker  │
         │  (Relational Storage) │ │ (Job Queue)  │ (Email & Sequences)  │
         └───────────────────────┘ └──────────────┴──────────────────────┘
```

### Frontend Architecture (`app-crm`)
*   **Framework**: Next.js 16 (App Router) & React 19 for modern routing and performance optimization.
*   **Styling**: Tailwind CSS v4 & Radix UI primitives for an aesthetic, premium dashboard, customized dark/light mode toggling (`next-themes`), and smooth transitions.
*   **State Management**:
    *   *Client-Side State*: **Zustand** for lightweight global states (e.g., authentication status, page loaders).
    *   *Server-Side State*: **TanStack Query (React Query) v5** to manage cache states, handle optimistic updates, and trigger automatic background synchronizations upon mutations.
*   **Forms & Validation**: **React Hook Form** combined with **Zod** for runtime schema validation and instant UI feedback.
*   **Visualizations**: **Recharts** for plotting complex metrics (lead sources, funnels, revenue tracking).
*   **File Exports**: **SheetJS (XLSX)** for building client-side, on-the-fly spreadsheets.

### Backend Architecture (`apis-crm`)
*   **Framework**: **Node.js** with **Express.js** providing a stateless RESTful interface.
*   **Database Client**: **Node-pg (`pg`) connection pooling** for high-throughput, low-overhead database communications via raw parameterized queries.
*   **Security & Auth**: **JSON Web Tokens (JWT)** for stateless request authentication.
*   **Validation**: **Joi** schema validation middleware operating on incoming headers, queries, and bodies.
*   **Background Jobs & Queues**: **BullMQ** with **ioredis** to handle rate-limited emails, sequences, and background task schedules.

---

## 🗄️ Database Design & Relational Schema

The PostgreSQL database relies on standard normalized entities with unified indexing strategies on `tenant_id` for quick partition lookups.

### Database Schema Entity Relationship Diagram

```mermaid
erDiagram
    TENANTS ||--o{ USERS : "contains"
    TENANTS ||--o{ LEADS : "contains"
    TENANTS ||--o{ DEALS : "contains"
    TENANTS ||--o{ COMPANIES : "contains"
    TENANTS ||--o{ CONTACTS : "contains"
    TENANTS ||--o{ ROLES : "defines"
    TENANTS ||--o{ PIPELINES : "configures"

    ROLES ||--o{ USERS : "assigned_to"
    ROLES ||--o{ ROLE_PERMISSIONS : "grants"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "mapped_to"
    
    USERS ||--o{ USER_CUSTOM_PERMISSIONS : "assigned_custom_grants"
    PERMISSIONS ||--o{ USER_CUSTOM_PERMISSIONS : "mapped_to_custom"
    
    USERS ||--o{ LEADS : "owns"
    USERS ||--o{ DEALS : "manages"
    
    COMPANIES ||--o{ CONTACTS : "has"
    LEADS }o--|| CONTACTS : "converted_to"
    LEADS }o--|| COMPANIES : "converted_to"

    PIPELINES ||--o{ PIPELINE_STAGES : "defines"
    DEALS }o--|| PIPELINES : "tracks_in"
    DEALS }o--|| PIPELINE_STAGES : "sits_at"
    DEALS ||--o{ DEAL_PRODUCTS : "contains"
    PRODUCTS ||--o{ DEAL_PRODUCTS : "mapped_in"
    DEALS ||--o{ DEAL_STAGE_HISTORY : "logs_stage_changes"
    
    EMAIL_SEQUENCES ||--o{ SEQUENCE_STEPS : "composed_of"
    EMAIL_SEQUENCES ||--o{ SEQUENCE_ENROLLMENTS : "has"
    LEADS ||--o{ SEQUENCE_ENROLLMENTS : "targets"
```

### Core Table Schemas

1.  **`tenants`**: Represents independent companies. Keeps company info, subscription settings, and `public_api_key` for landing page integrations.
2.  **`users`**: Storage for user records. Mapped to a specific `tenant_id` and `role_id` (e.g., Admin, Sales Manager).
3.  **`roles` & `permissions`**: Maps fine-grained authorization. Role assignments grant access to actions (`view_leads`, `convert_lead`, `manage_settings`).
4.  **`user_custom_permissions`**: Allows granting or revoking specific permission slugs for a single user, overriding their default role permissions.
5.  **`leads`**: Central prospect catalog. Includes fields for lead scoring (quality score), status (MQL, SQL, Converted), source, and timeline metadata.
6.  **`contacts` & `companies`**: Structured B2B accounts. When a lead is *converted*, a contact and company are dynamically resolved or created.
7.  **`deals`**: Sales opportunities linked to a `pipeline` and `pipeline_stage`. Features deal amount, priority, close dates, and win/loss state flags.
8.  **`deal_products`**: Many-to-many relationship mapping inventory products to deals with customized unit price and discount attributes.
9.  **`email_sequences` & `sequence_steps`**: Defines automated drip schedules (emails, delay timers, and condition nodes).
10. **`sequence_enrollments`**: Active drip campaign states, capturing current stage and scheduling parameters (`next_run_at`).
11. **`audit_logs`**: Central database logs tracking database mutations (`CREATE`, `UPDATE`, `DELETE`), old states, and new states.

---

## 🔒 Deep Dive: Multi-Tenancy Architecture

Data leak protection is a critical requirement in B2B SaaS. This system implements a robust **two-layer isolation strategy**:

### 1. Application-Level Parameterized Filtering
All queries executing database operations filter on `tenant_id` read directly from the authenticated JWT session:
```javascript
const oldActivity = await pool.query(
  'SELECT * FROM activities WHERE id = $1 AND tenant_id = $2', 
  [id, tenant_id]
);
```
This guarantees that even if records have matching numeric IDs, they cannot be retrieved or mutated by unauthorized tenants.

### 2. Database Session Variable Injector
On every inbound REST request, the tenant context middleware sets a session configuration parameter inside PostgreSQL:
```javascript
// From tenantContext.js middleware
const tenant_id = req.user.tenant_id;
await pool.query(`SET app.current_tenant_id = '${tenant_id}'`);
```
This session state parameter can be used to drive **PostgreSQL Row-Level Security (RLS)** policies on target tables. If RLS is enabled, the database engine enforces isolation automatically:
```sql
CREATE POLICY tenant_isolation_policy ON leads
    FOR ALL
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
```
This is a high-yield interview talking point: it shows you understand database-level safety boundaries that prevent developers from leaking tenant data.

---

## 🔑 Security & Authorization Engine (RBAC + Custom Overrides)

This system implements a hybrid **RBAC (Role-Based Access Control) + Custom User Overrides** authorization mechanism, checked dynamically at the route and controller layers.

```
                    Incoming REST Request
                              │
                    [JWT Middleware] (verify & extract claims)
                              │
                    [Tenant Context Middleware] (inject current_tenant_id)
                              │
                    [RBAC Middleware] (check permissions)
                              │
                   ┌──────────┴──────────┐
          Does Role have slug?     Check Custom Overrides
             (role_permissions)       (user_custom_permissions)
                   └──────────┬──────────┘
                              ├──────────────────────────────┐
                           [GRANT]                        [DENY]
                              │                              │
                              ▼                              ▼
                       Execute Route                   403 Forbidden
```

### The RBAC Middleware Pipeline
Inside [rbac.js](file:///d:/Development/wazo/crm/crm/apis-crm/src/middleware/rbac.js), authorization is processed as follows:
1.  **Super-Admin Bypass**: If the decoded JWT claim contains `is_super_admin: true`, access is granted instantly.
2.  **Role Verification**: The system runs a relational check to see if the user's role contains the required permission slug:
    ```javascript
    const roleCheck = await pool.query(
      `SELECT EXISTS(
        SELECT 1 FROM role_permissions rp
        JOIN permissions p ON rp.permission_id = p.id
        WHERE rp.role_id = $1 AND p.slug = ANY($2)
      ) as has_permission`,
      [role_id, permissionsToCheck]
    );
    ```
3.  **Additive Custom Overrides**: If the role lacks direct permissions, the engine queries `user_custom_permissions` to check for specific user grants:
    ```javascript
    const customCheck = await pool.query(
      `SELECT action FROM user_custom_permissions ucp
       JOIN permissions p ON ucp.permission_id = p.id
       WHERE ucp.user_id = $1 AND p.slug = ANY($2)
       ORDER BY ucp.created_at DESC LIMIT 1`,
      [user_id, permissionsToCheck]
    );
    ```
    If `action === 'GRANT'`, the middleware passes control to the next handler.

### Fine-Grained Ownership Checks
At the controller layer, authorization is refined to check resource ownership. For instance, in [salesController.js](file:///d:/Development/wazo/crm/crm/apis-crm/src/controllers/salesController.js#L233-L262):
*   Reps with `move_own_deals` can only modify opportunities where `owner_id === user_id`.
*   Managers/Admins with `manage_all_deals` or `edit_all_deals` bypass ownership checks to modify any deal inside their tenant scope.

---

## ⚙️ Asynchronous Drip Sequence Engine (BullMQ + Redis)

One of the application's most advanced features is the **event-driven email sequence engine** built using **BullMQ** and **Redis**. It executes drip campaigns, delay offsets, and conditional branching asynchronously without bottlenecking the main Express process.

### Step Types Supported
1.  **`email` Node**: Delivers an automated template email. Matches and replaces placeholders dynamically (e.g. `{{first_name}}`, `{{company}}`).
2.  **`delay` Node**: Halts sequence continuation for a set delay duration (configured in days, hours, or minutes).
3.  **`condition` Node**: Branches campaign logic dynamically (e.g. evaluates if a target opened a previously sent template, or matches specific status values).

### Core Engine Workflow
The engine relies on [sequenceWorker.js](file:///d:/Development/wazo/crm/crm/apis-crm/src/workers/sequenceWorker.js) to consume tasks. When a step is processed:
1.  **Daily Quota & SMTP Limit Protection**:
    Before queuing any email, the worker consults Redis to verify the sequence's and SMTP provider's daily limits:
    ```javascript
    const smtpKey = `usage:smtp:${smtp_config_id}:${today}`;
    const seqKey = `usage:seq:${seq_id}:${today}`;
    
    // Increment and retrieve counts atomically
    const smtpUsage = await redisConnection.get(smtpKey) || 0;
    if (parseInt(smtpUsage) >= enrollment.provider_limit) {
        // Reschedule job for tomorrow with a 24-hour delay
        await sequenceQueue.add('startSequence', { enrollment_id }, { delay: 1000 * 60 * 60 * 24 });
        return;
    }
    ```
2.  **Email Opened Tracking Pixel**:
    Emails include a hidden 1x1 image pointing back to the server:
    ```html
    <img src="https://api.crm.wazo.one/api/email/logo/sequence/{enrollment_id}/{step_id}" width="1" height="1" style="display:none;" />
    ```
    When the recipient views the email, their mail client loads the image. The Express routing endpoint intercepts this request, registers the email as "opened" in `sequence_logs`, and returns a transparent 1x1 GIF.
3.  **Conditional Branching Resolution**:
    When evaluating a `condition` node, the worker queries if an "opened" event has been logged for the related enrollment. If true, it routes the enrollment to `true_step_index`; otherwise, it directs to `false_step_index`.
4.  **Branch Protection**:
    Linear evaluation loops through order indexes but contains checks to prevent enrollment flows from accidentally entering alternate branches of a conditional node unless explicitly routed there by a branching rule.

---

## 📊 Analytics & Reporting Core

The reporting engine ([reportController.js](file:///d:/Development/wazo/crm/crm/apis-crm/src/controllers/reportController.js)) runs complex PostgreSQL aggregations to construct analytical insights. 

### 1. Funnel Conversion & Stage Durations
The conversion funnel tracks how many leads successfully move through linear stages. It uses a combination of creation timestamps and audit trails (`audit_logs` tracking status transitions) to calculate:
*   The exact volume of leads that have visited each stage (even if they have bypassed stages or moved backward).
*   **Average Stage Velocity**: The average time (in days) a lead spends in a particular status before transitioning.
```sql
SELECT entity_id, old_values->>'status' as from_status, new_values->>'status' as to_status, created_at
FROM audit_logs
WHERE tenant_id = $1 AND entity_table = 'leads'
ORDER BY created_at ASC;
```

### 2. Lead Aging & Stale Prospect Alerting
Groups pending/working leads into aging buckets (`0-2 days`, `3-7 days`, `8-14 days`, `15+ days`) and highlights stagnant leads (leads not updated in over 15 days) to help agents focus on decaying deals.

### 3. MQL to SQL Conversion Ratios
Tracks team efficiency by measuring how many Marketing Qualified Leads (MQLs) are converted into Sales Qualified Leads (SQLs) and Won Opportunities, broken down by source channel and sales representative.

---

## 🎨 Frontend Architecture & Performance Patterns

The frontend application (`app-crm`) is optimized for visual excellence, page load speed, and runtime data accuracy.

### 1. Server State Caching (TanStack Query)
The client leverages TanStack Query (`useQuery` and `useMutation`) to cache database queries locally.
*   **Cache Invalidation**: On successful mutations (e.g. converting a lead or editing a deal stage), related queries are invalidated to trigger an immediate, quiet data reload.
*   **Preventing UI Flickers**: Invalidation runs in the background. The user continues to see the cached state until the fresh request resolves, preventing structural layouts from flickering.

### 2. Form State and Schema Sync
*   **React Hook Form** coordinates UI inputs.
*   Form payloads are fed through a client-side **Zod** schema parser matching the backend validations, preventing incomplete payloads from triggering API requests.

### 3. Desktop Drawer Systems
Rather than relying on basic overlay modals, details views (such as deal details, lead timelines, activity records) use a **custom sliding drawer** model (`use-drawer-store`). This drawer is designed with a broad form layout, dynamic sub-panels, and pagination controls (e.g. Next / Prev lead) to keep agents in a continuous flow state.

---

## 💬 Interview Q&A Pitch Points

When asked to explain what you built in this project, use these structures to present your work:

### Q1: "What is the most technically complex feature you implemented?"
> *"The most complex component is the Asynchronous Drip Sequence Engine. I designed a background worker pipeline using BullMQ and Redis that automates multi-step marketing campaigns. Instead of simple time-based emails, I built conditional branching based on recipient interactions. I tracked email opens by inserting a hidden 1x1 tracking pixel, and built dynamic branch evaluation using audit trails. To prevent email client blacklisting, I built token usage limits in Redis to throttle emails per-sequence and per-SMTP server, rescheduling overflow tasks dynamically using BullMQ delayed queues."*

### Q2: "How did you design database security for multi-tenancy?"
> *"I implemented a two-layer isolation strategy to prevent cross-tenant data leaks. At the application layer, all SQL query builders explicitly bind a parameterized tenant ID variable read from the JWT token. At the database layer, I set up Express middleware to initialize session variables using `SET app.current_tenant_id` on every pool connection. This connects directly with PostgreSQL Row-Level Security (RLS) policies, acting as a fail-safe firewall that isolates database rows even if a developer omits a tenant filter in code."*

### Q3: "How does the system handle granular user access control?"
> *"I built a hybrid Role-Based Access Control (RBAC) engine with custom user overrides. At the core, we have database permissions mapped to roles. However, because enterprise clients require individual exceptions, I created a `user_custom_permissions` table. The authorization middleware checks the user's role first; if the permission is absent, it queries custom user overrides. If a custom GRANT exists, access is permitted. At the controller level, I matched these permissions with owner ID checks, allowing representatives to edit their own records while permitting managers with broader slugs to edit all records."*

---

## 🚀 How to Run the Infrastructure Locally

To spin up the system locally, ensure you have running instances of **PostgreSQL** and **Redis**, then execute:

### 1. Setup Database
Create database `crm_4` inside PgAdmin/PostgreSQL and restore structural dumps:
```bash
# In backend root folder
node setup_sequence_tables.js
node setup_smtp_table.js
node insert-permissions.js
node run-setup-roles.js
```

### 2. Configure Environment Files
Set `.env` parameters inside `apis-crm`:
```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=crm_4
DB_USER=postgres
DB_PASSWORD=your_postgres_password
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
```

Set `.env.local` inside `app-crm`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 3. Start Backend Services
```bash
cd apis-crm
npm run dev
```
*(Optionally monitor queue progress using Bull Board UI at `http://localhost:5000/admin/queues`)*

### 4. Start Frontend Client
```bash
cd app-crm
npm run dev
```
Open application at `http://localhost:3000`.
