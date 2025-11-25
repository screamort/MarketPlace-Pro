# Database Schema Design

<cite>
**Referenced Files in This Document**
- [server.js](file://backend/server.js)
- [db.yaml](file://k8s/db.yaml)
- [db-pvc.yaml](file://k8s/db-pvc.yaml)
- [index.html](file://frontend/index.html)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)
10. [Appendices](#appendices)

## Introduction
This document describes the PostgreSQL schema used by the Mini Leboncoin marketplace application. It focuses on the three main tables: users, ads, and messages. It explains primary keys, foreign key relationships, constraints (including unique constraints), indexes, and the migration logic that initializes and evolves the schema at startup. It also covers the use of arrays for storing multiple image URLs in the ads table, typical query patterns, normalization considerations, and performance implications.

## Project Structure
The database is provisioned as part of the backend service and orchestrated via Kubernetes manifests. The backend server initializes the schema on startup and exposes REST endpoints for CRUD operations on users, ads, and messages.

```mermaid
graph TB
subgraph "Kubernetes"
DB["PostgreSQL Deployment<br/>PersistentVolumeClaim"]
BE["Backend Deployment<br/>Express + pg"]
FE["Frontend Deployment<br/>Static HTML"]
end
FE --> BE
BE --> DB
```

**Diagram sources**
- [db.yaml](file://k8s/db.yaml#L1-L48)
- [db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [server.js](file://backend/server.js#L63-L166)

**Section sources**
- [db.yaml](file://k8s/db.yaml#L1-L48)
- [db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [server.js](file://backend/server.js#L63-L166)

## Core Components
This section documents the three main tables and their schema elements.

- users
  - Columns: id (primary key), username (unique, not null), email (unique, not null), password (not null), created_at (timestamp)
  - Constraints: UNIQUE(username), UNIQUE(email), NOT NULL on username, email, password
  - Notes: Passwords are hashed by the backend before insertion.

- ads
  - Columns: id (primary key), user_id (foreign key to users.id), title (not null), description (text), price (decimal), category (text), subcategory (text), location (text), department (text), postal_code (text), city (text), image_url (text), images (text[]), created_at (timestamp)
  - Constraints: NOT NULL on title; foreign key user_id references users(id)
  - Notes: The backend supports a single image_url and an array of images. The schema includes both fields, with migration logic adding missing columns if needed.

- messages
  - Columns: id (primary key), sender_id (foreign key to users.id), receiver_id (foreign key to users.id), ad_id (foreign key to ads.id), content (text, not null), created_at (timestamp), updated_at (timestamp), is_edited (boolean)
  - Constraints: NOT NULL on content; foreign keys sender_id/receiver_id/users(id) and ad_id to ads(id)
  - Notes: Editing support is enabled via updated_at and is_edited fields, with migration logic adding them if missing.

**Section sources**
- [server.js](file://backend/server.js#L74-L101)
- [server.js](file://backend/server.js#L103-L132)
- [server.js](file://backend/server.js#L134-L145)
- [server.js](file://backend/server.js#L147-L160)

## Architecture Overview
The backend initializes the database schema at startup and exposes REST endpoints. The frontend consumes these endpoints to display ads and manage messages.

```mermaid
sequenceDiagram
participant Init as "InitDatabase()"
participant PG as "PostgreSQL"
participant API as "Express Routes"
participant Client as "Frontend"
Init->>PG : "CREATE TABLE IF NOT EXISTS users"
Init->>PG : "CREATE TABLE IF NOT EXISTS ads"
Init->>PG : "ALTER TABLE ads ADD COLUMN ... (conditional)"
Init->>PG : "CREATE TABLE IF NOT EXISTS messages"
Init->>PG : "ALTER TABLE messages ADD COLUMN ... (conditional)"
Client->>API : "GET /api/ads?category=&location=&search="
API->>PG : "SELECT ads.*, users.username FROM ads JOIN users ..."
PG-->>API : "Rows"
API-->>Client : "{ ads }"
Client->>API : "POST /api/messages { receiver_id, ad_id, content }"
API->>PG : "INSERT INTO messages ..."
PG-->>API : "Row"
API-->>Client : "{ message }"
```

**Diagram sources**
- [server.js](file://backend/server.js#L71-L166)
- [server.js](file://backend/server.js#L432-L475)
- [server.js](file://backend/server.js#L549-L570)

## Detailed Component Analysis

### Users Table
- Purpose: Stores user account information.
- Primary key: id (auto-incremented integer).
- Unique constraints: username, email.
- Typical operations: insert with hashed password, login verification, profile retrieval.

```mermaid
erDiagram
USERS {
int id PK
string username UK
string email UK
string password
timestamp created_at
}
```

**Diagram sources**
- [server.js](file://backend/server.js#L74-L82)

**Section sources**
- [server.js](file://backend/server.js#L74-L82)
- [server.js](file://backend/server.js#L266-L293)
- [server.js](file://backend/server.js#L295-L331)
- [server.js](file://backend/server.js#L332-L351)

### Ads Table
- Purpose: Stores classified listings published by users.
- Primary key: id.
- Foreign key: user_id references users(id).
- Columns for search and filtering: category, location, title, description.
- Image handling: Supports a single image_url and an array of images.
- Timestamps: created_at defaults to current timestamp.
- Migration logic: Adds columns if missing (image_url, subcategory, department, images, postal_code, city).

```mermaid
erDiagram
ADS {
int id PK
int user_id FK
string title
text description
decimal price
string category
string subcategory
string location
string department
string postal_code
string city
text image_url
text[] images
timestamp created_at
}
USERS ||--o{ ADS : "publishes"
```

**Diagram sources**
- [server.js](file://backend/server.js#L84-L101)
- [server.js](file://backend/server.js#L103-L132)

**Section sources**
- [server.js](file://backend/server.js#L84-L101)
- [server.js](file://backend/server.js#L103-L132)
- [server.js](file://backend/server.js#L352-L410)
- [server.js](file://backend/server.js#L432-L475)
- [server.js](file://backend/server.js#L477-L499)
- [server.js](file://backend/server.js#L500-L517)
- [index.html](file://frontend/index.html#L2200-L2356)

### Messages Table
- Purpose: Stores conversations between users about specific ads.
- Primary key: id.
- Foreign keys: sender_id and receiver_id reference users(id); ad_id references ads(id).
- Content editing: updated_at and is_edited fields track edits.
- Timestamps: created_at defaults to current timestamp.
- Migration logic: Adds updated_at and is_edited if missing.

```mermaid
erDiagram
MESSAGES {
int id PK
int sender_id FK
int receiver_id FK
int ad_id FK
text content
timestamp created_at
timestamp updated_at
boolean is_edited
}
USERS ||--o{ MESSAGES : "writes"
USERS ||--o{ MESSAGES : "receives"
ADS ||--o{ MESSAGES : "topic_of"
```

**Diagram sources**
- [server.js](file://backend/server.js#L134-L145)
- [server.js](file://backend/server.js#L147-L160)

**Section sources**
- [server.js](file://backend/server.js#L134-L145)
- [server.js](file://backend/server.js#L147-L160)
- [server.js](file://backend/server.js#L519-L570)
- [server.js](file://backend/server.js#L572-L643)

### Schema Initialization and Migration Logic
- Initialization: The backend creates tables if they do not exist.
- Migration: Conditional ALTER TABLE statements add missing columns to existing databases.
- Trigger: Initialization runs at server startup.

```mermaid
flowchart TD
Start(["Server Start"]) --> InitDB["initDatabase()"]
InitDB --> CreateUsers["CREATE TABLE IF NOT EXISTS users"]
InitDB --> CreateAds["CREATE TABLE IF NOT EXISTS ads"]
CreateAds --> MigrateAds["Conditional ALTER TABLE ads ADD COLUMN ..."]
InitDB --> CreateMessages["CREATE TABLE IF NOT EXISTS messages"]
CreateMessages --> MigrateMessages["Conditional ALTER TABLE messages ADD COLUMN ..."]
MigrateAds --> Done(["Ready"])
MigrateMessages --> Done
```

**Diagram sources**
- [server.js](file://backend/server.js#L71-L166)

**Section sources**
- [server.js](file://backend/server.js#L71-L166)

### Data Types and Indexing Considerations
- Primary keys: SERIAL for auto-increment integers.
- Foreign keys: INTEGER with REFERENCES clauses.
- Unique constraints: UNIQUE on username and email in users.
- Arrays: TEXT[] for storing multiple image URLs in ads.
- Text search: ILIKE patterns are used for case-insensitive substring matching in ads.
- No explicit indexes are defined in the schema initialization; however, common queries involve:
  - ads: category, location, and combined title/description search
  - messages: sender_id, receiver_id, ad_id, created_at ordering

**Section sources**
- [server.js](file://backend/server.js#L74-L101)
- [server.js](file://backend/server.js#L134-L145)
- [server.js](file://backend/server.js#L432-L475)
- [server.js](file://backend/server.js#L549-L570)

### Normalization Considerations
- Current design is normalized for users and ads, with foreign keys linking ads to users.
- Messages link to users and ads, maintaining referential integrity.
- Consider denormalizing for performance:
  - Store username in ads for faster listing views (already joined in queries).
  - Consider separate categories/subcategories tables if the taxonomy grows complex.
- Images:
  - Using TEXT[] allows flexible storage of multiple URLs.
  - If images grow in size or number, consider a separate images table with a foreign key to ads.

**Section sources**
- [server.js](file://backend/server.js#L432-L475)
- [server.js](file://backend/server.js#L549-L570)

### Sample Records
Below are representative samples for each table. These illustrate typical values and relationships.

- users
  - id: 1
  - username: alice
  - email: alice@example.com
  - password: [hashed]
  - created_at: [timestamp]

- ads
  - id: 101
  - user_id: 1
  - title: Red Bicycle
  - description: Great condition, low usage.
  - price: 120.00
  - category: vehicles
  - subcategory: bicycles
  - location: Paris
  - department: 75
  - postal_code: 75001
  - city: Paris
  - image_url: https://example.com/uploads/bike.jpg
  - images: ["https://example.com/uploads/bike1.jpg","https://example.com/uploads/bike2.jpg"]
  - created_at: [timestamp]

- messages
  - id: 201
  - sender_id: 1
  - receiver_id: 2
  - ad_id: 101
  - content: Hi, interested in the bicycle.
  - created_at: [timestamp]
  - updated_at: [timestamp]
  - is_edited: false

**Section sources**
- [server.js](file://backend/server.js#L266-L293)
- [server.js](file://backend/server.js#L352-L410)
- [server.js](file://backend/server.js#L519-L570)

## Dependency Analysis
The backend depends on the PostgreSQL database for persistence. The frontend interacts with the backend via REST endpoints.

```mermaid
graph LR
Frontend["Frontend (index.html)"] --> Backend["Backend (server.js)"]
Backend --> Postgres["PostgreSQL"]
```

**Diagram sources**
- [index.html](file://frontend/index.html#L2200-L2356)
- [server.js](file://backend/server.js#L63-L166)

**Section sources**
- [index.html](file://frontend/index.html#L2200-L2356)
- [server.js](file://backend/server.js#L63-L166)

## Performance Considerations
- Ad search
  - Current query joins ads with users and applies filters on category, location, and title/description using ILIKE. Without indexes, these queries may scan the entire ads table.
  - Recommendations:
    - Add GIN/GIST indexes on category and location for faster LIKE/ILIKE scans.
    - Consider a full-text search index on title and description for better text search performance.
    - Add an index on ads.created_at for efficient ordering.
- Message retrieval
  - Queries filter by sender_id or receiver_id and order by created_at. Consider:
    - Composite indexes on (sender_id, created_at) and (receiver_id, created_at).
    - An index on ad_id to accelerate fetching messages for a specific ad.
- General
  - Use EXPLAIN/EXPLAIN ANALYZE to inspect query plans after adding indexes.
  - Monitor slow queries and adjust indexing strategy accordingly.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Duplicate key errors on users
  - Symptom: Inserting a user with an existing username or email fails.
  - Cause: UNIQUE constraints on username and email.
  - Resolution: Ensure unique values or handle the error gracefully in the client.

- Missing columns after upgrade
  - Symptom: Application expects updated_at or is_edited on messages, or image_url, subcategory, department, images, postal_code, city on ads.
  - Cause: Existing database lacks newer columns.
  - Resolution: The backend’s migration logic adds missing columns automatically at startup.

- Authentication failures
  - Symptom: Login returns invalid credentials.
  - Cause: Username not found or password mismatch.
  - Resolution: Verify credentials and ensure passwords are hashed before insertion.

**Section sources**
- [server.js](file://backend/server.js#L286-L293)
- [server.js](file://backend/server.js#L147-L160)
- [server.js](file://backend/server.js#L295-L331)

## Conclusion
The Mini Leboncoin PostgreSQL schema is straightforward and normalized, with clear relationships between users, ads, and messages. The backend initializes and migrates the schema at startup, ensuring compatibility with evolving requirements. For production workloads, consider adding targeted indexes to improve query performance on frequently filtered and sorted columns.

## Appendices

### Appendix A: Database Environment Configuration
- The backend connects to PostgreSQL using environment variables for host, port, database, user, and password. The Kubernetes manifest provisions a PostgreSQL deployment with a persistent volume.

**Section sources**
- [server.js](file://backend/server.js#L63-L70)
- [db.yaml](file://k8s/db.yaml#L1-L48)
- [db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)