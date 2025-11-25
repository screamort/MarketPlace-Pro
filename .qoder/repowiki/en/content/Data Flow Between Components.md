# Data Flow Between Components

<cite>
**Referenced Files in This Document**
- [server.js](file://backend/server.js)
- [index.html](file://frontend/index.html)
- [nginx.conf](file://frontend/nginx.conf)
- [default.conf](file://frontend/default.conf)
- [Dockerfile.frontend](file://frontend/Dockerfile)
- [Dockerfile.backend](file://backend/Dockerfile)
- [docker-compose.yml](file://docker-compose.yml)
- [ingress.yaml](file://k8s/ingress.yaml)
- [frontend.yaml](file://k8s/frontend.yaml)
- [backend.yaml](file://k8s/backend.yaml)
- [db.yaml](file://k8s/db.yaml)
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
This document explains the end-to-end data flow in Mini Leboncoin, from user interactions in the frontend to backend processing and database persistence, including real-time messaging and file uploads. It covers:
- How frontend requests reach the backend via Nginx and Kubernetes Ingress
- JWT-based authentication and protected routes
- PostgreSQL-backed CRUD operations for ads and messages
- Real-time messaging via WebSocket broadcasts
- File upload pipeline and static asset serving
- Environment variables and configuration impacting routing and service discovery

## Project Structure
The system comprises:
- Frontend: Static SPA served by Nginx with reverse proxy to backend APIs and WebSocket
- Backend: Express.js server with JWT auth, Multer uploads, WebSocket server, and PostgreSQL pool
- Database: PostgreSQL managed as a Kubernetes service and persistent volume
- Orchestration: Docker Compose for local dev and Kubernetes manifests for production-like deployment

```mermaid
graph TB
subgraph "Frontend"
FE_NGINX["Nginx (frontend)"]
FE_APP["SPA (index.html)"]
end
subgraph "Networking"
INGRESS["Kubernetes Ingress"]
NGINX_LOCAL["Nginx (local compose)"]
end
subgraph "Backend"
BE_EXPRESS["Express.js server"]
WS["WebSocket server"]
DB_POOL["PostgreSQL Pool"]
end
subgraph "Database"
PG["PostgreSQL"]
end
FE_APP --> FE_NGINX
FE_NGINX --> INGRESS
FE_NGINX --> NGINX_LOCAL
INGRESS --> BE_EXPRESS
NGINX_LOCAL --> BE_EXPRESS
BE_EXPRESS --> DB_POOL
DB_POOL --> PG
BE_EXPRESS --> WS
```

**Diagram sources**
- [index.html](file://frontend/index.html#L646-L764)
- [nginx.conf](file://frontend/nginx.conf#L1-L43)
- [default.conf](file://frontend/default.conf#L1-L52)
- [server.js](file://backend/server.js#L1-L60)
- [ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)

**Section sources**
- [index.html](file://frontend/index.html#L646-L764)
- [nginx.conf](file://frontend/nginx.conf#L1-L43)
- [default.conf](file://frontend/default.conf#L1-L52)
- [server.js](file://backend/server.js#L1-L60)
- [ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)

## Core Components
- Frontend SPA and Nginx:
  - Serves static assets and proxies API calls to backend
  - Proxies WebSocket connections to backend
  - Sets upload size limits and CORS headers
- Backend Express server:
  - Authentication middleware validates JWT
  - Routes for user registration/login/profile, ads CRUD, and messages CRUD
  - File upload handlers using Multer with disk storage
  - WebSocket server for real-time messaging
  - PostgreSQL connection pool with dynamic migrations
- Database:
  - PostgreSQL with users, ads, and messages tables
  - Persistent storage via PVC in Kubernetes

**Section sources**
- [index.html](file://frontend/index.html#L646-L764)
- [server.js](file://backend/server.js#L168-L224)
- [server.js](file://backend/server.js#L227-L643)
- [db.yaml](file://k8s/db.yaml#L1-L48)

## Architecture Overview
The request/response lifecycle follows a predictable path:
- User interacts with the SPA (login, register, ad creation, messaging)
- Requests are proxied by Nginx to Express endpoints
- Express authenticates with JWT and performs database operations
- WebSocket broadcasts updates to connected clients
- Uploaded files are stored on disk and served via static route

```mermaid
sequenceDiagram
participant U as "User"
participant FE as "Frontend SPA"
participant NX as "Nginx"
participant EX as "Express Server"
participant DB as "PostgreSQL"
participant WS as "WebSocket Server"
U->>FE : "Click Login/Register/Publish/Message"
FE->>NX : "HTTP GET/POST /api/*"
NX->>EX : "Proxy to backend : 3000"
EX->>EX : "authenticateToken()"
EX->>DB : "Execute SQL"
DB-->>EX : "Rows/Errors"
EX-->>NX : "JSON response"
NX-->>FE : "HTTP response"
FE->>WS : "Connect /ws with Bearer token"
WS-->>FE : "auth_success"
EX->>DB : "INSERT/UPDATE/DELETE messages"
EX->>WS : "broadcastMessageUpdate(...)"
WS-->>FE : "message_created/updated/deleted"
```

**Diagram sources**
- [index.html](file://frontend/index.html#L646-L764)
- [default.conf](file://frontend/default.conf#L1-L52)
- [server.js](file://backend/server.js#L168-L224)
- [server.js](file://backend/server.js#L519-L547)
- [server.js](file://backend/server.js#L216-L223)

## Detailed Component Analysis

### Request/Response Cycle: Login
- Frontend sends a POST to /api/login with username/password
- Backend verifies credentials against the users table and returns a signed JWT
- Frontend stores the token and uses it for subsequent authenticated requests

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant NX as "Nginx"
participant EX as "Express"
participant DB as "PostgreSQL"
FE->>NX : "POST /api/login"
NX->>EX : "Proxy to backend : 3000"
EX->>DB : "SELECT user by username"
DB-->>EX : "User row"
EX->>EX : "bcrypt compare"
EX->>EX : "jwt.sign(user)"
EX-->>NX : "200 { user, token }"
NX-->>FE : "200 { user, token }"
```

**Diagram sources**
- [index.html](file://frontend/index.html#L1819-L1836)
- [server.js](file://backend/server.js#L296-L330)
- [server.js](file://backend/server.js#L62-L81)

**Section sources**
- [index.html](file://frontend/index.html#L1819-L1836)
- [server.js](file://backend/server.js#L296-L330)

### Request/Response Cycle: Ad Creation
- Frontend posts to /api/ads with ad fields and images
- Backend validates presence of required fields and inserts into ads
- On success, returns the created ad

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant NX as "Nginx"
participant EX as "Express"
participant DB as "PostgreSQL"
FE->>NX : "POST /api/ads"
NX->>EX : "Proxy to backend : 3000"
EX->>EX : "authenticateToken()"
EX->>DB : "INSERT INTO ads ..."
DB-->>EX : "Row"
EX-->>NX : "201 { ad }"
NX-->>FE : "201 { ad }"
```

**Diagram sources**
- [index.html](file://frontend/index.html#L1984-L2026)
- [server.js](file://backend/server.js#L352-L371)
- [server.js](file://backend/server.js#L168-L184)

**Section sources**
- [index.html](file://frontend/index.html#L1984-L2026)
- [server.js](file://backend/server.js#L352-L371)

### Request/Response Cycle: Messaging (POST /api/messages)
- Frontend posts to /api/messages with receiver_id, ad_id, and content
- Backend validates fields, persists message, and broadcasts via WebSocket
- Clients receive real-time updates

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant NX as "Nginx"
participant EX as "Express"
participant DB as "PostgreSQL"
participant WS as "WebSocket"
FE->>NX : "POST /api/messages"
NX->>EX : "Proxy to backend : 3000"
EX->>EX : "authenticateToken()"
EX->>DB : "INSERT INTO messages ..."
DB-->>EX : "Row"
EX->>WS : "broadcastMessageUpdate('message_created', ...)"
WS-->>FE : "message_created"
EX-->>NX : "201 { message }"
NX-->>FE : "201 { message }"
```

**Diagram sources**
- [index.html](file://frontend/index.html#L1543-L1573)
- [server.js](file://backend/server.js#L519-L547)
- [server.js](file://backend/server.js#L216-L223)

**Section sources**
- [index.html](file://frontend/index.html#L1543-L1573)
- [server.js](file://backend/server.js#L519-L547)

### Real-Time Messaging Flow
- Frontend connects to /ws with Authorization header
- Backend verifies token and registers client
- On message insert/update/delete, backend broadcasts event to all connected clients

```mermaid
flowchart TD
Start(["Client connects /ws"]) --> SendAuth["Send {type:'auth', token}"]
SendAuth --> Verify["Verify JWT"]
Verify --> |Valid| Register["Store client by user id"]
Verify --> |Invalid| Close["Close connection"]
Register --> Listen["Listen for events"]
Listen --> Event["Receive broadcast from backend"]
Event --> UpdateUI["Update UI (reload conversation/list)"]
Close --> End(["End"])
UpdateUI --> End
```

**Diagram sources**
- [index.html](file://frontend/index.html#L710-L764)
- [server.js](file://backend/server.js#L186-L214)
- [server.js](file://backend/server.js#L216-L223)

**Section sources**
- [index.html](file://frontend/index.html#L710-L764)
- [server.js](file://backend/server.js#L186-L214)

### File Upload Pipeline
- Frontend submits multipart/form-data to /api/upload or /api/upload-multiple
- Backend validates file types and sizes, stores on disk under uploads/
- Returns URLs to uploaded images; Nginx proxies /uploads to backend for serving

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant NX as "Nginx"
participant EX as "Express"
participant FS as "Disk (uploads/)"
FE->>NX : "POST /api/upload[-multiple]"
NX->>EX : "Proxy to backend : 3000"
EX->>FS : "Write file (Multer)"
EX-->>NX : "200 { imageUrl | imageUrls }"
NX-->>FE : "200 { imageUrl | imageUrls }"
FE->>NX : "GET /uploads/<filename>"
NX->>EX : "Proxy to backend : 3000"
EX-->>NX : "Serve file"
NX-->>FE : "200 Image"
```

**Diagram sources**
- [index.html](file://frontend/index.html#L1165-L1173)
- [server.js](file://backend/server.js#L227-L264)
- [server.js](file://backend/server.js#L59-L61)
- [default.conf](file://frontend/default.conf#L30-L39)
- [nginx.conf](file://frontend/nginx.conf#L27-L42)

**Section sources**
- [index.html](file://frontend/index.html#L1165-L1173)
- [server.js](file://backend/server.js#L227-L264)
- [default.conf](file://frontend/default.conf#L30-L39)
- [nginx.conf](file://frontend/nginx.conf#L27-L42)

### Environment Variables and Configuration Impact
- Backend reads DB_* and JWT_SECRET from environment variables
- Nginx sets client_max_body_size and proxies /api and /uploads
- Kubernetes Ingress routes / and /api to frontend and backend services respectively
- Docker Compose exposes ports and defines network/service dependencies

```mermaid
graph LR
ENV["Environment Variables<br/>DB_HOST,DB_PORT,DB_NAME,DB_USER,DB_PASSWORD,<br/>JWT_SECRET,PORT"] --> BE["Backend Container"]
BE --> DB["PostgreSQL Service"]
ENV --> FE["Frontend Container"]
FE --> NX["Nginx Config"]
NX --> BE
K8S["Kubernetes Ingress"] --> FE
K8S --> BE
DC["docker-compose.yml"] --> FE
DC --> BE
DC --> DB
```

**Diagram sources**
- [server.js](file://backend/server.js#L13-L20)
- [server.js](file://backend/server.js#L62-L70)
- [default.conf](file://frontend/default.conf#L1-L12)
- [nginx.conf](file://frontend/nginx.conf#L9-L11)
- [ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)

**Section sources**
- [server.js](file://backend/server.js#L13-L20)
- [server.js](file://backend/server.js#L62-L70)
- [default.conf](file://frontend/default.conf#L1-L12)
- [nginx.conf](file://frontend/nginx.conf#L9-L11)
- [ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)

## Dependency Analysis
- Frontend depends on:
  - Nginx for reverse proxy and static serving
  - Backend for all API endpoints and WebSocket
- Backend depends on:
  - PostgreSQL via pg.Pool
  - JWT for authentication
  - Multer for file uploads
  - WebSocket for real-time updates
- Kubernetes adds:
  - Ingress for external routing
  - Services for internal discovery
  - Persistent storage for DB

```mermaid
graph TB
FE["frontend/index.html"] --> NX["frontend/default.conf"]
NX --> BE["backend/server.js"]
BE --> JWT["jsonwebtoken"]
BE --> PG["pg.Pool"]
BE --> MU["multer"]
BE --> WS["ws"]
K8S_ING["k8s/ingress.yaml"] --> FE
K8S_ING --> BE
K8S_SVC_FE["k8s/frontend.yaml"] --> FE
K8S_SVC_BE["k8s/backend.yaml"] --> BE
K8S_SVC_DB["k8s/db.yaml"] --> PG
```

**Diagram sources**
- [index.html](file://frontend/index.html#L646-L764)
- [default.conf](file://frontend/default.conf#L1-L52)
- [server.js](file://backend/server.js#L1-L60)
- [ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [backend.yaml](file://k8s/backend.yaml#L1-L46)
- [db.yaml](file://k8s/db.yaml#L1-L48)

**Section sources**
- [index.html](file://frontend/index.html#L646-L764)
- [default.conf](file://frontend/default.conf#L1-L52)
- [server.js](file://backend/server.js#L1-L60)
- [ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [backend.yaml](file://k8s/backend.yaml#L1-L46)
- [db.yaml](file://k8s/db.yaml#L1-L48)

## Performance Considerations
- Nginx upload size limits prevent oversized requests
- Multer disk storage is simple but not ideal for scale; consider cloud storage for production
- WebSocket broadcasting iterates all connected clients; consider scaling horizontally with Redis pub/sub
- PostgreSQL queries use parameterized statements; ensure indexes on frequently queried columns (e.g., ads.user_id, messages.sender/receiver/ad_id)
- Frontend caching of images and pagination would improve UX for large datasets

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and where to look:
- Authentication failures:
  - Verify Authorization header presence and validity
  - Check JWT_SECRET and token expiration
- Database errors:
  - Inspect connection parameters and service readiness
  - Review migrations and table existence
- Upload errors:
  - Confirm file types and size limits
  - Ensure uploads directory permissions and disk availability
- WebSocket disconnects:
  - Validate token sent during auth handshake
  - Check reconnection logic and backend client map cleanup

**Section sources**
- [server.js](file://backend/server.js#L168-L184)
- [server.js](file://backend/server.js#L62-L70)
- [server.js](file://backend/server.js#L227-L264)
- [index.html](file://frontend/index.html#L710-L764)

## Conclusion
Mini Leboncoin demonstrates a clean separation of concerns: Nginx handles static assets and routing, Express manages authentication, business logic, and real-time updates, while PostgreSQL persists data. The design supports scalable growth by leveraging Kubernetes services and Ingress for routing, and can be extended with cloud storage and Redis pub/sub for uploads and WebSocket scalability.