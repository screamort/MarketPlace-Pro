# Backend Architecture

<cite>
**Referenced Files in This Document**
- [server.js](file://backend/server.js)
- [package.json](file://backend/package.json)
- [Dockerfile](file://backend/Dockerfile)
- [docker-compose.yml](file://docker-compose.yml)
- [backend.yaml](file://k8s/backend.yaml)
- [db.yaml](file://k8s/db.yaml)
- [namespace.yaml](file://k8s/namespace.yaml)
- [README.md](file://README.md)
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

## Introduction
This document describes the backend architecture of Mini Leboncoin, focusing on the Express.js application defined in server.js. It covers API routing, authentication with JWT, file uploads via multer, WebSocket real-time messaging, PostgreSQL persistence using the pg client, inline database initialization and migrations, middleware usage, and containerization with Docker and Kubernetes. The goal is to provide a clear, accessible overview for both technical and non-technical readers.

## Project Structure
The backend is a single-file Express application with supporting infrastructure:
- server.js: Core application, routes, middleware, database initialization, and WebSocket server
- package.json: Dependencies and scripts
- Dockerfile: Container image definition for production
- docker-compose.yml: Local orchestration for development
- Kubernetes manifests: Deployment and Service for backend and database

```mermaid
graph TB
subgraph "Local Dev"
DC["docker-compose.yml"]
DB["PostgreSQL container"]
BE["Backend container<br/>server.js"]
FE["Frontend container<br/>Nginx"]
end
subgraph "Kubernetes"
NS["Namespace leboncoin"]
KBE["Deployment backend"]
KDB["Deployment postgres"]
SBE["Service backend"]
SDB["Service postgres"]
end
DC --> DB
DC --> BE
DC --> FE
NS --> KBE
NS --> KDB
KBE --> SBE
KDB --> SDB
```

**Diagram sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [backend.yaml](file://k8s/backend.yaml#L1-L46)
- [db.yaml](file://k8s/db.yaml#L1-L48)
- [namespace.yaml](file://k8s/namespace.yaml#L1-L4)

**Section sources**
- [README.md](file://README.md#L96-L116)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [backend.yaml](file://k8s/backend.yaml#L1-L46)
- [db.yaml](file://k8s/db.yaml#L1-L48)

## Core Components
- Express application and HTTP server
- Middleware stack: CORS, body parsing, static file serving
- PostgreSQL connection pool via pg
- Inline database initialization and schema migrations
- JWT-based authentication middleware
- Multer-based file upload handlers
- WebSocket server for real-time messaging
- REST API routes for user, ad, and message management
- Health check endpoint

Key implementation references:
- Application bootstrap and server creation: [server.js](file://backend/server.js#L1-L20)
- Middleware setup: [server.js](file://backend/server.js#L55-L61)
- Database pool and initialization: [server.js](file://backend/server.js#L63-L166)
- Authentication middleware: [server.js](file://backend/server.js#L169-L184)
- WebSocket server and client registry: [server.js](file://backend/server.js#L187-L213)
- Broadcast utility: [server.js](file://backend/server.js#L216-L223)
- File upload configuration: [server.js](file://backend/server.js#L29-L52)
- Upload endpoints: [server.js](file://backend/server.js#L228-L264)
- User endpoints: [server.js](file://backend/server.js#L266-L350)
- Ad endpoints: [server.js](file://backend/server.js#L352-L430)
- Message endpoints: [server.js](file://backend/server.js#L519-L643)
- Health endpoint: [server.js](file://backend/server.js#L646-L648)

**Section sources**
- [server.js](file://backend/server.js#L1-L658)
- [package.json](file://backend/package.json#L1-L23)

## Architecture Overview
The backend exposes a REST API and a WebSocket endpoint. Requests are authenticated via JWT. File uploads are stored on disk under a dedicated directory and served statically. PostgreSQL persists users, ads, and messages. The WebSocket server maintains authenticated connections and broadcasts message-related events to connected clients.

```mermaid
graph TB
Client["Client"]
Express["Express App"]
MW1["CORS"]
MW2["Body Parser"]
MW3["Static /uploads"]
JWT["JWT Auth Middleware"]
Multer["Multer Upload"]
WS["WebSocket Server"]
DB[("PostgreSQL")]
Client --> Express
Express --> MW1
Express --> MW2
Express --> MW3
Express --> JWT
Express --> Multer
Express --> WS
Express --> DB
```

**Diagram sources**
- [server.js](file://backend/server.js#L55-L61)
- [server.js](file://backend/server.js#L169-L184)
- [server.js](file://backend/server.js#L29-L52)
- [server.js](file://backend/server.js#L187-L223)
- [server.js](file://backend/server.js#L63-L166)

## Detailed Component Analysis

### Express Application and Middleware
- Creates an Express app and wraps it in an HTTP server.
- Enables CORS globally and parses JSON/URL-encoded bodies.
- Serves uploaded files statically from the uploads directory.
- Environment-driven configuration for port and JWT secret.

Implementation references:
- App and server creation: [server.js](file://backend/server.js#L13-L16)
- Middleware setup: [server.js](file://backend/server.js#L55-L61)

**Section sources**
- [server.js](file://backend/server.js#L13-L20)
- [server.js](file://backend/server.js#L55-L61)

### PostgreSQL Integration and Schema Management
- Uses pg.Pool to connect to PostgreSQL using environment variables for host, port, database, user, and password.
- Initializes tables if they do not exist and performs safe migrations using conditional checks.
- Defines users, ads, and messages tables with appropriate constraints and indexes implied by primary keys and foreign keys.

Implementation references:
- Pool configuration: [server.js](file://backend/server.js#L63-L69)
- Database initialization and migrations: [server.js](file://backend/server.js#L71-L166)

```mermaid
flowchart TD
Start(["Startup"]) --> Init["Initialize Database"]
Init --> Users["Ensure users table exists"]
Init --> Ads["Ensure ads table exists<br/>and add missing columns"]
Init --> Messages["Ensure messages table exists<br/>and add missing columns"]
Users --> Done(["Ready"])
Ads --> Done
Messages --> Done
```

**Diagram sources**
- [server.js](file://backend/server.js#L71-L166)

**Section sources**
- [server.js](file://backend/server.js#L63-L166)

### Authentication with JWT
- Middleware validates Authorization header and verifies JWT using a shared secret.
- Registration hashes passwords and returns a signed token.
- Login verifies credentials and returns a signed token.

Implementation references:
- JWT verification middleware: [server.js](file://backend/server.js#L169-L184)
- Registration flow: [server.js](file://backend/server.js#L266-L293)
- Login flow: [server.js](file://backend/server.js#L295-L330)

```mermaid
sequenceDiagram
participant C as "Client"
participant E as "Express App"
participant J as "JWT"
participant P as "PostgreSQL"
C->>E : POST /api/login
E->>P : Query user by username
P-->>E : User row
E->>E : Verify password
E->>J : Sign token {id, username}
E-->>C : {user, token}
C->>E : Protected request with Authorization
E->>J : Verify token
J-->>E : Decoded user
E-->>C : Proceed to route handler
```

**Diagram sources**
- [server.js](file://backend/server.js#L295-L330)
- [server.js](file://backend/server.js#L169-L184)

**Section sources**
- [server.js](file://backend/server.js#L169-L184)
- [server.js](file://backend/server.js#L266-L330)

### File Uploads with Multer
- Disk storage configured with a unique filename generator and a 100 MB size limit.
- Allowed file types restricted to common image formats.
- Single and multiple file upload endpoints protected by JWT.

Implementation references:
- Storage configuration: [server.js](file://backend/server.js#L29-L42)
- File filter: [server.js](file://backend/server.js#L43-L52)
- Single upload endpoint: [server.js](file://backend/server.js#L228-L239)
- Multiple upload endpoint: [server.js](file://backend/server.js#L241-L264)

```mermaid
flowchart TD
Req["HTTP Request"] --> Check["JWT Auth"]
Check --> |Valid| Multer["Multer Storage"]
Check --> |Invalid| Err["401/403"]
Multer --> Save["Write to uploads/<filename>"]
Save --> Resp["Return URL path(s)"]
```

**Diagram sources**
- [server.js](file://backend/server.js#L29-L52)
- [server.js](file://backend/server.js#L228-L264)

**Section sources**
- [server.js](file://backend/server.js#L29-L52)
- [server.js](file://backend/server.js#L228-L264)

### WebSocket Real-Time Messaging
- WebSocket server listens on the same HTTP server.
- Clients authenticate by sending a message with type "auth" and a JWT token.
- On successful verification, the client is associated with a user ID and receives an auth_success message.
- Broadcast utility sends updates to all connected clients.

Implementation references:
- WebSocket server setup: [server.js](file://backend/server.js#L14-L16)
- Connection handler: [server.js](file://backend/server.js#L187-L213)
- Broadcast utility: [server.js](file://backend/server.js#L216-L223)
- Message creation/update/deletion routes trigger broadcasts: [server.js](file://backend/server.js#L535-L543), [server.js](file://backend/server.js#L599-L607), [server.js](file://backend/server.js#L631-L639)

```mermaid
sequenceDiagram
participant C as "Client"
participant W as "WebSocket Server"
participant J as "JWT"
participant P as "PostgreSQL"
C->>W : Connect
C->>W : {type : "auth", token}
W->>J : Verify token
J-->>W : {id}
W-->>C : {type : "auth_success", userId}
C->>W : {type : "message_created", ...}
W-->>C : Broadcast to others
```

**Diagram sources**
- [server.js](file://backend/server.js#L187-L223)
- [server.js](file://backend/server.js#L535-L543)
- [server.js](file://backend/server.js#L599-L607)
- [server.js](file://backend/server.js#L631-L639)

**Section sources**
- [server.js](file://backend/server.js#L14-L23)
- [server.js](file://backend/server.js#L187-L223)
- [server.js](file://backend/server.js#L519-L643)

### Route Handlers: User, Ad, and Message Management
- User endpoints: register, login, profile retrieval
- Ad endpoints: create, update, delete, list, detail, and user’s ads
- Message endpoints: send, list, update, delete, with broadcasting on changes

Implementation references:
- User endpoints: [server.js](file://backend/server.js#L266-L350)
- Ad endpoints: [server.js](file://backend/server.js#L352-L430)
- Message endpoints: [server.js](file://backend/server.js#L519-L643)

```mermaid
flowchart TD
UReg["POST /api/register"] --> Hash["Hash password"]
Hash --> InsertU["INSERT users"]
InsertU --> Token["Sign JWT"]
Token --> UResp["Return user + token"]
ULog["POST /api/login"] --> FindU["SELECT user by username"]
FindU --> Compare["Compare password"]
Compare --> Token2["Sign JWT"]
Token2 --> LResp["Return user + token"]
ACreate["POST /api/ads"] --> InsertA["INSERT ads"]
InsertA --> ACResp["Return ad"]
AUpdate["PUT /api/ads/:id"] --> CheckA["Verify ownership"]
CheckA --> UpdateA["UPDATE ads"]
UpdateA --> AUResp["Return ad"]
ADelete["DELETE /api/ads/:id"] --> CheckD["Verify ownership"]
CheckD --> DelA["DELETE ads"]
DelA --> ADResp["Return success"]
MsgSend["POST /api/messages"] --> InsertM["INSERT messages"]
InsertM --> Broad["Broadcast message_created"]
Broad --> MSResp["Return message"]
MsgUpd["PUT /api/messages/:id"] --> CheckM["Verify ownership"]
CheckM --> UpdateM["UPDATE messages"]
UpdateM --> Broad2["Broadcast message_updated"]
Broad2 --> MUResp["Return message"]
MsgDel["DELETE /api/messages/:id"] --> CheckMD["Verify ownership"]
CheckMD --> DelM["DELETE messages"]
DelM --> Broad3["Broadcast message_deleted"]
Broad3 --> MDResp["Return success"]
```

**Diagram sources**
- [server.js](file://backend/server.js#L266-L350)
- [server.js](file://backend/server.js#L352-L430)
- [server.js](file://backend/server.js#L519-L643)

**Section sources**
- [server.js](file://backend/server.js#L266-L350)
- [server.js](file://backend/server.js#L352-L430)
- [server.js](file://backend/server.js#L519-L643)

### Health Check Endpoint
- GET /health returns a simple status response for monitoring.

Implementation references:
- Health endpoint: [server.js](file://backend/server.js#L646-L648)

**Section sources**
- [server.js](file://backend/server.js#L646-L648)

## Dependency Analysis
External libraries and their roles:
- express: Web framework
- cors: Cross-origin resource sharing
- body-parser: Request body parsing
- pg: PostgreSQL client and connection pooling
- bcryptjs: Password hashing
- jsonwebtoken: JWT signing and verification
- multer: File upload handling
- ws: WebSocket server

Containerization and runtime:
- Dockerfile builds a minimal production image, installs only production dependencies, exposes port 3000, runs as a non-root user, and starts with npm start.
- docker-compose orchestrates db, backend, and frontend services locally.
- Kubernetes manifests define backend and database deployments and services in the leboncoin namespace.

```mermaid
graph LR
Pkg["package.json deps"] --> E["express"]
Pkg --> C["cors"]
Pkg --> BP["body-parser"]
Pkg --> PG["pg"]
Pkg --> BC["bcryptjs"]
Pkg --> JWT["jsonwebtoken"]
Pkg --> MU["multer"]
Pkg --> WS["ws"]
DF["Dockerfile"] --> IMG["Production Image"]
DC["docker-compose.yml"] --> DEV["Local Dev Stack"]
K8S["Kubernetes manifests"] --> CLUS["Cluster Deployment"]
```

**Diagram sources**
- [package.json](file://backend/package.json#L10-L21)
- [Dockerfile](file://backend/Dockerfile#L1-L28)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [backend.yaml](file://k8s/backend.yaml#L1-L46)
- [db.yaml](file://k8s/db.yaml#L1-L48)

**Section sources**
- [package.json](file://backend/package.json#L10-L21)
- [Dockerfile](file://backend/Dockerfile#L1-L28)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [backend.yaml](file://k8s/backend.yaml#L1-L46)
- [db.yaml](file://k8s/db.yaml#L1-L48)

## Performance Considerations
- Connection pooling: The pg.Pool manages database connections efficiently; ensure environment variables are set appropriately for production.
- File uploads: Limitations are enforced (size and type), but consider adding rate limiting and virus scanning for production.
- WebSocket scalability: The current implementation stores client associations in memory. For horizontal scaling, external session storage or Redis would be needed.
- Middleware order: Keep CORS and body parsers early to avoid unnecessary work later.
- Indexes: Consider adding indexes on frequently queried columns (e.g., users.username, ads.user_id, messages.sender_id/receiver_id) for improved query performance.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and diagnostics:
- Database connectivity errors during startup indicate incorrect environment variables or database downtime. Verify DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD.
- JWT errors (invalid/expired) suggest misconfigured JWT_SECRET or missing/incorrect Authorization header.
- File upload failures can stem from invalid token, unsupported file types, or exceeding size limits.
- WebSocket authentication failures occur when clients do not send a valid token or when the token is expired.
- Health endpoint returns OK when the server is reachable and database initialization completes.

Operational references:
- Database initialization and error logging: [server.js](file://backend/server.js#L162-L166)
- JWT verification errors: [server.js](file://backend/server.js#L177-L183)
- Upload validation and error responses: [server.js](file://backend/server.js#L43-L52), [server.js](file://backend/server.js#L230-L239), [server.js](file://backend/server.js#L247-L264)
- WebSocket auth and close handling: [server.js](file://backend/server.js#L195-L203), [server.js](file://backend/server.js#L209-L213)
- Health endpoint: [server.js](file://backend/server.js#L646-L648)

**Section sources**
- [server.js](file://backend/server.js#L162-L166)
- [server.js](file://backend/server.js#L177-L183)
- [server.js](file://backend/server.js#L43-L52)
- [server.js](file://backend/server.js#L230-L239)
- [server.js](file://backend/server.js#L247-L264)
- [server.js](file://backend/server.js#L195-L203)
- [server.js](file://backend/server.js#L209-L213)
- [server.js](file://backend/server.js#L646-L648)

## Conclusion
The backend implements a focused, modular architecture centered on Express.js, PostgreSQL, JWT authentication, file uploads, and WebSocket real-time messaging. Its design emphasizes simplicity and clarity, with inline database initialization and straightforward middleware usage. Containerization and Kubernetes manifests support both local development and cluster-based deployment, while environment variables enable secure and flexible configuration.

[No sources needed since this section summarizes without analyzing specific files]