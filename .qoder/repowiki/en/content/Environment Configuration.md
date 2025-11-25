# Environment Configuration

<cite>
**Referenced Files in This Document**
- [server.js](file://backend/server.js)
- [docker-compose.yml](file://docker-compose.yml)
- [backend.yaml](file://k8s/backend.yaml)
- [db.yaml](file://k8s/db.yaml)
- [db-pvc.yaml](file://k8s/db-pvc.yaml)
- [namespace.yaml](file://k8s/namespace.yaml)
- [ingress.yaml](file://k8s/ingress.yaml)
- [nginx.conf](file://frontend/nginx.conf)
- [default.conf](file://frontend/default.conf)
- [package.json](file://backend/package.json)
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
This section documents how environment configuration is handled across environments for Mini Leboncoin. It explains which environment variables are used by the backend, how defaults are applied, and how configuration differs between Docker Compose (development) and Kubernetes (production-like) deployments. It also covers how secrets are currently managed (in plaintext) and provides recommendations for improvement.

## Project Structure
The environment configuration spans three primary areas:
- Backend runtime configuration via environment variables consumed by the Node.js server
- Docker Compose orchestration defining services, networks, volumes, and environment injection for local development
- Kubernetes manifests defining services, deployments, and secret management primitives

```mermaid
graph TB
subgraph "Development (Docker Compose)"
DC_DB["PostgreSQL container<br/>with environment"]
DC_BE["Backend container<br/>environment injected"]
DC_FE["Frontend container<br/>Nginx proxy to backend"]
DC_NET["Network 'app-network'"]
DC_VOL["Volume 'postgres_data'"]
end
subgraph "Kubernetes"
NS["Namespace 'leboncoin'"]
K_DB_DEP["Postgres Deployment"]
K_DB_SVC["Postgres Service"]
K_BE_DEP["Backend Deployment"]
K_BE_SVC["Backend Service"]
K_FE_DEP["Frontend Deployment"]
K_FE_SVC["Frontend Service"]
K_ING["Ingress 'leboncoin-ingress'"]
PVC["PersistentVolumeClaim 'postgres-pvc'"]
end
DC_DB --- DC_NET
DC_BE --- DC_NET
DC_FE --- DC_NET
DC_DB --- DC_VOL
NS --- K_DB_DEP
NS --- K_DB_SVC
NS --- K_BE_DEP
NS --- K_BE_SVC
NS --- K_FE_DEP
NS --- K_FE_SVC
NS --- K_ING
K_DB_DEP --- PVC
```

**Diagram sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

**Section sources**
- [README.md](file://README.md#L46-L94)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)

## Core Components
This section enumerates the environment variables used by the backend and their purpose and defaults as observed in the code and configuration files.

- DB_HOST
  - Purpose: Host address for the PostgreSQL database connection pool
  - Default: localhost (when not set)
  - Used in: [server.js](file://backend/server.js#L63-L69)
  - Injected in Docker Compose: [docker-compose.yml](file://docker-compose.yml#L25-L34)
  - Injected in Kubernetes: [k8s/backend.yaml](file://k8s/backend.yaml#L21-L31)

- DB_PORT
  - Purpose: Port for the PostgreSQL database connection pool
  - Default: 5432 (when not set)
  - Used in: [server.js](file://backend/server.js#L63-L69)
  - Injected in Docker Compose: [docker-compose.yml](file://docker-compose.yml#L25-L34)
  - Injected in Kubernetes: [k8s/backend.yaml](file://k8s/backend.yaml#L21-L31)

- DB_NAME
  - Purpose: Name of the PostgreSQL database
  - Default: marketplace (when not set)
  - Used in: [server.js](file://backend/server.js#L63-L69)
  - Injected in Docker Compose: [docker-compose.yml](file://docker-compose.yml#L25-L34)
  - Injected in Kubernetes: [k8s/backend.yaml](file://k8s/backend.yaml#L21-L31)

- DB_USER
  - Purpose: Username for the PostgreSQL database connection pool
  - Default: user (when not set)
  - Used in: [server.js](file://backend/server.js#L63-L69)
  - Injected in Docker Compose: [docker-compose.yml](file://docker-compose.yml#L25-L34)
  - Injected in Kubernetes: [k8s/backend.yaml](file://k8s/backend.yaml#L21-L31)

- DB_PASSWORD
  - Purpose: Password for the PostgreSQL database connection pool
  - Default: password (when not set)
  - Used in: [server.js](file://backend/server.js#L63-L69)
  - Injected in Docker Compose: [docker-compose.yml](file://docker-compose.yml#L25-L34)
  - Injected in Kubernetes: [k8s/backend.yaml](file://k8s/backend.yaml#L21-L31)

- JWT_SECRET
  - Purpose: Secret key used to sign and verify JWT tokens
  - Default: leboncoin_secret_key (when not set)
  - Used in: [server.js](file://backend/server.js#L16-L18), [server.js](file://backend/server.js#L177-L183), [server.js](file://backend/server.js#L283-L284), [server.js](file://backend/server.js#L321-L327), [server.js](file://backend/server.js#L196-L203)

- PORT
  - Purpose: Port on which the backend HTTP server listens
  - Default: 3000 (when not set)
  - Used in: [server.js](file://backend/server.js#L16-L18)
  - Exposed in Docker Compose: [docker-compose.yml](file://docker-compose.yml#L23-L24)
  - Exposed in Kubernetes: [k8s/backend.yaml](file://k8s/backend.yaml#L18-L21)

Notes on defaults:
- Defaults are defined in the backend code and are also reflected in Docker Compose and Kubernetes manifests for convenience and consistency.
- The backend does not define a JWT_SECRET or PORT environment variable itself; these defaults are applied by the code.

**Section sources**
- [server.js](file://backend/server.js#L16-L18)
- [server.js](file://backend/server.js#L63-L69)
- [docker-compose.yml](file://docker-compose.yml#L23-L34)
- [k8s/backend.yaml](file://k8s/backend.yaml#L18-L31)

## Architecture Overview
The environment configuration is shared across environments via explicit environment injection. The backend reads environment variables at startup to configure database connections and runtime behavior. Docker Compose and Kubernetes both inject these variables into the backend container, while the frontend proxies API calls to the backend service.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant DC as "Docker Compose"
participant BE as "Backend Container"
participant PG as "PostgreSQL Container"
participant FE as "Frontend Container"
Dev->>DC : "docker-compose up -d"
DC->>PG : "Start with environment variables"
DC->>BE : "Inject DB_* and JWT_SECRET"
BE->>PG : "Connect using DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD"
FE->>BE : "Proxy /api and /uploads to backend"
BE-->>FE : "Serve API responses"
```

**Diagram sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [server.js](file://backend/server.js#L63-L69)
- [frontend/nginx.conf](file://frontend/nginx.conf#L27-L39)

## Detailed Component Analysis

### Environment Variables in the Backend
The backend consumes the following environment variables:
- DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD: Used to construct the PostgreSQL connection pool
- JWT_SECRET: Used to sign and verify JWT tokens
- PORT: Used to bind the HTTP server

Defaults are applied in the backend code when environment variables are not present.

```mermaid
flowchart TD
Start(["Process start"]) --> ReadEnv["Read environment variables"]
ReadEnv --> DBVars{"DB_* variables set?"}
DBVars --> |Yes| BuildPool["Build PostgreSQL pool with provided values"]
DBVars --> |No| UseDefaults["Use defaults for DB_*"]
BuildPool --> JWTVars{"JWT_SECRET set?"}
UseDefaults --> JWTVars
JWTVars --> |Yes| UseSecret["Use provided JWT_SECRET"]
JWTVars --> |No| UseDefaultSecret["Use default JWT_SECRET"]
UseSecret --> Listen["Start HTTP server on PORT"]
UseDefaultSecret --> Listen
```

**Diagram sources**
- [server.js](file://backend/server.js#L63-L69)
- [server.js](file://backend/server.js#L16-L18)

**Section sources**
- [server.js](file://backend/server.js#L16-L18)
- [server.js](file://backend/server.js#L63-L69)

### Docker Compose Configuration
Docker Compose defines:
- A network named app-network for service communication
- A volume postgres_data for PostgreSQL persistence
- Environment injection for the backend service (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD)
- Port mappings for db (5432) and backend (3000)

```mermaid
graph TB
subgraph "docker-compose.yml"
NET["Network 'app-network'"]
VOL["Volume 'postgres_data'"]
DB["Service 'db'<br/>POSTGRES_* env"]
BE["Service 'backend'<br/>DB_* env"]
FE["Service 'frontend'"]
end
DB --- NET
BE --- NET
FE --- NET
DB --- VOL
```

**Diagram sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)

**Section sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)

### Kubernetes Configuration
Kubernetes manifests define:
- A namespace leboncoin
- A Postgres deployment and service with environment variables
- A Backend deployment and service with environment variables
- A Frontend deployment and service
- An Ingress routing traffic to the frontend service and API paths to the backend service
- A PersistentVolumeClaim for Postgres data

```mermaid
graph TB
subgraph "Kubernetes"
NS["Namespace 'leboncoin'"]
PVC["PVC 'postgres-pvc'"]
DB_DEP["Postgres Deployment"]
DB_SVC["Postgres Service"]
BE_DEP["Backend Deployment"]
BE_SVC["Backend Service"]
FE_DEP["Frontend Deployment"]
FE_SVC["Frontend Service"]
ING["Ingress 'leboncoin-ingress'"]
end
NS --- PVC
NS --- DB_DEP
NS --- DB_SVC
NS --- BE_DEP
NS --- BE_SVC
NS --- FE_DEP
NS --- FE_SVC
NS --- ING
DB_DEP --- PVC
```

**Diagram sources**
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

**Section sources**
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

### Differences Between Development (Docker Compose) and Kubernetes
- Network model
  - Docker Compose: Uses a single bridge network named app-network
  - Kubernetes: Uses a namespace with Services for inter-pod communication
- Database connectivity
  - Docker Compose: Backend connects to db using DB_HOST=db
  - Kubernetes: Backend connects to Postgres using DB_HOST=postgres-service
- Persistence
  - Docker Compose: Named volume postgres_data mounted under /var/lib/postgresql/data
  - Kubernetes: PVC bound to Postgres Deployment for persistent storage
- Exposure
  - Docker Compose: Ports mapped locally (e.g., 3000:3000)
  - Kubernetes: Frontend exposed via NodePort Service; Ingress routes traffic to Services

**Section sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

### Secrets Management and Recommendations
Current state:
- Secrets are injected as plain environment variables in both Docker Compose and Kubernetes manifests.
- The backend uses a default JWT_SECRET when none is provided.

Security recommendations:
- Use Kubernetes Secrets to store sensitive values (database passwords, JWT_SECRET) and mount them as environment variables or files.
- Use Docker secrets or external secret managers (e.g., HashiCorp Vault, AWS Secrets Manager) in production environments.
- Rotate secrets regularly and enforce least privilege for database users.
- Avoid committing secrets to version control; use environment-specific configuration overlays.

[No sources needed since this section provides general guidance]

## Dependency Analysis
The backend’s configuration depends on:
- Database availability and credentials (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD)
- JWT_SECRET for authentication
- PORT for serving HTTP requests

These dependencies are satisfied either by Docker Compose or Kubernetes environment injection.

```mermaid
graph LR
BE["Backend server.js"] --> |reads| ENV["Environment variables"]
ENV --> DB["PostgreSQL connection pool"]
ENV --> AUTH["JWT signing/verification"]
ENV --> HTTP["HTTP server binding"]
```

**Diagram sources**
- [server.js](file://backend/server.js#L16-L18)
- [server.js](file://backend/server.js#L63-L69)

**Section sources**
- [server.js](file://backend/server.js#L16-L18)
- [server.js](file://backend/server.js#L63-L69)

## Performance Considerations
- Connection pooling: The backend uses a PostgreSQL connection pool; ensure DB_* values are correct to avoid connection failures.
- Default values: Using defaults reduces configuration overhead but can mask misconfiguration in CI/CD pipelines.
- Resource limits: Consider setting resource requests/limits in Kubernetes for the backend and database deployments.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common environment-related issues and resolutions:
- Database connection errors
  - Verify DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD are correct in the environment provider (Docker Compose or Kubernetes).
  - Confirm the database service is reachable on the configured network/cluster.
  - Check that the database is initialized and accepting connections.

- JWT authentication failures
  - Ensure JWT_SECRET is consistent across environments and not overwritten by default values unintentionally.
  - Confirm the frontend and backend share the same JWT_SECRET.

- Port conflicts
  - In Docker Compose, ensure PORT is not conflicting with other services.
  - In Kubernetes, verify Service and Pod ports align with the backend’s expectations.

- Ingress/API routing
  - Confirm Ingress rules route /api to the backend Service and that the frontend proxies API calls correctly.

**Section sources**
- [server.js](file://backend/server.js#L16-L18)
- [server.js](file://backend/server.js#L63-L69)
- [docker-compose.yml](file://docker-compose.yml#L23-L34)
- [k8s/backend.yaml](file://k8s/backend.yaml#L18-L31)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [frontend/nginx.conf](file://frontend/nginx.conf#L27-L39)

## Conclusion
Mini Leboncoin’s environment configuration is centralized around a small set of environment variables consumed by the backend. Defaults are defined in the code and mirrored in Docker Compose and Kubernetes manifests for consistency. While this approach works for development, production deployments should leverage Kubernetes Secrets and external secret managers to protect sensitive data and improve operational security.