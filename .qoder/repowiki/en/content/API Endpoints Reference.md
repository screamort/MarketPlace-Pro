# API Endpoints Reference

<cite>
**Referenced Files in This Document**
- [server.js](file://backend/server.js)
- [package.json](file://backend/package.json)
- [index.html](file://frontend/index.html)
- [nginx.conf](file://frontend/nginx.conf)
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
This document provides a comprehensive API reference for the Mini Leboncoin backend. It covers all public REST endpoints, authentication requirements, request/response schemas, file upload endpoints, and the WebSocket endpoint for real-time messaging. It also includes error codes, rate limiting considerations, and client implementation tips.

## Project Structure
The backend is a Node.js/Express application that exposes REST endpoints and a WebSocket endpoint. It connects to a PostgreSQL database and serves static assets for uploaded images. The frontend is a static SPA that consumes the REST API and interacts with the WebSocket for real-time updates.

```mermaid
graph TB
subgraph "Frontend"
FE["SPA (index.html)"]
end
subgraph "Reverse Proxy"
NGINX["Nginx (nginx.conf)"]
end
subgraph "Backend"
APP["Express App (server.js)"]
WS["WebSocket Server (/ws)"]
DB["PostgreSQL"]
end
FE --> NGINX
NGINX --> APP
APP --> DB
FE --> WS
```

**Diagram sources**
- [server.js](file://backend/server.js#L1-L120)
- [nginx.conf](file://frontend/nginx.conf#L1-L43)

**Section sources**
- [README.md](file://README.md#L1-L141)
- [server.js](file://backend/server.js#L1-L120)
- [nginx.conf](file://frontend/nginx.conf#L1-L43)

## Core Components
- REST API server built with Express
- PostgreSQL database with migrations for users, ads, and messages
- File upload handling with Multer (single and multiple images)
- JWT-based authentication middleware
- WebSocket server for real-time message notifications

**Section sources**
- [server.js](file://backend/server.js#L1-L120)
- [package.json](file://backend/package.json#L1-L23)

## Architecture Overview
The frontend communicates with the backend via HTTP and with the backend via WebSocket. Nginx proxies API requests to the backend and serves uploaded images. The backend authenticates requests using JWT and enforces ownership for ad/message operations.

```mermaid
sequenceDiagram
participant Client as "Frontend SPA"
participant Proxy as "Nginx"
participant API as "Express API"
participant DB as "PostgreSQL"
participant WS as "WebSocket Server"
Client->>Proxy : "HTTP request"
Proxy->>API : "Forward /api/*"
API->>DB : "Query/Insert/Update/Delete"
DB-->>API : "Rows/Errors"
API-->>Proxy : "JSON response"
Proxy-->>Client : "HTTP response"
Client->>WS : "Connect /ws"
Client->>WS : "Send {type : 'auth', token}"
WS-->>Client : "{type : 'auth_success'}"
DB-->>API : "New/Updated/Deleted message"
API->>WS : "Broadcast {type : 'message_*', data}"
WS-->>Client : "Event message"
```

**Diagram sources**
- [server.js](file://backend/server.js#L168-L224)
- [server.js](file://backend/server.js#L227-L643)
- [nginx.conf](file://frontend/nginx.conf#L27-L42)

## Detailed Component Analysis

### Authentication Endpoints
- POST /api/register
  - Purpose: Register a new user
  - Authentication: Not required
  - Request body:
    - username: string (required)
    - email: string (required)
    - password: string (required)
  - Response body:
    - user: object with id, username, email
    - token: string (JWT)
  - Errors:
    - 400: Username or email already exists (unique constraint)
    - 500: Internal server error
  - Example usage:
    - curl -X POST https://your-host/api/register -H "Content-Type: application/json" -d '{"username":"john","email":"john@example.com","password":"secure"}'

- POST /api/login
  - Purpose: Authenticate user and return JWT
  - Authentication: Not required
  - Request body:
    - username: string (required)
    - password: string (required)
  - Response body:
    - user: object with id, username, email
    - token: string (JWT)
  - Errors:
    - 400: Invalid credentials (user not found or wrong password)
    - 500: Internal server error
  - Example usage:
    - curl -X POST https://your-host/api/login -H "Content-Type: application/json" -d '{"username":"john","password":"secure"}'

- GET /api/profile
  - Purpose: Retrieve authenticated user’s profile
  - Authentication: Required (Bearer token)
  - Request headers:
    - Authorization: Bearer <token>
  - Response body:
    - user: object with id, username, email
  - Errors:
    - 401: Access token required
    - 403: Invalid token
    - 404: User not found
    - 500: Internal server error
  - Example usage:
    - curl -H "Authorization: Bearer <token>" https://your-host/api/profile

**Section sources**
- [server.js](file://backend/server.js#L266-L350)

### Ad Management Endpoints
- POST /api/ads
  - Purpose: Create a new ad
  - Authentication: Required (Bearer token)
  - Request body:
    - title: string (required)
    - description: string (optional)
    - price: number (optional)
    - category: string (optional)
    - subcategory: string (optional)
    - location: string (optional)
    - department: string (optional)
    - postal_code: string (optional)
    - city: string (optional)
    - image_url: string (optional)
    - images: string[] (optional)
  - Response body:
    - ad: object representing the created ad
  - Errors:
    - 400: Title is required
    - 500: Internal server error
  - Example usage:
    - curl -X POST https://your-host/api/ads -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d '{"title":"Item","description":"Desc","price":100,"category":"electronics"}'

- GET /api/ads
  - Purpose: List ads with optional filters
  - Authentication: Not required
  - Query parameters:
    - category: string (optional)
    - location: string (optional)
    - search: string (optional)
  - Response body:
    - ads: array of ad objects (includes seller_name)
  - Errors:
    - 500: Internal server error
  - Example usage:
    - curl "https://your-host/api/ads?category=electronics&location=Paris&search=laptop"

- GET /api/ads/:id
  - Purpose: Get a specific ad by ID
  - Authentication: Not required
  - Path parameters:
    - id: integer (required)
  - Response body:
    - ad: object with seller_name included
  - Errors:
    - 404: Ad not found
    - 500: Internal server error
  - Example usage:
    - curl https://your-host/api/ads/123

- PUT /api/ads/:id
  - Purpose: Update an existing ad (owner-only)
  - Authentication: Required (Bearer token)
  - Path parameters:
    - id: integer (required)
  - Request body:
    - title: string (required)
    - description: string (optional)
    - price: number (optional)
    - category: string (optional)
    - subcategory: string (optional)
    - location: string (optional)
    - department: string (optional)
    - postal_code: string (optional)
    - city: string (optional)
    - image_url: string (optional)
    - images: string[] (optional)
  - Response body:
    - ad: updated ad object
  - Errors:
    - 400: Title is required
    - 403: You can only edit your own ads
    - 404: Ad not found
    - 500: Internal server error
  - Example usage:
    - curl -X PUT https://your-host/api/ads/123 -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d '{"title":"Updated Item","price":150}'

- DELETE /api/ads/:id
  - Purpose: Delete an ad (owner-only)
  - Authentication: Required (Bearer token)
  - Path parameters:
    - id: integer (required)
  - Response body:
    - message: string
  - Errors:
    - 403: You can only delete your own ads
    - 404: Ad not found
    - 500: Internal server error
  - Example usage:
    - curl -X DELETE https://your-host/api/ads/123 -H "Authorization: Bearer <token>"

- GET /api/user/ads
  - Purpose: List ads owned by the authenticated user
  - Authentication: Required (Bearer token)
  - Response body:
    - ads: array of ad objects
  - Errors:
    - 500: Internal server error
  - Example usage:
    - curl -H "Authorization: Bearer <token>" https://your-host/api/user/ads

**Section sources**
- [server.js](file://backend/server.js#L352-L517)

### Message Management Endpoints
- POST /api/messages
  - Purpose: Send a new message
  - Authentication: Required (Bearer token)
  - Request body:
    - receiver_id: integer (required)
    - ad_id: integer (required)
    - content: string (required)
  - Response body:
    - message: object representing the created message
  - Errors:
    - 400: Receiver ID, ad ID, and content are required
    - 500: Internal server error
  - Notes: On success, a WebSocket event "message_created" is broadcast to connected clients.

- GET /api/messages
  - Purpose: Retrieve messages for the authenticated user (either sender or receiver)
  - Authentication: Required (Bearer token)
  - Response body:
    - messages: array of message objects with sender_name, receiver_name, and ad_title
  - Errors:
    - 500: Internal server error

- PUT /api/messages/:id
  - Purpose: Edit a message (sender-only)
  - Authentication: Required (Bearer token)
  - Path parameters:
    - id: integer (required)
  - Request body:
    - content: string (required)
  - Response body:
    - message: updated message object
  - Errors:
    - 400: Content is required
    - 403: You can only edit your own messages
    - 404: Message not found
    - 500: Internal server error
  - Notes: On success, a WebSocket event "message_updated" is broadcast.

- DELETE /api/messages/:id
  - Purpose: Delete a message (sender-only)
  - Authentication: Required (Bearer token)
  - Path parameters:
    - id: integer (required)
  - Response body:
    - message: string
  - Errors:
    - 403: You can only delete your own messages
    - 404: Message not found
    - 500: Internal server error
  - Notes: On success, a WebSocket event "message_deleted" is broadcast.

**Section sources**
- [server.js](file://backend/server.js#L519-L643)

### File Upload Endpoints
- POST /api/upload
  - Purpose: Upload a single image
  - Authentication: Required (Bearer token)
  - Request body: multipart/form-data with field "image"
  - Response body:
    - imageUrl: string (URL path to the uploaded image)
  - Errors:
    - 400: No file uploaded
    - 500: Failed to upload image
  - Constraints:
    - Allowed types: jpeg, jpg, png, gif, webp
    - Max size: 100 MB per file
  - Example usage:
    - curl -X POST https://your-host/api/upload -H "Authorization: Bearer <token>" -F "image=@photo.jpg"

- POST /api/upload-multiple
  - Purpose: Upload multiple images (up to 5)
  - Authentication: Required (Bearer token)
  - Request body: multipart/form-data with field "images" (multiple files)
  - Response body:
    - imageUrls: string[] (URL paths to uploaded images)
  - Errors:
    - 400: No files uploaded
    - 500: Failed to upload images
  - Constraints:
    - Allowed types: jpeg, jpg, png, gif, webp
    - Max files: 5
    - Max size: 100 MB per file
  - Example usage:
    - curl -X POST https://your-host/api/upload-multiple -H "Authorization: Bearer <token>" -F "images=@photo1.jpg" -F "images=@photo2.png"

- Static image serving
  - Uploaded images are served under /uploads. Nginx proxies /uploads to the backend.
  - Example URL: https://your-host/uploads/1719234567890-123456789.jpg

**Section sources**
- [server.js](file://backend/server.js#L227-L264)
- [nginx.conf](file://frontend/nginx.conf#L36-L42)

### WebSocket Endpoint
- URL: /ws
  - Protocol: WebSocket (ws:// or wss://)
  - Authentication:
    - Client must send a message with type "auth" and a JWT token
    - Server verifies the token and responds with "auth_success"
  - Events:
    - Client receives:
      - message_created: Broadcast when a new message is sent
      - message_updated: Broadcast when a message is edited
      - message_deleted: Broadcast when a message is deleted
    - Event payload shape:
      - type: "message_created" | "message_updated" | "message_deleted"
      - data: object containing messageId, adId, senderId, receiverId
  - Client behavior:
    - Connect on login and authenticate with token
    - Reconnect automatically on close if user is still logged in
    - Refresh messages/conversations upon receiving relevant events

**Section sources**
- [server.js](file://backend/server.js#L186-L224)
- [index.html](file://frontend/index.html#L710-L764)
- [index.html](file://frontend/index.html#L726-L748)

## Dependency Analysis
- Backend dependencies (selected):
  - express: Web framework
  - cors: Enable cross-origin requests
  - pg: PostgreSQL client
  - bcryptjs: Password hashing
  - jsonwebtoken: JWT signing/verification
  - multer: File upload handling
  - ws: WebSocket server
- Frontend dependency (selected):
  - Nginx configured to proxy /api and /uploads to the backend

```mermaid
graph LR
Express["Express (server.js)"] --> JWT["jsonwebtoken"]
Express --> BCrypt["bcryptjs"]
Express --> PG["pg (PostgreSQL)"]
Express --> Multer["multer"]
Express --> WS["ws (WebSocket)"]
Nginx["Nginx (nginx.conf)"] --> Express
```

**Diagram sources**
- [package.json](file://backend/package.json#L1-L23)
- [server.js](file://backend/server.js#L1-L120)
- [nginx.conf](file://frontend/nginx.conf#L1-L43)

**Section sources**
- [package.json](file://backend/package.json#L1-L23)
- [server.js](file://backend/server.js#L1-L120)
- [nginx.conf](file://frontend/nginx.conf#L1-L43)

## Performance Considerations
- Rate limiting:
  - Not implemented in the backend. Consider adding rate limiting for authentication endpoints and uploads to prevent abuse.
- Database:
  - Queries use parameterized statements and basic filtering. For production, consider indexing frequently queried columns (e.g., ads.category, ads.location, ads.created_at).
- File uploads:
  - Max file size is 100 MB per file. Ensure adequate disk space and consider compression or CDN for images.
- WebSocket:
  - Broadcasting to all connected clients increases traffic. Consider scoping broadcasts to relevant rooms or channels.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Authentication errors:
  - 401 Access token required: Missing Authorization header or malformed Bearer token
  - 403 Invalid token: Token verification failed
- Ownership errors:
  - 403 You can only edit/delete your own ads/messages: Operation attempted by non-owner
  - 404 Ad not found / Message not found: Resource does not exist or belongs to another user
- Upload errors:
  - 400 No file uploaded: Missing multipart field
  - 500 Failed to upload image(s): Storage or validation error
- WebSocket:
  - Connection closes unexpectedly: Client reconnects automatically; check network and token validity
  - No real-time updates: Ensure WebSocket is connected and authenticated

**Section sources**
- [server.js](file://backend/server.js#L168-L184)
- [server.js](file://backend/server.js#L373-L409)
- [server.js](file://backend/server.js#L614-L643)
- [server.js](file://backend/server.js#L227-L264)
- [index.html](file://frontend/index.html#L710-L764)

## Conclusion
This API provides a solid foundation for user registration/authentication, ad CRUD operations, message management, and real-time notifications via WebSocket. For production, consider adding rate limiting, input sanitization, and stricter validation, along with robust logging and monitoring.