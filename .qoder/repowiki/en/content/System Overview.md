# System Overview

<cite>
**Referenced Files in This Document**   
- [README.md](file://README.md)
- [docker-compose.yml](file://docker-compose.yml)
- [backend/Dockerfile](file://backend/Dockerfile)
- [frontend/Dockerfile](file://frontend/Dockerfile)
- [frontend/nginx.conf](file://frontend/nginx.conf)
- [k8s/namespace.yaml](file://k8s/namespace.yaml)
- [k8s/frontend.yaml](file://k8s/frontend.yaml)
- [k8s/backend.yaml](file://k8s/backend.yaml)
- [k8s/db.yaml](file://k8s/db.yaml)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml)
- [k8s/ingress.yaml](file://k8s/ingress.yaml)
- [backend/server.js](file://backend/server.js)
- [frontend/index.html](file://frontend/index.html)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Architecture Overview](#architecture-overview)
3. [Component Interaction](#component-interaction)
4. [Deployment Options](#deployment-options)
5. [Reverse Proxy Configuration](#reverse-proxy-configuration)
6. [Data Flow](#data-flow)

## Introduction

Mini Leboncoin is a peer-to-peer marketplace platform inspired by the popular French classifieds website Leboncoin. The system enables users to register accounts, publish listings for items they wish to sell, search for items of interest, and communicate with other users in real time. Built with a modern three-tier architecture, the application separates concerns into distinct frontend, backend, and database layers, allowing for independent development, testing, and scaling of each component.

The platform supports core marketplace functionality including user authentication, advertisement creation and management, search capabilities, and a real-time messaging system between buyers and sellers. The application is designed with container-first principles, leveraging Docker for containerization and Kubernetes for orchestration, making it suitable for both local development and production-like environments. This containerized approach ensures consistency across different deployment environments and simplifies the development workflow.

**Section sources**
- [README.md](file://README.md#L1-L141)

## Architecture Overview

The Mini Leboncoin system follows a classic three-tier architecture consisting of a frontend user interface, a backend API server, and a PostgreSQL database. Each tier is containerized and can be deployed independently, promoting modularity and scalability. The frontend is built with React and served through an Nginx web server, providing a responsive user interface for browsing and managing listings. The backend is implemented with Node.js and Express, exposing a RESTful API that handles business logic, authentication, and data processing. The database layer uses PostgreSQL to persistently store user accounts, advertisements, and messages.

This architectural separation allows each component to be developed, tested, and scaled independently. The frontend focuses solely on presentation and user interaction, the backend handles application logic and API endpoints, and the database manages data storage and retrieval. Communication between these tiers follows a client-server model, with the frontend making HTTP requests to the backend API, which in turn queries the database as needed. This clean separation of concerns enhances maintainability and allows developers to work on different parts of the system without interfering with each other.

```mermaid
graph TB
subgraph "Frontend"
UI[React Application]
Nginx[Nginx Server]
end
subgraph "Backend"
API[Node.js/Express API]
end
subgraph "Database"
DB[(PostgreSQL)]
end
UI --> Nginx --> API --> DB
API --> Nginx
```

**Diagram sources**
- [README.md](file://README.md#L7-L13)
- [docker-compose.yml](file://docker-compose.yml#L3-L47)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)

**Section sources**
- [README.md](file://README.md#L7-L13)
- [docker-compose.yml](file://docker-compose.yml#L3-L47)

## Component Interaction

The components of Mini Leboncoin interact through well-defined interfaces and protocols. The frontend communicates with the backend via RESTful API calls over HTTP, with the backend exposing endpoints for user authentication, advertisement management, and messaging. When a user performs an action in the frontend interface, such as searching for advertisements or sending a message, the frontend application makes an HTTP request to the appropriate backend endpoint. The backend processes the request, potentially interacting with the database to retrieve or store data, and returns a JSON response to the frontend.

A key aspect of the component interaction is the use of JSON Web Tokens (JWT) for authentication. When a user logs in, the backend generates a JWT that is stored in the frontend and included in subsequent requests to protected endpoints. This stateless authentication mechanism allows the backend to verify the user's identity without maintaining session state. Additionally, the system implements real-time communication through WebSockets, enabling instant message notifications between users. When a new message is sent, the backend broadcasts the update to connected clients via WebSocket, providing a responsive messaging experience.

```mermaid
sequenceDiagram
participant User as "User"
participant Frontend as "Frontend (Nginx)"
participant Backend as "Backend (Node.js)"
participant Database as "PostgreSQL"
User->>Frontend : Interact with UI
Frontend->>Backend : HTTP Request (API call)
Backend->>Database : Query/Update Data
Database-->>Backend : Return Data
Backend-->>Frontend : JSON Response
Frontend-->>User : Update UI
Note over Backend,Database : Real-time messaging via WebSocket
Backend->>User : WebSocket Push Notification
```

**Diagram sources**
- [backend/server.js](file://backend/server.js#L1-L658)
- [frontend/index.html](file://frontend/index.html#L1-L2416)
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)

**Section sources**
- [backend/server.js](file://backend/server.js#L1-L658)
- [frontend/index.html](file://frontend/index.html#L1-L2416)

## Deployment Options

Mini Leboncoin offers two primary deployment options to accommodate different development and operational needs: Docker Compose for local development and Kubernetes for production-like environments. The Docker Compose configuration provides a simple way to run the entire application stack locally with a single command, making it ideal for development and testing. The docker-compose.yml file defines three services—frontend, backend, and database—that are automatically networked together, with appropriate port mappings to make the application accessible on localhost.

For more advanced deployment scenarios that simulate production environments, the system includes Kubernetes manifests in the k8s directory. These YAML files define Deployments, Services, PersistentVolumeClaims, and Ingress resources needed to run the application on a Kubernetes cluster such as Minikube. The Kubernetes configuration enables features like service discovery, load balancing, persistent storage, and external access through an Ingress controller. This dual deployment approach allows developers to work efficiently in a local environment while ensuring the application can be seamlessly transitioned to a scalable, production-ready infrastructure.

```mermaid
graph TB
subgraph "Local Development"
DockerCompose[Docker Compose]
FrontendContainer[Frontend Container]
BackendContainer[Backend Container]
DBContainer[Database Container]
end
subgraph "Production-like Environment"
Kubernetes[Kubernetes Cluster]
Minikube[Minikube]
Kubectl[kubectl]
end
DockerCompose --> FrontendContainer
DockerCompose --> BackendContainer
DockerCompose --> DBContainer
Kubernetes --> Minikube
Kubernetes --> Kubectl
```

**Diagram sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [k8s/namespace.yaml](file://k8s/namespace.yaml#L1-L4)
- [k8s/frontend.yaml](file://k8s/frontend.yaml#L1-L35)
- [k8s/backend.yaml](file://k8s/backend.yaml#L1-L46)
- [k8s/db.yaml](file://k8s/db.yaml#L1-L48)
- [k8s/db-pvc.yaml](file://k8s/db-pvc.yaml#L1-L11)
- [k8s/ingress.yaml](file://k8s/ingress.yaml#L1-L26)

**Section sources**
- [docker-compose.yml](file://docker-compose.yml#L1-L53)
- [README.md](file://README.md#L46-L94)

## Reverse Proxy Configuration

Nginx serves as a reverse proxy and ingress point for the Mini Leboncoin application, playing a crucial role in routing requests and enhancing security. In the frontend container, Nginx is configured to serve the React application's static files while also proxying API requests to the backend service. This configuration, defined in the nginx.conf file, sets up location-based routing where requests to the root path (/) are served as static content, while requests to the /api path are forwarded to the backend service running on port 3000.

The reverse proxy configuration provides several benefits, including simplified client-side routing, improved security through request filtering, and the ability to handle cross-origin resource sharing (CORS). By routing API requests through Nginx, the frontend application can make requests to the same origin, avoiding CORS issues that would occur with direct cross-origin requests to the backend. The configuration also includes settings for maximum upload size (100MB) to support image uploads for advertisements, and proper header forwarding to ensure the backend receives accurate client information. This reverse proxy pattern allows the frontend and backend to be developed and deployed independently while presenting a unified interface to the end user.

```mermaid
graph LR
Client[Client Browser] --> Nginx[Nginx Reverse Proxy]
Nginx --> |/api/*| Backend[Backend Service]
Nginx --> |/*| Frontend[Frontend Static Files]
Backend --> Database[(Database)]
style Nginx fill:#4CAF50,stroke:#388E3C
style Backend fill:#2196F3,stroke:#1976D2
style Frontend fill:#FF9800,stroke:#F57C00
style Database fill:#9C27B0,stroke:#7B1FA2
```

**Diagram sources**
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)
- [frontend/Dockerfile](file://frontend/Dockerfile#L1-L17)
- [docker-compose.yml](file://docker-compose.yml#L36-L46)

**Section sources**
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)

## Data Flow

The data flow in Mini Leboncoin follows a structured pattern from user interaction through to data persistence and back to presentation. When a user interacts with the frontend interface, such as searching for advertisements or creating a new listing, the frontend application sends an HTTP request to the backend API. The backend processes this request, validating input and applying business logic, before interacting with the PostgreSQL database to retrieve or store data. For read operations, the backend queries the database and returns the results as JSON to the frontend, which then updates the user interface accordingly.

For write operations, such as creating a new advertisement or sending a message, the data flows from the frontend through the backend to the database for persistence. The backend handles data validation, authentication checks, and any necessary transformations before storing the data. A notable feature of the data flow is the real-time messaging system, which uses WebSockets to push updates to connected clients when new messages are created, updated, or deleted. This bidirectional communication channel allows for instant notifications without requiring the frontend to poll the backend for updates, creating a more responsive user experience. The entire data flow is designed to be efficient, secure, and scalable, with proper error handling and data validation at each stage.

```mermaid
flowchart TD
User[User Interaction] --> Frontend["Frontend (React/Nginx)"]
Frontend --> |HTTP Request| Backend["Backend (Node.js/Express)"]
Backend --> |Authentication| JWT["JWT Validation"]
Backend --> |Database Query| DB["PostgreSQL"]
DB --> |Data Response| Backend
Backend --> |JSON Response| Frontend
Frontend --> |UI Update| User
subgraph RealTime[Real-time Communication]
Backend --> |WebSocket| Frontend
Frontend --> |WebSocket| Backend
end
subgraph DataPersistence[Data Persistence]
Backend --> |CRUD Operations| DB
end
```

**Diagram sources**
- [backend/server.js](file://backend/server.js#L1-L658)
- [frontend/index.html](file://frontend/index.html#L1-L2416)
- [frontend/nginx.conf](file://frontend/nginx.conf#L1-L43)

**Section sources**
- [backend/server.js](file://backend/server.js#L1-L658)
- [frontend/index.html](file://frontend/index.html#L1-L2416)