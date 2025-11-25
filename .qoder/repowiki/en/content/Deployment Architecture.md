# Deployment Architecture

<cite>
**Referenced Files in This Document**
- [docker-compose.yml](file://docker-compose.yml)
- [Makefile](file://Makefile)
- [backend/Dockerfile](file://backend/Dockerfile)
- [frontend/Dockerfile](file://frontend/Dockerfile)
- [backend/server.js](file://backend/server.js)
- [frontend/nginx.conf](file://frontend/nginx.conf)
- [k8s/namespace.yaml](file://k8s/namespace.yaml)
- [k8s/db.yaml](file://k8s/db.yaml)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml)
- [k8s/backend.yaml](file://k8s/backend.yaml)
- [k8s/frontend.yaml](file://k8s/frontend.yaml)
- [k8s/ingress.yaml](file://k8s/ingress.yaml)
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
This document describes the deployment architecture of Mini Leboncoin, focusing on two operational modes:
- Local development with Docker Compose
- Orchestration with Kubernetes (Minikube)

It explains how the compose file defines services for the frontend, backend, and PostgreSQL, including networking and persistence. It also details each Kubernetes manifest in the k8s/ directory, covering namespace isolation, database and application deployments/services, persistent volume claims, and ingress routing. Finally, it covers how the Makefile streamlines common tasks such as building images and applying Kubernetes configurations.

## Project Structure
The repository organizes deployment artifacts by environment:
- docker-compose.yml orchestrates frontend, backend, and PostgreSQL locally.
- k8s/ contains Kubernetes manifests for namespace, database, backend, frontend, PVC, and ingress.
- Makefile centralizes common tasks for building and deploying.
- Frontend and backend Dockerfiles define container images.
- Frontend nginx.conf proxies API and uploads to the backend.
- backend/server.js initializes the database and exposes REST endpoints.

```mermaid
graph TB
subgraph "Local Development (Docker Compose)"
DC_DB["PostgreSQL Container<br/>docker-compose.yml"]
DC_BE["Backend Container<br/>docker-compose.yml"]
DC_FE["Frontend Container<br/>docker-compose.yml"]
DC_NET["Bridge Network<br/>docker-compose.yml"]
DC_VOL["Named Volume for DB<br/>docker-compose.yml"]
end
subgraph "Kubernetes (Minikube)"
NS["Namespace: leboncoin<br/>k8s/namespace.yaml"]
K_DB_DEP["Postgres Deployment<br/>k8s/db.yaml"]
K_DB_SVC["Postgres Service (ClusterIP)<br/>k8s/db.yaml"]
K_DB_PVC["PersistentVolumeClaim<br/>k8s/db-pvc.yaml"]
K_BE_DEP["Backend Deployment<br/>k8s/backend.yaml"]
K_BE_SVC["Backend Service (ClusterIP)<br/>k8s/backend.yaml"]
K_FE_DEP["Frontend Deployment<br/>k8s/frontend.yaml"]
K_FE_SVC["Frontend Service (NodePort)<br/>k8s/frontend.yaml"]
K_ING["Ingress (Host: leboncoin.local)<br/>k8s/ingress.yaml"]
end
DC_FE --> DC_BE
DC_BE --> DC_DB
DC_NET --> DC_FE
DC_NET --> DC_BE
DC_NET --> DC_DB
DC_VOL --> DC_DB
K_FE_SVC --> K_BE_SVC
K_DB_DEP --> K_DB_SVC
K_DB_DEP --> K_DB_PVC
NS --> K_DB_DEP
NS --> K_BE_DEP
NS --> K_FE_DEP
NS --> K_DB_SVC
NS --> K_BE_SVC
NS --> K_FE_SVC
NS --> K_ING
K_ING --> K_FE_SVC
K_ING --> K_BE_SVC
```

**Diagram sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

**Section sources**
- [README.md](file://README.md#L38-L95)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

## Core Components
- Frontend (Nginx): Serves static assets and proxies API and uploads to the backend service.
- Backend (Node.js/Express): Provides REST endpoints, manages database connections, and handles uploads.
- PostgreSQL: Stores user, ad, and message data with persistent storage.
- Kubernetes: Isolates components in a namespace, exposes services, and routes traffic via ingress.
- Docker Compose: Runs all services locally with a shared bridge network and named volume for the database.

Key runtime behaviors:
- Frontend nginx.conf proxies /api and /uploads to the backend service.
- Backend reads database connection parameters from environment variables and initializes tables on startup.
- Kubernetes deployments use label selectors to bind services to pods.

**Section sources**
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)
- [backend/server.js](file://backend/server.js#L60-L70)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)

## Architecture Overview
Two deployment pathways share the same application stack but differ in orchestration and exposure:

- Docker Compose local mode:
  - Services: frontend, backend, and db.
  - Networking: a single bridge network connects all services.
  - Persistence: a named volume persists PostgreSQL data.
  - Exposure: ports mapped to localhost for quick local testing.

- Kubernetes mode:
  - Namespaces isolate resources.
  - Deployments run pods for Postgres, backend, and frontend.
  - Services expose internal ports (ClusterIP for backend/db, NodePort for frontend).
  - Ingress routes external traffic to frontend and backend based on path prefixes.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Ingress as "Ingress (leboncoin.local)"
participant FE_SVC as "Frontend Service (NodePort)"
participant FE_Dep as "Frontend Pods"
participant BE_SVC as "Backend Service (ClusterIP)"
participant BE_DB as "Backend Pod"
participant PG_SVC as "Postgres Service (ClusterIP)"
participant PG_DB as "Postgres Pod"
Browser->>Ingress : "GET /"
Ingress->>FE_SVC : "Route to frontend-service"
FE_SVC->>FE_Dep : "Forward request"
FE_Dep->>BE_SVC : "Proxy /api -> backend : 3000"
BE_SVC->>BE_DB : "Forward request"
BE_DB->>PG_SVC : "Connect DB (DB_HOST)"
PG_SVC->>PG_DB : "Execute queries"
PG_DB-->>BE_DB : "Results"
BE_DB-->>FE_Dep : "Response"
FE_Dep-->>Ingress : "Response"
Ingress-->>Browser : "HTML + API responses"
```

**Diagram sources**
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [frontend/nginx.conf](file://frontend/nginx.conf#L27-L41)
- [backend/server.js](file://backend/server.js#L60-L70)

## Detailed Component Analysis

### Docker Compose Deployment
- Services:
  - db: runs PostgreSQL 13, sets database name, user, and password, publishes port 5432, and mounts a named volume under the container’s data directory.
  - backend: builds from backend/Dockerfile, publishes port 3000, sets DB_* environment variables pointing to the db service, depends_on db, and joins the app-network.
  - frontend: builds from frontend/Dockerfile, publishes port 80, depends_on backend, and joins the app-network.
- Networking:
  - A custom bridge network named app-network isolates services.
- Persistence:
  - A named volume postgres_data persists PostgreSQL data.

Operational flow:
- docker-compose up -d starts all services and waits for db readiness before starting backend and frontend.

**Section sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [backend/Dockerfile](file://backend/Dockerfile#L1-L28)
- [frontend/Dockerfile](file://frontend/Dockerfile#L1-L17)

### Kubernetes Namespace and Isolation
- namespace.yaml creates a dedicated namespace leboncoin to group all resources.
- All subsequent manifests specify metadata.namespace: leboncoin.

Benefits:
- Resource isolation and easier cleanup.
- Clear ownership boundaries for RBAC and monitoring.

**Section sources**
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)

### PostgreSQL Deployment and Service
- Deployment:
  - Single replica Postgres pod using image postgres:13.
  - Environment variables set database name, user, and password.
  - Mounts a persistent volume via a volumeMount referencing a PVC by name.
- Service:
  - ClusterIP service exposing port 5432 and targeting the container port.
  - Selects pods labeled app: postgres.

Persistence:
- db-pvc.yaml provisions a PersistentVolumeClaim with ReadWriteOnce access mode and 1Gi storage request.

**Section sources**
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)

### Backend Deployment and Service
- Deployment:
  - Two replicas for availability.
  - Container image leboncoin-backend:latest.
  - Environment variables for DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD.
  - Uses IfNotPresent pull policy.
- Service:
  - ClusterIP service exposing port 3000 and targeting 3000.
  - Selects pods labeled app: backend.

Networking:
- The backend uses DB_HOST set to the Postgres service DNS name, enabling service discovery.

**Section sources**
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [backend/server.js](file://backend/server.js#L60-L70)

### Frontend Deployment and Service
- Deployment:
  - Two replicas for availability.
  - Container image leboncoin-frontend:latest.
  - Uses IfNotPresent pull policy.
- Service:
  - NodePort service exposing port 80 and targeting 80.
  - Selects pods labeled app: frontend.

Frontend proxying:
- The frontend Nginx configuration proxies /api and /uploads to the backend service.

**Section sources**
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [frontend/nginx.conf](file://frontend/nginx.conf#L27-L41)

### Ingress Routing
- Ingress:
  - Host leboncoin.local with rewrite-target annotation.
  - Path prefix / routes to frontend-service port 80.
  - Path prefix /api routes to backend-service port 3000.

Prerequisites:
- An ingress controller must be enabled in the cluster (e.g., minikube addons enable ingress).
- DNS or /etc/hosts mapping for leboncoin.local to the cluster IP.

**Section sources**
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [README.md](file://README.md#L61-L94)

### Makefile Operations
- build: Builds backend and frontend images with latest tags.
- run: Starts all services defined in docker-compose.yml in detached mode.
- stop: Stops the running compose stack.
- clean: Stops and removes volumes defined in docker-compose.yml.
- deploy-k8s: Applies all Kubernetes manifests in the k8s/ directory.

These targets simplify local development and CI/CD pipelines.

**Section sources**
- [Makefile](file://Makefile#L1-L25)

## Dependency Analysis
- Service discovery:
  - Backend resolves DB_HOST to the Postgres service DNS name.
  - Frontend proxies /api and /uploads to the backend service.
- Networking:
  - Docker Compose uses a shared bridge network for service-to-service communication.
  - Kubernetes uses ClusterIP services for internal routing.
- Persistence:
  - PostgreSQL relies on a PVC to survive pod restarts.
- Exposure:
  - Docker Compose maps ports to localhost.
  - Kubernetes uses NodePort for frontend and Ingress for unified external access.

```mermaid
graph LR
FE["Frontend Service (NodePort)"] --> BE["Backend Service (ClusterIP)"]
BE --> DB_SVC["Postgres Service (ClusterIP)"]
DB_SVC --> PVC["Postgres PVC"]
ING["Ingress (leboncoin.local)"] --> FE
ING --> BE
```

**Diagram sources**
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

**Section sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

## Performance Considerations
- Horizontal scaling:
  - Backend and frontend are configured with multiple replicas to improve availability and throughput.
- Database durability:
  - PersistentVolumeClaim ensures data persistence across pod restarts.
- Network efficiency:
  - Using ClusterIP services minimizes overhead compared to LoadBalancer where unnecessary.
- Ingress:
  - Path-based routing consolidates traffic and reduces latency by avoiding extra hops.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Backend cannot connect to database:
  - Verify DB_HOST, DB_PORT, DB_NAME, DB_USER, and DB_PASSWORD are correctly set in the backend deployment.
  - Confirm the Postgres service is reachable from the backend pod.
- Frontend cannot reach API:
  - Ensure the frontend Nginx proxy_pass targets the backend service and port.
  - Check that the backend service is exposed and selected by the backend deployment.
- Ingress not routing traffic:
  - Confirm the ingress controller is enabled and the host leboncoin.local resolves to the cluster IP.
  - Validate path prefixes (/ and /api) match the ingress rules.
- Database data lost after restart:
  - Ensure the PVC is bound and mounted to the Postgres pod.
  - Verify the volume mount path matches the container’s data directory.

**Section sources**
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [frontend/nginx.conf](file://frontend/nginx.conf#L27-L41)

## Conclusion
Mini Leboncoin provides a clear, reproducible deployment story:
- Docker Compose offers a fast, local path with minimal setup.
- Kubernetes enables scalable, production-like deployments with namespaces, services, PVCs, and ingress.

The Makefile and Kubernetes manifests streamline operations, while the frontend and backend configurations ensure reliable inter-service communication and persistent data.

[No sources needed since this section summarizes without analyzing specific files]