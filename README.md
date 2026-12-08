# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301 · Open-Book Practical Examination · CSPIT, CHARUSAT  
**Set:** SET A  
**Student Roll No:** 24AIML047 (Batch C)  
**Repository:** `itue301-exam-24aiml047-C`

---

## Project Overview

SwiftParcel is a full-stack courier booking and tracking platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)**. Customers can book parcels, view live charge estimates, and track or cancel their shipments. Delivery agents can update parcel statuses through a lazy-loaded Agent Panel and toggle hub operational status. Frequently read hub data is served from an in-memory cache (`node-cache`), and post-booking SMS notifications are handled asynchronously via a custom Node.js `EventEmitter`.

---

## Folder Structure

```text
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── server.js
│   ├── config/
│   ├── events/
│   ├── listeners/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── seed/
│   └── utils/
└── frontend/
    ├── .env.example
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── api/
        ├── components/
        ├── context/
        └── pages/
```

---

## Setup & Run Instructions

### 1. MongoDB Setup
1. Start a local MongoDB instance on `mongodb://127.0.0.1:27017` (or use a MongoDB Atlas connection string).
2. Create a database named `swiftparcel` (Mongoose creates it automatically on first write).
3. Seed the initial hubs (at least 3 hubs, including 1 with `isOperational: false`):
   ```bash
   cd backend
   node seed/seedHubs.js
   ```
4. To create an agent account, register a user via `POST /api/v1/auth/register` and update their `role` field to `"agent"` directly in MongoDB Compass or `mongosh`.

### 2. Backend Setup & Run
```bash
cd backend
npm install
cp .env.example .env   # Configure MONGO_URI, JWT_SECRET, PORT
npm start              # or: node server.js
```
The backend starts on `http://localhost:5000` (or the `PORT` in `.env`).

### 3. Frontend Setup & Run
```bash
cd frontend
npm install
cp .env.example .env   # Configure VITE_API_URL=http://localhost:5000/api/v1
npm run dev
```
The frontend runs on `http://localhost:5173`.

---

## Task 2: Lazy Loading Bundle-Size Evidence

| Build Configuration | Main JS Bundle Size | AgentPanel Chunk Size |
|---|---|---|
| Before `React.lazy` (eager import) | `266.11 kB` (gzip: `84.25 kB`) | N/A (bundled in main) |
| After `React.lazy` + `Suspense` | `270.11 kB` (gzip: `85.62 kB`) | `0.56 kB` (gzip: `0.36 kB`) |

*Note: Adding `React.lazy(() => import('./pages/AgentPanel'))` with `<Suspense>` splits `AgentPanel` into its own separate chunk (`AgentPanel-*.js`), which is downloaded on demand only when `/agent` is visited.*

---

## Task 3: Richardson Maturity Model Assessment

**Level Reached: Level 2 (Resources + HTTP Verbs)**  
Our API uses distinct resource-oriented URIs (`/api/v1/hubs`, `/api/v1/parcels/my`, `/api/v1/parcels/:id/cancel`) paired with standard HTTP methods (`GET`, `POST`, `PATCH`) and semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not yet embed HATEOAS hypermedia links in responses, which is why it sits at Level 2 rather than Level 3.

---

## Task 5: Caching & Scaling Analysis

### `GET /api/v1/hubs` Response-Time Measurements

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
|---|---|---|
| 1 | 23.20 | 3.01 |
| 2 | 74.51 | 3.04 |
| 3 | 19.00 | 2.39 |
| **Average** | **38.90** | **2.81** |

*Interpretation:* Cache hits are ~13.8x faster than cache misses because `node-cache` serves the serialized hub list directly from RAM, avoiding a round-trip query to MongoDB.

### Multi-Instance Scaling Analysis

With 3 load-balanced backend instances, an in-process `node-cache` causes **cache inconsistency**: each instance holds its own isolated memory, so an agent's `PATCH /api/v1/hubs/:id` invalidates the cache on only the one instance that handled the request while the other two keep serving stale hub data until their 60s TTL expires. Similarly, an in-process `EventEmitter` couples background notification work to the HTTP server's lifecycle—if that instance crashes or restarts before the 2s job finishes, the event is lost, and workload cannot be balanced across dedicated workers. To preserve **stateless service design**, replace `node-cache` with a shared external cache such as **Redis** (centralized cache + instant cross-instance invalidation) and replace the in-process `EventEmitter` with a durable message broker/queue such as **Redis Streams / BullMQ** or **RabbitMQ** consumed by independent worker processes.
