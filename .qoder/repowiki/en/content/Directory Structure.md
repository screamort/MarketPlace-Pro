# Directory Structure

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [docker-compose.yml](file://docker-compose.yml)
- [Makefile](file://Makefile)
- [backend/package.json](file://backend/package.json)
- [backend/Dockerfile](file://backend/Dockerfile)
- [backend/server.js](file://backend/server.js)
- [frontend/package.json](file://frontend/package.json)
- [frontend/Dockerfile](file://frontend/Dockerfile)
- [frontend/nginx.conf](file://frontend/nginx.conf)
- [frontend/default.conf](file://frontend/default.conf)
- [k8s/namespace.yaml](file://k8s/namespace.yaml)
- [k8s/db.yaml](file://k8s/db.yaml)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml)
- [k8s/backend.yaml](file://k8s/backend.yaml)
- [k8s/frontend.yaml](file://k8s/frontend.yaml)
- [k8s/ingress.yaml](file://k8s/ingress.yaml)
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
This section explains the project’s directory layout and how each top-level folder contributes to the system. The repository organizes the application into three primary areas:
- backend/: the Node.js/Express API service
- frontend/: the React-based static web interface served by Nginx
- k8s/: Kubernetes manifests for deploying and exposing all services

Root-level files support local development and deployment:
- docker-compose.yml orchestrates a local stack with PostgreSQL, backend, and frontend
- Makefile provides convenient commands for building, running, stopping, cleaning, and deploying to Kubernetes
- README.md documents the architecture, installation steps, and project structure

## Project Structure
The repository follows a modular, layered structure:
- backend/: contains the API server, Dockerfile, and package.json
- frontend/: contains static assets, Nginx configuration, and Dockerfile
- k8s/: contains Kubernetes manifests for namespace, database, backend, frontend, ingress, and PVC
- Root-level: docker-compose.yml, Makefile, and README.md

```mermaid
graph TB
A["Repository Root"] --> B["backend/"]
A --> C["frontend/"]
A --> D["k8s/"]
A --> E["docker-compose.yml"]
A --> F["Makefile"]
A --> G["README.md"]
subgraph "backend/"
B1["Dockerfile"]
B2["package.json"]
B3["server.js"]
end
subgraph "frontend/"
C1["Dockerfile"]
C2["default.conf"]
C3["nginx.conf"]
C4["index.html"]
C5["package.json"]
end
subgraph "k8s/"
D1["namespace.yaml"]
D2["db.yaml"]
D3["db-pvc.yaml"]
D4["backend.yaml"]
D5["frontend.yaml"]
D6["ingress.yaml"]
end
```

**Diagram sources**
- [README.md](file://README.md#L96-L116)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [Makefile](file://Makefile#L1-L25)
- [backend/Dockerfile](file://backend/Dockerfile#L1-L28)
- [backend/package.json](file://backend/package.json#L1-L23)
- [backend/server.js](file://backend/server.js)
- [frontend/Dockerfile](file://frontend/Dockerfile#L1-L17)
- [frontend/default.conf](file://frontend/default.conf#L1-L84)
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)
- [frontend/index.html](file://frontend/index.html)
- [frontend/package.json](file://frontend/package.json#L1-L30)
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

**Section sources**
- [README.md](file://README.md#L96-L116)

## Core Components
- backend/
  - Purpose: Provides the REST API using Node.js and Express. It handles business logic, interacts with the database, and exposes endpoints for the frontend.
  - Key files:
    - Dockerfile: Builds a production-ready image with a non-root user and minimal runtime dependencies.
    - package.json: Declares dependencies (Express, CORS, PostgreSQL client, bcrypt, JWT, multer, body-parser, WebSocket support).
    - server.js: Application entry point and API routes.
  - Role in system: Acts as the backend service consumed by the frontend and exposed via Kubernetes Service and Ingress.

- frontend/
  - Purpose: Serves the React SPA and proxies API calls to the backend. Nginx serves static assets and forwards API requests to the backend service.
  - Key files:
    - Dockerfile: Copies static files and Nginx configuration, exposes port 80, and starts Nginx.
    - default.conf: Nginx configuration for serving the SPA, proxying /api and /uploads to the backend, and enabling WebSocket upgrades.
    - nginx.conf: Alternative Nginx configuration with CORS and upload size limits.
    - index.html: Entry page for the React application.
    - package.json: Declares React, React DOM, React Router, and Axios for frontend development and build.
  - Role in system: Provides the user interface and acts as the reverse proxy to the backend API.

- k8s/
  - Purpose: Defines Kubernetes resources for the entire application stack.
  - Key manifests:
    - namespace.yaml: Creates a dedicated namespace for the application.
    - db.yaml: Deploys PostgreSQL with a persistent volume mount and a ClusterIP service.
    - db-pvc.yaml: Requests 1 GiB storage for the database using a PersistentVolumeClaim.
    - backend.yaml: Deploys the backend as a Deployment with two replicas and a ClusterIP service.
    - frontend.yaml: Deploys the frontend as a Deployment with two replicas and a NodePort service.
    - ingress.yaml: Routes traffic to the frontend for root path and to the backend for /api prefix, with a host-based rule.
  - Role in system: Orchestrates the deployment, scaling, and exposure of all services on Kubernetes.

- Root-level files
  - docker-compose.yml: Local orchestration with three services (PostgreSQL, backend, frontend) on a shared network, with volumes for persistence.
  - Makefile: Convenience targets for building images, running with Docker Compose, stopping, cleaning, and applying Kubernetes manifests.
  - README.md: Project overview, architecture, prerequisites, installation steps, and directory structure.

**Section sources**
- [backend/Dockerfile](file://backend/Dockerfile#L1-L28)
- [backend/package.json](file://backend/package.json#L1-L23)
- [backend/server.js](file://backend/server.js)
- [frontend/Dockerfile](file://frontend/Dockerfile#L1-L17)
- [frontend/default.conf](file://frontend/default.conf#L1-L84)
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)
- [frontend/index.html](file://frontend/index.html)
- [frontend/package.json](file://frontend/package.json#L1-L30)
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [Makefile](file://Makefile#L1-L25)
- [README.md](file://README.md#L96-L116)

## Architecture Overview
The system is a 3-tier application:
- Frontend tier: React SPA served by Nginx
- Backend tier: Node.js/Express REST API
- Data tier: PostgreSQL database

Local development uses Docker Compose; production-like deployment uses Kubernetes with an Ingress for routing.

```mermaid
graph TB
subgraph "Local (Docker Compose)"
DC_DB["PostgreSQL (db)"]
DC_BE["Backend (backend)"]
DC_FE["Nginx (frontend)"]
DC_DB --- DC_BE
DC_FE --> DC_BE
end
subgraph "Kubernetes (Minikube)"
K_NS["Namespace: leboncoin"]
K_DB["Postgres Deployment + Service"]
K_BE["Backend Deployment + Service"]
K_FE["Frontend Deployment + Service"]
K_ING["Ingress: leboncoin.local -> frontend:80, /api -> backend:3000"]
K_PVC["PersistentVolumeClaim for DB"]
K_NS --> K_DB
K_NS --> K_BE
K_NS --> K_FE
K_NS --> K_ING
K_DB --> K_PVC
K_FE --> K_BE
K_ING --> K_FE
K_ING --> K_BE
end
```

**Diagram sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

## Detailed Component Analysis

### backend/ Directory
- Purpose: Contains the Express.js API server, its Docker configuration, and Node.js dependencies.
- Implementation highlights:
  - Dockerfile builds a secure, production-ready image with a non-root user and minimal runtime dependencies.
  - package.json defines production and dev dependencies for the API.
  - server.js is the application entry point and route handler.
- Functional role:
  - Exposes REST endpoints for the frontend.
  - Connects to PostgreSQL using environment variables.
  - Serves as the backend service in both Docker Compose and Kubernetes.

```mermaid
flowchart TD
Start(["Container Start"]) --> WorkDir["Set Working Directory"]
WorkDir --> CopyPkg["Copy package.json and lockfile"]
CopyPkg --> InstallDeps["Install production dependencies"]
InstallDeps --> CopySrc["Copy application source"]
CopySrc --> ExposePort["Expose port 3000"]
ExposePort --> CreateUser["Create non-root user"]
CreateUser --> SwitchUser["Switch to non-root user"]
SwitchUser --> CMD["Start with npm start"]
```

**Diagram sources**
- [backend/Dockerfile](file://backend/Dockerfile#L1-L28)

**Section sources**
- [backend/Dockerfile](file://backend/Dockerfile#L1-L28)
- [backend/package.json](file://backend/package.json#L1-L23)
- [backend/server.js](file://backend/server.js)

### frontend/ Directory
- Purpose: Houses the React SPA and Nginx configuration to serve static assets and proxy API requests.
- Implementation highlights:
  - Dockerfile copies index.html and Nginx configuration, exposes port 80, and starts Nginx.
  - default.conf configures SPA routing, API proxy (/api), uploads proxy (/uploads), and WebSocket upgrades.
  - nginx.conf sets CORS and upload size limits for uploads.
  - package.json defines React dependencies and scripts for development and build.
- Functional role:
  - Serves the React application statically.
  - Proxies API calls to the backend service.
  - Enables WebSocket connections for real-time features.

```mermaid
flowchart TD
FE_Start(["Nginx Start"]) --> CopyHTML["Copy index.html to /usr/share/nginx/html/"]
CopyHTML --> CopyConf["Copy default.conf to /etc/nginx/conf.d/default.conf"]
CopyConf --> Expose80["Expose port 80"]
Expose80 --> RunNginx["Start Nginx in foreground"]
RunNginx --> Routes["SPA routing and proxy rules configured"]
```

**Diagram sources**
- [frontend/Dockerfile](file://frontend/Dockerfile#L1-L17)
- [frontend/default.conf](file://frontend/default.conf#L1-L84)
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)

**Section sources**
- [frontend/Dockerfile](file://frontend/Dockerfile#L1-L17)
- [frontend/default.conf](file://frontend/default.conf#L1-L84)
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)
- [frontend/package.json](file://frontend/package.json#L1-L30)

### k8s/ Directory
- Purpose: Kubernetes manifests for deploying and exposing the application stack.
- Manifests overview:
  - namespace.yaml: Creates the application namespace.
  - db.yaml: Deploys PostgreSQL with a persistent volume mount and a ClusterIP service.
  - db-pvc.yaml: Requests 1 GiB storage for the database.
  - backend.yaml: Deploys the backend with two replicas and a ClusterIP service.
  - frontend.yaml: Deploys the frontend with two replicas and a NodePort service.
  - ingress.yaml: Routes traffic to the frontend for root path and to the backend for /api prefix.
- Functional role:
  - Provides scalable, persistent, and externally accessible services.
  - Uses Ingress for unified entry point and path-based routing.

```mermaid
graph TB
NS["namespace.yaml"] --> DB["db.yaml"]
NS --> BE["backend.yaml"]
NS --> FE["frontend.yaml"]
NS --> ING["ingress.yaml"]
DB --> PVC["db-pvc.yaml"]
FE --> BE
ING --> FE
ING --> BE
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

### Root-Level Files
- docker-compose.yml
  - Defines three services: db (PostgreSQL), backend (Node.js/Express), and frontend (Nginx).
  - Sets environment variables for database connectivity.
  - Mounts a named volume for PostgreSQL data persistence.
  - Establishes a shared network for inter-service communication.
- Makefile
  - Provides shortcuts for building images, running with Docker Compose, stopping, cleaning, and applying Kubernetes manifests.
- README.md
  - Documents architecture, prerequisites, local and Kubernetes deployment steps, and the project structure.

```mermaid
flowchart TD
A["Makefile"] --> B["build: docker build backend & frontend"]
A --> C["run: docker-compose up -d"]
A --> D["stop: docker-compose stop"]
A --> E["clean: docker-compose down -v"]
A --> F["deploy-k8s: kubectl apply -f k8s/"]
```

**Diagram sources**
- [Makefile](file://Makefile#L1-L25)

**Section sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [Makefile](file://Makefile#L1-L25)
- [README.md](file://README.md#L96-L116)

## Dependency Analysis
- Internal dependencies:
  - frontend depends on backend for API endpoints.
  - backend depends on PostgreSQL for persistence.
  - Ingress routes traffic to frontend and backend services.
- External dependencies:
  - Docker Compose orchestrates local services.
  - Kubernetes manages deployments, services, and ingress.
- Coupling and cohesion:
  - Each directory encapsulates a single concern (backend, frontend, k8s).
  - Root-level files coordinate orchestration and deployment.

```mermaid
graph LR
FE["frontend/"] --> BE["backend/"]
BE --> DB["PostgreSQL"]
FE --> ING["Ingress"]
ING --> FE
ING --> BE
```

**Diagram sources**
- [frontend/default.conf](file://frontend/default.conf#L1-L84)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

**Section sources**
- [frontend/default.conf](file://frontend/default.conf#L1-L84)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

## Performance Considerations
- Replication: Both backend and frontend are deployed with two replicas to improve availability and throughput.
- Reverse proxy: Nginx efficiently serves static assets and proxies API requests, reducing load on the backend.
- Persistence: PostgreSQL uses a PVC to ensure data durability across pod restarts.
- Networking: Services use ClusterIP internally, while the frontend uses NodePort for external access in Kubernetes environments.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Local compose issues:
  - Verify Docker Compose is installed and running.
  - Confirm port conflicts for PostgreSQL (5432), backend (3000), and frontend (80).
  - Ensure the named volume persists data under postgres_data.
- Kubernetes issues:
  - Confirm Minikube is started and the ingress addon is enabled.
  - Apply namespace, PVC, and deployments in order; verify services and pods are ready.
  - Check Ingress rules and host resolution (e.g., adding the host to /etc/hosts).
- Frontend proxy issues:
  - Validate Nginx proxy_pass directives for /api and /uploads.
  - Ensure WebSocket upgrade headers are set for real-time features.

**Section sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)
- [frontend/default.conf](file://frontend/default.conf#L1-L84)

## Conclusion
The repository’s directory layout cleanly separates concerns across backend, frontend, and Kubernetes manifests, while root-level files streamline local development and deployment. The backend provides a robust API, the frontend delivers a responsive SPA with efficient proxying, and Kubernetes offers scalable, persistent, and externally accessible services. Together, they form a cohesive, modular system suitable for local development and production-like deployment.

[No sources needed since this section summarizes without analyzing specific files]