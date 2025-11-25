# Technology Stack

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/package.json](file://backend/package.json)
- [backend/server.js](file://backend/server.js)
- [backend/Dockerfile](file://backend/Dockerfile)
- [frontend/package.json](file://frontend/package.json)
- [frontend/index.html](file://frontend/index.html)
- [frontend/nginx.conf](file://frontend/nginx.conf)
- [frontend/Dockerfile](file://frontend/Dockerfile)
- [k8s/backend.yaml](file://k8s/backend.yaml)
- [k8s/frontend.yaml](file://k8s/frontend.yaml)
- [k8s/db.yaml](file://k8s/db.yaml)
- [k8s/ingress.yaml](file://k8s/ingress.yaml)
- [docker-compose.yml](file://docker-compose.yml)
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
This section documents the technology stack used in Mini Leboncoin across frontend, backend, database, and infrastructure layers. It explains how each technology is implemented in the codebase, highlights key packages and configuration, and provides best practices aligned with the project’s architecture and deployment model.

## Project Structure
The project is organized into four primary areas:
- Frontend: Static React application served by Nginx
- Backend: Node.js/Express REST API with WebSocket support and file upload handling
- Database: PostgreSQL persistence
- Infrastructure: Docker containerization and Kubernetes orchestration (via Minikube), with Nginx reverse proxying and Ingress exposure

```mermaid
graph TB
subgraph "Frontend"
FE_HTML["index.html"]
FE_NGINX_CONF["nginx.conf"]
FE_DOCKERFILE["frontend/Dockerfile"]
end
subgraph "Backend"
BE_SERVER["server.js"]
BE_PKG["backend/package.json"]
BE_DOCKERFILE["backend/Dockerfile"]
end
subgraph "Database"
DB_DEPLOY["k8s/db.yaml"]
end
subgraph "Infrastructure"
K8S_BACKEND["k8s/backend.yaml"]
K8S_FRONTEND["k8s/frontend.yaml"]
K8S_INGRESS["k8s/ingress.yaml"]
DOCKER_COMPOSE["docker-compose.yml"]
end
FE_HTML --> FE_NGINX_CONF
FE_NGINX_CONF --> BE_SERVER
BE_SERVER --> DB_DEPLOY
K8S_BACKEND --> BE_SERVER
K8S_FRONTEND --> FE_NGINX_CONF
K8S_INGRESS --> K8S_FRONTEND
DOCKER_COMPOSE --> BE_SERVER
DOCKER_COMPOSE --> FE_NGINX_CONF
```

**Diagram sources**
- [frontend/index.html](file://frontend/index.html#L1-L200)
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)
- [backend/server.js](file://backend/server.js#L1-L120)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)

**Section sources**
- [README.md](file://README.md#L118-L126)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

## Core Components
- Frontend: HTML5, CSS3, JavaScript, and React are used to build a responsive single-page application. The frontend is packaged as a static site and served by Nginx, which also proxies API requests to the backend.
- Backend: Node.js with Express.js powers the REST API. It integrates PostgreSQL via the pg library, JWT authentication via jsonwebtoken, file uploads via multer, and WebSocket support via ws.
- Database: PostgreSQL is configured as a persistent service with a dedicated PVC for data durability.
- Infrastructure: Docker images are built for both frontend and backend. Kubernetes manifests deploy and expose services, while Ingress routes traffic to the frontend and backend.

Best practices:
- Use HTTPS and secure cookies for JWT in production.
- Implement rate limiting and input validation for uploads.
- Scale deployments horizontally with multiple replicas.
- Persist secrets and environment variables via Kubernetes Secrets.

**Section sources**
- [README.md](file://README.md#L118-L126)
- [frontend/package.json](file://frontend/package.json#L1-L30)
- [backend/package.json](file://backend/package.json#L1-L23)
- [backend/server.js](file://backend/server.js#L1-L120)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

## Architecture Overview
The system follows a 3-tier architecture:
- Presentation tier: React SPA served by Nginx
- Application tier: Node.js/Express REST API with WebSocket messaging
- Data tier: PostgreSQL with migrations and dynamic schema adjustments

```mermaid
graph TB
Client["Browser"]
NginxFE["Nginx (frontend)"]
API["Express API (server.js)"]
WS["WebSocket Server"]
DB["PostgreSQL"]
Client --> NginxFE
NginxFE --> API
Client --> WS
API --> DB
WS --> API
```

**Diagram sources**
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)
- [backend/server.js](file://backend/server.js#L1-L120)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)

**Section sources**
- [README.md](file://README.md#L9-L14)
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)
- [backend/server.js](file://backend/server.js#L1-L120)

## Detailed Component Analysis

### Frontend: HTML, CSS, JavaScript, React
- Implementation: The frontend is a single-page application built with HTML, CSS, and JavaScript, enhanced with React-like view management and routing. It uses Nginx to serve static assets and proxy API calls to the backend.
- Key behaviors:
  - Uses a centralized API utility to communicate with the backend under the /api prefix.
  - Integrates WebSocket for real-time messaging updates.
  - Provides a carousel and preview for uploaded images.
- Containerization: Built into an Nginx Alpine image and exposed on port 80.

Best practices:
- Externalize API base URL via environment variables.
- Implement robust error handling and loading states.
- Use HTTPS and Content Security Policy headers.

**Section sources**
- [frontend/index.html](file://frontend/index.html#L600-L800)
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)
- [frontend/package.json](file://frontend/package.json#L1-L30)
- [frontend/Dockerfile](file://frontend/Dockerfile#L1-L17)

### Backend: Node.js, Express.js, PostgreSQL, JWT, Multer, WebSocket
- Implementation overview:
  - Express server with CORS and body parsing middleware.
  - PostgreSQL connection via pg.Pool with dynamic table creation and migrations.
  - JWT-based authentication middleware and endpoints for register, login, and profile.
  - File upload endpoints using multer with disk storage and image filters.
  - WebSocket server for real-time message notifications.
- Key endpoints:
  - Authentication: POST /api/register, POST /api/login, GET /api/profile
  - Ads: POST/GET/PUT/DELETE /api/ads and GET /api/user/ads
  - Messaging: POST/GET/PUT/DELETE /api/messages
  - Uploads: POST /api/upload and POST /api/upload-multiple
  - Health: GET /health
- Containerization: Built on Node.js Alpine image, runs on port 3000, and uses a non-root user.

Best practices:
- Hash passwords with bcrypt and rotate JWT secrets.
- Validate and sanitize all inputs and query parameters.
- Implement rate limiting and file size/type checks.
- Use HTTPS and enforce secure WebSocket connections.

**Section sources**
- [backend/server.js](file://backend/server.js#L1-L120)
- [backend/server.js](file://backend/server.js#L226-L330)
- [backend/server.js](file://backend/server.js#L352-L430)
- [backend/server.js](file://backend/server.js#L519-L643)
- [backend/server.js](file://backend/server.js#L645-L658)
- [backend/package.json](file://backend/package.json#L1-L23)
- [backend/Dockerfile](file://backend/Dockerfile#L1-L28)

### Database: PostgreSQL
- Implementation:
  - PostgreSQL deployment with a persistent volume claim for durability.
  - Service exposes port 5432 internally.
  - Backend connects using environment variables for host, port, database, user, and password.
- Schema:
  - Users, Ads, and Messages tables with appropriate constraints and indexes.
  - Dynamic migration logic to add new columns safely.

Best practices:
- Use Kubernetes Secrets for credentials.
- Back up data regularly and monitor disk usage.
- Optimize queries and add indexes for frequent filters.

**Section sources**
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [backend/server.js](file://backend/server.js#L62-L166)

### Infrastructure: Docker, Kubernetes, Nginx, Ingress
- Docker:
  - Separate images for backend (Node.js) and frontend (Nginx).
  - docker-compose orchestrates local development with explicit port mappings and volumes.
- Kubernetes:
  - Namespaces and Deployments for backend and frontend.
  - Services: ClusterIP for backend, NodePort for frontend.
  - Ingress routes:
    - Host leboncoin.local
    - Path / to frontend-service
    - Path /api to backend-service
- Best practices:
  - Enable TLS termination at the Ingress.
  - Use resource limits and readiness/liveness probes.
  - Split namespaces for dev/staging/prod.

**Section sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [README.md](file://README.md#L15-L28)

## Architecture Overview

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Nginx as "Nginx (frontend)"
participant API as "Express API (server.js)"
participant WS as "WebSocket Server"
participant DB as "PostgreSQL"
Browser->>Nginx : "GET /"
Nginx-->>Browser : "Serve index.html"
Browser->>Nginx : "POST /api/login"
Nginx->>API : "Proxy /api to backend"
API->>DB : "Query user"
DB-->>API : "User record"
API-->>Nginx : "JWT token"
Nginx-->>Browser : "Response"
Browser->>WS : "Connect /ws"
WS-->>Browser : "Auth success"
API->>WS : "Broadcast message events"
WS-->>Browser : "Live updates"
```

**Diagram sources**
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)
- [backend/server.js](file://backend/server.js#L1-L120)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

## Detailed Component Analysis

### Frontend: Nginx Reverse Proxy and API Routing
- Nginx serves static files and proxies:
  - /api to backend service
  - /uploads to backend for serving uploaded images
- Enables CORS and sets upload size limits.

Best practices:
- Use a dedicated subdomain for uploads.
- Add caching headers for static assets.
- Configure gzip compression.

**Section sources**
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)

### Backend: REST API and WebSocket Messaging
- REST endpoints:
  - Authentication: register, login, profile
  - Ads: CRUD operations with filtering and pagination
  - Messaging: CRUD operations with real-time updates
  - Uploads: Single and multiple image uploads
- WebSocket:
  - Authentication via JWT
  - Broadcasts message lifecycle events to connected clients

```mermaid
sequenceDiagram
participant Client as "Client"
participant API as "Express API"
participant WS as "WebSocket Server"
participant DB as "PostgreSQL"
Client->>API : "POST /api/messages"
API->>DB : "Insert message"
DB-->>API : "Success"
API->>WS : "Broadcast message_created"
WS-->>Client : "message_created event"
```

**Diagram sources**
- [backend/server.js](file://backend/server.js#L519-L570)
- [backend/server.js](file://backend/server.js#L215-L224)

**Section sources**
- [backend/server.js](file://backend/server.js#L226-L330)
- [backend/server.js](file://backend/server.js#L352-L430)
- [backend/server.js](file://backend/server.js#L519-L643)
- [backend/server.js](file://backend/server.js#L645-L658)

### Database: Schema and Migrations
- Tables:
  - Users: id, username, email, password
  - Ads: references users, with rich location and media fields
  - Messages: references users and ads, with edit tracking
- Migrations:
  - Conditional column additions to support evolving schema

Best practices:
- Use transactions for batch operations.
- Add indexes on frequently filtered columns (category, location, created_at).
- Monitor slow queries and query plans.

**Section sources**
- [backend/server.js](file://backend/server.js#L71-L166)

### Infrastructure: Kubernetes Deployments and Ingress
- Backend:
  - Deployment with replicas and environment variables
  - Service ClusterIP on port 3000
- Frontend:
  - Deployment with replicas
  - Service NodePort on port 80
- Ingress:
  - Host leboncoin.local
  - Routes / to frontend-service and /api to backend-service

Best practices:
- Use Ingress TLS and certificate managers.
- Add autoscaling policies for CPU/memory.
- Secure internal services with network policies.

**Section sources**
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

## Dependency Analysis

```mermaid
graph LR
subgraph "Frontend"
FE_PKG["frontend/package.json"]
FE_INDEX["frontend/index.html"]
FE_NGINX["frontend/nginx.conf"]
end
subgraph "Backend"
BE_PKG["backend/package.json"]
BE_SERVER["backend/server.js"]
end
subgraph "Database"
DB_DEPLOY["k8s/db.yaml"]
end
FE_PKG --> FE_INDEX
FE_NGINX --> BE_SERVER
BE_PKG --> BE_SERVER
BE_SERVER --> DB_DEPLOY
```

**Diagram sources**
- [frontend/package.json](file://frontend/package.json#L1-L30)
- [frontend/index.html](file://frontend/index.html#L600-L800)
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)
- [backend/package.json](file://backend/package.json#L1-L23)
- [backend/server.js](file://backend/server.js#L1-L120)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)

**Section sources**
- [frontend/package.json](file://frontend/package.json#L1-L30)
- [backend/package.json](file://backend/package.json#L1-L23)
- [backend/server.js](file://backend/server.js#L1-L120)

## Performance Considerations
- Frontend:
  - Serve compressed assets and enable browser caching.
  - Lazy-load heavy components and images.
- Backend:
  - Use connection pooling and limit concurrent uploads.
  - Add query indexes and optimize joins.
  - Implement rate limiting for authentication and uploads.
- Database:
  - Monitor disk I/O and tune shared_buffers and work_mem.
  - Use backups and replication for HA.
- Infrastructure:
  - Horizontal scaling with replicas and HPA.
  - Place Ingress and CDN in front of the cluster for caching.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Authentication failures:
  - Verify JWT secret and token validity.
  - Check CORS and Authorization headers.
- Upload errors:
  - Confirm multer configuration and file size/type filters.
  - Ensure uploads directory permissions and static route mapping.
- Database connectivity:
  - Validate DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD.
  - Check PVC and Pod restarts.
- WebSocket disconnections:
  - Confirm token authentication and reconnection logic.
  - Inspect Ingress and TLS termination.

**Section sources**
- [backend/server.js](file://backend/server.js#L168-L184)
- [backend/server.js](file://backend/server.js#L226-L264)
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [frontend/index.html](file://frontend/index.html#L709-L771)

## Conclusion
Mini Leboncoin employs a modern, container-first stack with clear separation of concerns. The frontend is lightweight and reactive, the backend is modular and real-time enabled, and the database is durable and scalable. Kubernetes and Docker streamline deployment and operations, while Nginx and Ingress provide robust ingress control. Following the best practices outlined here will help maintain reliability, security, and performance as the project evolves.

[No sources needed since this section summarizes without analyzing specific files]