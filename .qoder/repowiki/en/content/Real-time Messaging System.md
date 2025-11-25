# Real-time Messaging System

<cite>
**Referenced Files in This Document**
- [server.js](file://backend/server.js)
- [index.html](file://frontend/index.html)
- [default.conf](file://frontend/default.conf)
- [backend.yaml](file://k8s/backend.yaml)
- [package.json](file://backend/package.json)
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
This section documents the real-time messaging feature in Mini Leboncoin. It explains how WebSocket (via the ws library) enables instant notifications when messages are created, edited, or deleted. It covers the connection handshake using JWT tokens for authentication, client tracking via a clients Map, and the broadcast mechanism broadcastMessageUpdate(). It also describes how the frontend index.html listens for WebSocket events and updates the UI for message_created, message_updated, and message_deleted types. Finally, it documents message payload structures, error handling during connection loss, scalability considerations, debugging tips, and performance optimization strategies.

## Project Structure
The real-time messaging system spans the backend WebSocket server and the frontend client:
- Backend: WebSocket server and REST API coexist on the same HTTP server instance.
- Frontend: Client connects to /ws, authenticates with a JWT token, and listens for real-time events.
- Reverse proxy: Nginx forwards /ws to the backend and sets WebSocket upgrade headers.

```mermaid
graph TB
subgraph "Frontend"
FE["Browser"]
WSClient["WebSocket Client<br/>index.html"]
end
subgraph "Reverse Proxy"
Nginx["Nginx<br/>default.conf"]
end
subgraph "Backend"
HTTP["HTTP Server<br/>server.js"]
WSServer["WebSocket Server<br/>server.js"]
REST["REST API<br/>server.js"]
DB["PostgreSQL"]
end
FE --> WSClient
WSClient --> Nginx
Nginx --> HTTP
HTTP --> WSServer
HTTP --> REST
REST --> DB
```

**Diagram sources**
- [server.js](file://backend/server.js#L1-L40)
- [default.conf](file://frontend/default.conf#L40-L51)

**Section sources**
- [server.js](file://backend/server.js#L1-L40)
- [default.conf](file://frontend/default.conf#L1-L84)

## Core Components
- Backend WebSocket server:
  - Creates an HTTP server and a WebSocket server bound to the same port.
  - Maintains a clients Map keyed by WebSocket instance with user IDs as values.
  - Implements a broadcastMessageUpdate() function to push events to all connected clients.
  - Exposes REST endpoints for message CRUD operations that trigger broadcasts.
- Frontend WebSocket client:
  - Establishes a WebSocket connection to /ws with protocol derived from the current page protocol.
  - Authenticates by sending a JWT token with a specific message type.
  - Listens for message_created, message_updated, and message_deleted events and refreshes UI accordingly.
  - Handles reconnection on close with exponential backoff-like delay.
- Reverse proxy:
  - Nginx forwards /ws to the backend and sets the required WebSocket upgrade headers.

**Section sources**
- [server.js](file://backend/server.js#L186-L224)
- [server.js](file://backend/server.js#L519-L643)
- [index.html](file://frontend/index.html#L710-L771)
- [default.conf](file://frontend/default.conf#L40-L51)

## Architecture Overview
The real-time messaging architecture integrates REST and WebSocket:
- REST endpoints create/update/delete messages and call broadcastMessageUpdate().
- broadcastMessageUpdate() serializes an event and sends it to all connected clients.
- Clients receive events and update the UI for the messages view and unread counters.

```mermaid
sequenceDiagram
participant Client as "Frontend Client<br/>index.html"
participant Proxy as "Nginx<br/>default.conf"
participant Backend as "WebSocket Server<br/>server.js"
participant DB as "PostgreSQL"
Client->>Proxy : "Connect to /ws"
Proxy->>Backend : "Upgrade to WebSocket"
Backend-->>Client : "Connection established"
Client->>Backend : "Send {type : 'auth', token}"
Backend-->>Client : "{type : 'auth_success', userId}"
note over Client,Backend : "Client subscribed to real-time updates"
Client->>Proxy : "POST /api/messages"
Proxy->>Backend : "Forward request"
Backend->>DB : "Insert message"
DB-->>Backend : "Message persisted"
Backend-->>Client : "Broadcast {type : 'message_created', data}"
Client->>Proxy : "PUT /api/messages/ : id"
Proxy->>Backend : "Forward request"
Backend->>DB : "Update message"
DB-->>Backend : "Message updated"
Backend-->>Client : "Broadcast {type : 'message_updated', data}"
Client->>Proxy : "DELETE /api/messages/ : id"
Proxy->>Backend : "Forward request"
Backend->>DB : "Delete message"
DB-->>Backend : "Message removed"
Backend-->>Client : "Broadcast {type : 'message_deleted', data}"
```

**Diagram sources**
- [server.js](file://backend/server.js#L186-L224)
- [server.js](file://backend/server.js#L519-L643)
- [index.html](file://frontend/index.html#L710-L771)
- [default.conf](file://frontend/default.conf#L40-L51)

## Detailed Component Analysis

### Backend WebSocket Server
- Connection lifecycle:
  - On connection, the server logs and registers the WebSocket instance.
  - On message, it parses incoming JSON and handles authentication when type equals 'auth'.
  - On close, it removes the client from the clients Map.
- Authentication handshake:
  - Validates JWT token against the configured secret.
  - Stores the user ID in the clients Map keyed by the WebSocket instance upon success.
  - Sends an auth_success event back to the client.
- Broadcasting:
  - broadcastMessageUpdate() serializes the event and iterates over the clients Map.
  - Sends the message only to clients whose WebSocket is in OPEN state.

```mermaid
flowchart TD
Start(["WS Connection"]) --> OnMessage["On 'message'"]
OnMessage --> Parse["Parse JSON"]
Parse --> TypeCheck{"Type == 'auth'?"}
TypeCheck --> |Yes| Verify["Verify JWT token"]
Verify --> Valid{"Valid?"}
Valid --> |Yes| Store["Store user ID in clients Map"]
Store --> SendAuth["Send {type: 'auth_success'}"]
Valid --> |No| Reject["Ignore or log"]
TypeCheck --> |No| Ignore["Ignore non-auth messages"]
OnClose["On 'close'"] --> Remove["Remove WS from clients Map"]
```

**Diagram sources**
- [server.js](file://backend/server.js#L186-L224)

**Section sources**
- [server.js](file://backend/server.js#L186-L224)

### Broadcast Mechanism
- broadcastMessageUpdate(type, data):
  - Serializes the event payload.
  - Iterates over clients Map entries (WebSocket, userId).
  - Sends the serialized message only to clients with readyState OPEN.

```mermaid
flowchart TD
Entry(["broadcastMessageUpdate"]) --> Serialize["Serialize {type, data}"]
Serialize --> Iterate["Iterate clients Map"]
Iterate --> Ready{"WebSocket readyState == OPEN?"}
Ready --> |Yes| Send["ws.send(serialized)"]
Ready --> |No| Skip["Skip client"]
Send --> Done(["Done"])
Skip --> Done
```

**Diagram sources**
- [server.js](file://backend/server.js#L216-L223)

**Section sources**
- [server.js](file://backend/server.js#L216-L223)

### REST Endpoints That Trigger Broadcasts
- Create message:
  - POST /api/messages persists the message and triggers broadcastMessageUpdate('message_created', ...).
- Update message:
  - PUT /api/messages/:id persists the update and triggers broadcastMessageUpdate('message_updated', ...).
- Delete message:
  - DELETE /api/messages/:id persists the deletion and triggers broadcastMessageUpdate('message_deleted', ...).

```mermaid
sequenceDiagram
participant Client as "Client"
participant REST as "REST Endpoint"
participant DB as "PostgreSQL"
participant WS as "WebSocket Server"
Client->>REST : "POST /api/messages"
REST->>DB : "INSERT"
DB-->>REST : "Persisted"
REST->>WS : "broadcastMessageUpdate('message_created', data)"
WS-->>Client : "Event delivered"
Client->>REST : "PUT /api/messages/ : id"
REST->>DB : "UPDATE"
DB-->>REST : "Updated"
REST->>WS : "broadcastMessageUpdate('message_updated', data)"
WS-->>Client : "Event delivered"
Client->>REST : "DELETE /api/messages/ : id"
REST->>DB : "DELETE"
DB-->>REST : "Removed"
REST->>WS : "broadcastMessageUpdate('message_deleted', data)"
WS-->>Client : "Event delivered"
```

**Diagram sources**
- [server.js](file://backend/server.js#L519-L643)

**Section sources**
- [server.js](file://backend/server.js#L519-L643)

### Frontend WebSocket Client
- Connection establishment:
  - Determines ws or wss protocol based on current page protocol.
  - Connects to /ws and authenticates by sending {type: 'auth', token}.
- Event handling:
  - On auth_success: logs success.
  - On message_created/message_updated/message_deleted:
    - If currently viewing a specific conversation, reloads that conversation.
    - Otherwise, if in the messages list view, reloads the list.
    - Updates the unread badge count.
- Error handling and reconnection:
  - Logs errors and closes the connection.
  - Reconnects automatically after a delay if the user is still logged in.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant WS as "WebSocket Client<br/>index.html"
participant BE as "Backend"
Browser->>WS : "User logged in"
WS->>BE : "Connect /ws"
WS->>BE : "{type : 'auth', token}"
BE-->>WS : "{type : 'auth_success'}"
BE-->>WS : "{type : 'message_created'|updated|deleted, data}"
alt "In conversation view"
WS->>WS : "Reload conversation"
else "In messages list view"
WS->>WS : "Reload messages list"
end
WS->>WS : "Update unread badge"
BE-->>WS : "Connection lost"
WS->>WS : "onclose -> reconnect after delay"
```

**Diagram sources**
- [index.html](file://frontend/index.html#L710-L771)

**Section sources**
- [index.html](file://frontend/index.html#L710-L771)

### Message Payload Structures
- Event types and payloads:
  - message_created: { type: "message_created", data: { messageId, adId, senderId, receiverId } }
  - message_updated: { type: "message_updated", data: { messageId, adId, senderId, receiverId } }
  - message_deleted: { type: "message_deleted", data: { messageId, adId, senderId, receiverId } }
- Notes:
  - The data object carries identifiers sufficient to refresh the relevant conversation or list view.
  - The frontend uses adId to decide whether to reload a specific conversation or the general messages list.

**Section sources**
- [server.js](file://backend/server.js#L519-L643)
- [index.html](file://frontend/index.html#L726-L744)

### Reverse Proxy and WebSocket Upgrade
- Nginx configuration:
  - Location /ws proxies to backend:3000 and sets Upgrade and Connection headers for WebSocket upgrade.
  - Sets proxy_read_timeout to keep long-lived connections alive.
- Implications:
  - Ensures WebSocket traffic reaches the backend server.
  - Supports secure WebSocket over HTTPS (wss) when the site is served over HTTPS.

**Section sources**
- [default.conf](file://frontend/default.conf#L40-L51)

### Scalability Considerations
- Current state:
  - The backend maintains a single in-memory clients Map and broadcasts to all connected clients.
  - The backend runs with multiple replicas (deployment spec shows replicas: 2).
- Potential issues:
  - With multiple backend replicas, a client may connect to a different replica after reconnection, losing its entry in the clients Map.
  - Broadcasting to all clients via an in-memory Map does not scale horizontally.
- Recommended improvements:
  - Use a shared pub/sub system (e.g., Redis) to fan out events across replicas.
  - Persist client subscriptions and route events to the correct replica using session affinity or external state.
  - Consider horizontal scaling with a reverse proxy that supports sticky sessions or centralized state.

**Section sources**
- [backend.yaml](file://k8s/backend.yaml#L1-L46)
- [server.js](file://backend/server.js#L186-L224)

## Dependency Analysis
- Backend dependencies:
  - ws library powers the WebSocket server.
  - Express and http power the HTTP server hosting both REST and WebSocket.
- Frontend dependencies:
  - Native WebSocket API used by the browser.
- Reverse proxy:
  - Nginx forwards /ws and sets WebSocket upgrade headers.

```mermaid
graph LR
FE["frontend/index.html"] --> WS["WebSocket API"]
WS --> NGINX["frontend/default.conf"]
NGINX --> HTTP["backend/server.js"]
HTTP --> WSDEP["ws"]
HTTP --> EXP["express"]
HTTP --> PG["pg"]
HTTP --> JWT["jsonwebtoken"]
HTTP --> BCRYPT["bcryptjs"]
HTTP --> MULT["multer"]
HTTP --> BP["body-parser"]
```

**Diagram sources**
- [package.json](file://backend/package.json#L1-L23)
- [server.js](file://backend/server.js#L1-L20)
- [default.conf](file://frontend/default.conf#L1-L84)

**Section sources**
- [package.json](file://backend/package.json#L1-L23)
- [server.js](file://backend/server.js#L1-L20)
- [default.conf](file://frontend/default.conf#L1-L84)

## Performance Considerations
- Connection lifecycle:
  - The frontend reconnects after a short delay on close, preventing UI stalls.
- Broadcast efficiency:
  - broadcastMessageUpdate() checks readyState before sending, avoiding unnecessary work.
- UI updates:
  - The frontend reloads only the relevant conversation or list view, minimizing DOM churn.
- Recommendations:
  - Debounce frequent UI updates if many events arrive rapidly.
  - Consider batching updates for the messages list to reduce reflows.
  - Monitor WebSocket memory usage; consider pruning disconnected clients promptly.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Authentication failures:
  - If the backend rejects the token, the client receives an error and logs it. Ensure the token is present and valid.
- Connection drops:
  - The frontend logs onclose and attempts to reconnect after a delay. Verify network connectivity and proxy configuration.
- Proxy misconfiguration:
  - If /ws fails, confirm Nginx location /ws sets Upgrade and Connection headers and proxies to backend:3000.
- Horizontal scaling:
  - With multiple backend replicas, ensure a shared pub/sub or stateful routing so clients receive events consistently.

**Section sources**
- [index.html](file://frontend/index.html#L749-L764)
- [default.conf](file://frontend/default.conf#L40-L51)

## Conclusion
Mini Leboncoin’s real-time messaging feature combines a native WebSocket server with JWT-based authentication and a simple broadcast mechanism. The frontend listens for message_created, message_updated, and message_deleted events to keep the UI fresh. While the current implementation is straightforward and functional, horizontal scaling requires a shared pub/sub or centralized state to ensure reliable delivery across multiple backend replicas.