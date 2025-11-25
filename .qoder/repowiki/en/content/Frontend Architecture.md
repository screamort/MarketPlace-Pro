# Frontend Architecture

<cite>
**Referenced Files in This Document**
- [index.html](file://frontend/index.html)
- [nginx.conf](file://frontend/nginx.conf)
- [default.conf](file://frontend/default.conf)
- [Dockerfile](file://frontend/Dockerfile)
- [package.json](file://frontend/package.json)
- [server.js](file://backend/server.js)
- [docker-compose.yml](file://docker-compose.yml)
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
This document describes the frontend architecture of Mini Leboncoin as a single-page application (SPA) built with HTML, CSS, and vanilla JavaScript served by Nginx. It explains how index.html acts as the SPA entry point and container, how Nginx serves static assets and proxies API requests to the backend, and how the Dockerfile builds the frontend image. It also covers client-side routing, state management assumptions, responsive design, environment handling, and real-time updates via WebSocket.

## Project Structure
The frontend is packaged as a static SPA served by Nginx. The SPA is implemented in a single HTML file with embedded JavaScript and CSS. Nginx handles static file serving, client-side routing fallback, and reverse proxying to the backend API and WebSocket endpoints.

```mermaid
graph TB
subgraph "Frontend Container"
NGINX["Nginx"]
HTML["index.html<br/>Embedded JS/CSS"]
end
subgraph "Backend Container"
BACKEND["Node.js/Express Server"]
WS["WebSocket Server"]
DB["PostgreSQL"]
end
Browser["Browser"] --> NGINX
NGINX --> HTML
Browser --> NGINX
NGINX --> BACKEND
NGINX --> WS
BACKEND --> DB
```

**Diagram sources**
- [nginx.conf](file://frontend/nginx.conf#L1-L43)
- [default.conf](file://frontend/default.conf#L1-L84)
- [Dockerfile](file://frontend/Dockerfile#L1-L17)
- [server.js](file://backend/server.js#L1-L658)

**Section sources**
- [README.md](file://README.md#L96-L116)
- [docker-compose.yml](file://docker-compose.yml#L36-L47)

## Core Components
- SPA entry point: index.html
  - Provides the DOM skeleton, styles, and the entire client-side application logic.
  - Implements client-side view switching, navigation, forms, and real-time messaging.
- Nginx configuration:
  - Serves index.html and static assets.
  - Uses try_files to support client-side routing.
  - Proxies /api to the backend REST endpoints.
  - Proxies /uploads to the backend image storage.
  - Proxies /ws to the backend WebSocket server for real-time messaging.
- Dockerfile:
  - Builds the frontend image using Nginx Alpine base.
  - Copies index.html and default Nginx config into the image.
  - Exposes port 80 and starts Nginx.

**Section sources**
- [index.html](file://frontend/index.html#L1-L120)
- [nginx.conf](file://frontend/nginx.conf#L1-L43)
- [default.conf](file://frontend/default.conf#L1-L84)
- [Dockerfile](file://frontend/Dockerfile#L1-L17)

## Architecture Overview
The frontend SPA runs inside an Nginx container. All API calls are made to /api endpoints, which Nginx proxies to the backend service. Image uploads are proxied to /uploads. Real-time messaging uses WebSocket at /ws, also proxied to the backend. The backend exposes REST endpoints and manages WebSocket connections for live updates.

```mermaid
sequenceDiagram
participant U as "User"
participant B as "Browser"
participant N as "Nginx"
participant BE as "Backend API"
participant W as "WebSocket Server"
participant PG as "PostgreSQL"
U->>B : Navigate to "/"
B->>N : GET /
N-->>B : index.html
U->>B : Interact (login/publish/search)
B->>N : POST /api/login or /api/ads or /api/messages
N->>BE : Proxy request
BE->>PG : Query/Update data
PG-->>BE : Results
BE-->>N : JSON response
N-->>B : JSON response
U->>B : Open messages
B->>W : Connect ws : //host/ws
W-->>B : auth_success
BE->>W : Broadcast message_created/message_updated
W-->>B : Push updates
```

**Diagram sources**
- [nginx.conf](file://frontend/nginx.conf#L22-L42)
- [default.conf](file://frontend/default.conf#L17-L51)
- [server.js](file://backend/server.js#L186-L224)
- [index.html](file://frontend/index.html#L710-L771)

## Detailed Component Analysis

### SPA Entry Point: index.html
- Role:
  - Single HTML file containing the entire UI shell and application logic.
  - Defines views (home, login, register, publish, ad detail, account, messages).
  - Implements client-side navigation and view rendering.
  - Manages authentication state and stores tokens in localStorage.
  - Handles search, filters, publishing, messaging, and real-time updates via WebSocket.
- Client-side routing:
  - Uses a simple view-switching mechanism by toggling element visibility.
  - Nginx fallback ensures deep links resolve to index.html for SPA behavior.
- State management:
  - Local state maintained in memory and localStorage (token, current user, read conversations).
  - Global variables cache ads and carousel state.
- Responsive design:
  - CSS grid and flexbox layouts adapt to screen sizes.
  - Media-friendly components (carousels, cards, forms).
- Real-time updates:
  - Establishes WebSocket connection on login and disconnects on logout.
  - Subscribes to message-related events and refreshes UI accordingly.

```mermaid
flowchart TD
Start(["App Init"]) --> LoadProfile["Fetch profile if token exists"]
LoadProfile --> RenderHeader["Render header and auth state"]
RenderHeader --> ShowHome["Show home view"]
ShowHome --> LoadAds["Load ads from /api/ads"]
LoadAds --> AdsLoaded{"Ads loaded?"}
AdsLoaded --> |Yes| RenderAds["Render ads grid"]
AdsLoaded --> |No| ShowEmpty["Show empty state"]
RenderAds --> Interact{"User action?"}
Interact --> |Login/Register| AuthFlow["Authenticate and update state"]
Interact --> |Publish/Edit Ad| PublishFlow["Upload images and post/update ad"]
Interact --> |Search/Filter| SearchFlow["Call /api/ads with query params"]
Interact --> |Messages| MessagesFlow["Open messages view and connect WS"]
AuthFlow --> RenderHeader
PublishFlow --> ShowHome
SearchFlow --> RenderAds
MessagesFlow --> WS["Connect /ws and listen for events"]
WS --> UpdateUI["Update unread badge and messages"]
```

**Diagram sources**
- [index.html](file://frontend/index.html#L2406-L2416)
- [index.html](file://frontend/index.html#L661-L709)
- [index.html](file://frontend/index.html#L818-L914)
- [index.html](file://frontend/index.html#L1194-L1329)
- [index.html](file://frontend/index.html#L710-L771)

**Section sources**
- [index.html](file://frontend/index.html#L1-L120)
- [index.html](file://frontend/index.html#L661-L709)
- [index.html](file://frontend/index.html#L710-L771)
- [index.html](file://frontend/index.html#L818-L914)
- [index.html](file://frontend/index.html#L1194-L1329)
- [index.html](file://frontend/index.html#L2406-L2416)

### Nginx Configuration
- Static serving:
  - Serves index.html and assets from /usr/share/nginx/html.
  - try_files $uri $uri/ /index.html enables client-side routing.
- API proxy:
  - /api forwards to backend:3000 with headers propagation.
- Upload proxy:
  - /uploads forwards to backend:3000 for image delivery.
- WebSocket proxy:
  - /ws forwards to backend:3000 with upgrade headers for WebSocket.

```mermaid
flowchart TD
A["Incoming Request"] --> B{"Path"}
B --> |/| C["Serve index.html"]
B --> |/api*| D["Proxy to backend:3000"]
B --> |/uploads*| E["Proxy to backend:3000"]
B --> |/ws| F["Proxy to backend:3000 (Upgrade)"]
C --> G["SPA routes handled by index.html"]
D --> H["REST API"]
E --> I["Static images"]
F --> J["WebSocket server"]
```

**Diagram sources**
- [nginx.conf](file://frontend/nginx.conf#L19-L42)
- [default.conf](file://frontend/default.conf#L11-L51)

**Section sources**
- [nginx.conf](file://frontend/nginx.conf#L1-L43)
- [default.conf](file://frontend/default.conf#L1-L84)

### Dockerfile
- Base image: nginx:alpine.
- Copies index.html and default.conf into the image.
- Exposes port 80.
- Starts Nginx in foreground mode.

**Section sources**
- [Dockerfile](file://frontend/Dockerfile#L1-L17)

### Backend Integration
- REST endpoints:
  - /api/login, /api/register, /api/profile, /api/ads, /api/user/ads, /api/messages, /api/upload, /api/upload-multiple.
- WebSocket:
  - /ws accepts connections and authenticates via JWT token.
  - Broadcasts message_created, message_updated, message_deleted events.
- Image storage:
  - /uploads serves uploaded images from backend filesystem.

**Section sources**
- [server.js](file://backend/server.js#L226-L264)
- [server.js](file://backend/server.js#L295-L349)
- [server.js](file://backend/server.js#L352-L430)
- [server.js](file://backend/server.js#L519-L643)
- [server.js](file://backend/server.js#L186-L224)

### Environment and Configuration
- The frontend does not define environment variables in index.html; it relies on Nginx to proxy to backend endpoints.
- The backend reads environment variables for database and JWT configuration.
- Docker Compose defines service dependencies and network connectivity.

**Section sources**
- [server.js](file://backend/server.js#L63-L69)
- [server.js](file://backend/server.js#L17-L18)
- [docker-compose.yml](file://docker-compose.yml#L18-L47)

## Dependency Analysis
- Frontend-to-Backend:
  - API calls to /api/* are proxied by Nginx to backend:3000.
  - Image uploads to /api/upload and /api/upload-multiple are proxied to backend:3000.
  - WebSocket at /ws is proxied to backend:3000.
- Frontend-to-Browser:
  - index.html uses localStorage for token persistence and view state.
  - Uses fetch for REST calls and WebSocket for real-time updates.
- Backend-to-Database:
  - PostgreSQL connection configured via environment variables.
  - WebSocket client registry maps connections to user IDs.

```mermaid
graph LR
IDX["index.html"] --> API["/api/*"]
IDX --> WS["/ws"]
API --> BE["Backend Express"]
WS --> BE
BE --> DB["PostgreSQL"]
```

**Diagram sources**
- [nginx.conf](file://frontend/nginx.conf#L27-L42)
- [default.conf](file://frontend/default.conf#L17-L51)
- [server.js](file://backend/server.js#L63-L69)
- [server.js](file://backend/server.js#L186-L224)

**Section sources**
- [nginx.conf](file://frontend/nginx.conf#L27-L42)
- [default.conf](file://frontend/default.conf#L17-L51)
- [server.js](file://backend/server.js#L63-L69)

## Performance Considerations
- Static asset caching:
  - Nginx serves index.html and assets efficiently; consider adding cache headers for long-lived resources.
- Client-side routing:
  - try_files ensures SPA works without server-side route handling.
- API and WebSocket:
  - Minimal overhead; ensure backend endpoints remain lightweight.
- Image handling:
  - Uploads are proxied; backend enforces file size and type limits.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- 404 on deep links:
  - Ensure Nginx try_files is configured to return index.html for unknown routes.
- API errors:
  - Verify /api proxy target backend:3000 is reachable and backend is healthy.
- WebSocket connection failures:
  - Confirm /ws proxy is enabled and backend WebSocket server is running.
- Image upload issues:
  - Check /uploads proxy and backend upload directory permissions.
- Authentication problems:
  - Confirm JWT token is present in localStorage and Authorization header is sent on protected routes.

**Section sources**
- [nginx.conf](file://frontend/nginx.conf#L22-L42)
- [default.conf](file://frontend/default.conf#L17-L51)
- [server.js](file://backend/server.js#L226-L264)

## Conclusion
Mini Leboncoin’s frontend is a self-contained SPA served by Nginx, with clean separation between client and server concerns. Nginx handles static delivery, client-side routing, API proxying, and WebSocket upgrades. The backend provides REST endpoints and WebSocket broadcasting for real-time messaging. Together, they deliver a responsive, stateful single-page experience with robust proxying and minimal operational overhead.