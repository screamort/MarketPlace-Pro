# Getting Started

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [docker-compose.yml](file://docker-compose.yml)
- [Makefile](file://Makefile)
- [backend/Dockerfile](file://backend/Dockerfile)
- [frontend/Dockerfile](file://frontend/Dockerfile)
- [k8s/namespace.yaml](file://k8s/namespace.yaml)
- [k8s/backend.yaml](file://k8s/backend.yaml)
- [k8s/frontend.yaml](file://k8s/frontend.yaml)
- [k8s/db.yaml](file://k8s/db.yaml)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml)
- [k8s/ingress.yaml](file://k8s/ingress.yaml)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Prerequisites](#prerequisites)
3. [Quick Local Setup with Docker Compose](#quick-local-setup-with-docker-compose)
4. [Production-like Testing with Kubernetes (Minikube)](#production-like-testing-with-kubernetes-minikube)
5. [Accessing the Application](#accessing-the-application)
6. [Troubleshooting Common Issues](#troubleshooting-common-issues)
7. [Next Steps](#next-steps)

## Introduction
This guide helps you set up the Mini Leboncoin project locally for development. It covers two paths:
- Quick local development using Docker Compose for immediate feedback.
- Production-like testing using Kubernetes (Minikube) to simulate a real cluster environment.

Mini Leboncoin is a 3-tier application:
- Frontend: Static assets served via Nginx.
- Backend: Node.js/Express API.
- Database: PostgreSQL.

It includes Dockerized services and Kubernetes manifests for orchestration.

**Section sources**
- [README.md](file://README.md#L1-L30)

## Prerequisites
Install the following tools:
- Docker Desktop
- Minikube
- kubectl

These are required for both Docker Compose and Kubernetes setups.

**Section sources**
- [README.md](file://README.md#L40-L45)

## Quick Local Setup with Docker Compose
This path spins up the full stack locally with minimal effort.

Steps:
1. Start the services in detached mode using Docker Compose.
2. Access the application at the configured local URL.

Key commands and locations:
- Start services: [Makefile](file://Makefile#L15-L17) or [docker-compose.yml](file://docker-compose.yml#L1-L53)
- Access the app: [README.md](file://README.md#L46-L53)

Notes:
- The frontend exposes port 80 and the backend exposes port 3000.
- The database runs on port 5432.
- A shared network is used to connect services.

**Section sources**
- [Makefile](file://Makefile#L15-L17)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [README.md](file://README.md#L46-L53)

## Production-like Testing with Kubernetes (Minikube)
This path deploys the application to a local Kubernetes cluster via Minikube for realistic testing.

High-level steps:
1. Start Minikube.
2. Enable the Ingress controller addon.
3. Build Docker images for backend and frontend.
4. Apply Kubernetes manifests to deploy the app.
5. Access the app via Minikube service or Ingress.

Step-by-step:
1. Start Minikube
   - Command reference: [README.md](file://README.md#L56-L64)

2. Enable the Ingress controller
   - Command reference: [README.md](file://README.md#L61-L64)

3. Build Docker images
   - Backend image: [backend/Dockerfile](file://backend/Dockerfile#L1-L28)
   - Frontend image: [frontend/Dockerfile](file://frontend/Dockerfile#L1-L17)
   - Build commands reference: [README.md](file://README.md#L66-L73)

4. Apply Kubernetes manifests
   - Apply all manifests: [Makefile](file://Makefile#L24-L25) or [README.md](file://README.md#L75-L83)
   - Manifests include: namespace, database, backend, frontend, ingress
   - Files: [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4), [k8s/db.yaml](file://k8s/db.yaml#L1-L48), [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11), [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46), [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35), [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

5. Access the app
   - Via Minikube service: [README.md](file://README.md#L80-L83)
   - Via Ingress: [README.md](file://README.md#L85-L94)

Optional: Simplify workflows with Makefile targets
- Build images: [Makefile](file://Makefile#L11-L14)
- Run with Docker Compose: [Makefile](file://Makefile#L15-L17)
- Stop and clean: [Makefile](file://Makefile#L18-L23)
- Deploy to Kubernetes: [Makefile](file://Makefile#L24-L25)

**Section sources**
- [README.md](file://README.md#L56-L94)
- [Makefile](file://Makefile#L11-L25)
- [backend/Dockerfile](file://backend/Dockerfile#L1-L28)
- [frontend/Dockerfile](file://frontend/Dockerfile#L1-L17)
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

## Accessing the Application
- Docker Compose: Open the local URL documented in the project’s installation section.
  - Reference: [README.md](file://README.md#L46-L53)
- Kubernetes:
  - Via service: Use the Minikube service command documented in the project’s installation section.
    - Reference: [README.md](file://README.md#L80-L83)
  - Via Ingress: Configure your hosts file to route the Ingress host to Minikube’s IP, then open the Ingress URL.
    - Hosts configuration reference: [README.md](file://README.md#L85-L94)
    - Ingress manifest host: [k8s/ingress.yaml](file://k8s/ingress.yaml#L10-L10)

**Section sources**
- [README.md](file://README.md#L46-L53)
- [README.md](file://README.md#L80-L94)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L10-L10)

## Troubleshooting Common Issues
- Image build failures
  - Verify Dockerfiles and build contexts.
    - Backend: [backend/Dockerfile](file://backend/Dockerfile#L1-L28)
    - Frontend: [frontend/Dockerfile](file://frontend/Dockerfile#L1-L17)
  - Re-run the build commands documented in the installation section.
    - References: [README.md](file://README.md#L66-L73), [Makefile](file://Makefile#L11-L14)

- Ingress not working
  - Confirm the Ingress controller is enabled in Minikube.
    - Reference: [README.md](file://README.md#L61-L64)
  - Ensure the Ingress host is mapped in your hosts file.
    - Reference: [README.md](file://README.md#L85-L94)
  - Validate the Ingress manifest and service names.
    - Ingress host and routes: [k8s/ingress.yaml](file://k8s/ingress.yaml#L10-L26)
    - Frontend service: [k8s/frontend.yaml](file://k8s/frontend.yaml#L23-L35)

- Port conflicts or connectivity issues
  - Check that ports 80 (frontend), 3000 (backend), and 5432 (database) are free.
  - For Docker Compose, review the exposed ports and networks.
    - Reference: [docker-compose.yml](file://docker-compose.yml#L1-L53)

- Kubernetes deployment problems
  - Confirm the namespace exists and manifests were applied.
    - Namespace: [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
    - Apply command: [README.md](file://README.md#L75-L83), [Makefile](file://Makefile#L24-L25)
  - Verify services and deployments are ready.
    - Backend service: [k8s/backend.yaml](file://k8s/backend.yaml#L34-L46)
    - Frontend service: [k8s/frontend.yaml](file://k8s/frontend.yaml#L23-L35)
    - Database service: [k8s/db.yaml](file://k8s/db.yaml#L36-L48)

**Section sources**
- [README.md](file://README.md#L61-L94)
- [Makefile](file://Makefile#L11-L25)
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
- [k8s/backend.yaml](file://k8s/backend.yaml#L34-L46)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L23-L35)
- [k8s/db.yaml](file://k8s/db.yaml#L36-L48)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L10-L26)

## Next Steps
- Explore the project structure and technologies.
  - Reference: [README.md](file://README.md#L96-L126)
- Review the Makefile targets to streamline your workflow.
  - Reference: [Makefile](file://Makefile#L1-L10)
- Customize environment variables and configurations as needed.
  - Backend environment variables: [k8s/backend.yaml](file://k8s/backend.yaml#L21-L31)
  - Database environment variables: [k8s/db.yaml](file://k8s/db.yaml#L21-L27)
  - Docker Compose environment variables: [docker-compose.yml](file://docker-compose.yml#L23-L31)

**Section sources**
- [README.md](file://README.md#L96-L126)
- [Makefile](file://Makefile#L1-L10)
- [k8s/backend.yaml](file://k8s/backend.yaml#L21-L31)
- [k8s/db.yaml](file://k8s/db.yaml#L21-L27)
- [docker-compose.yml](file://docker-compose.yml#L23-L31)