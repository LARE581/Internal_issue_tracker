# Internal Issue Tracking System (FSD-03)

## Project Overview

The **Internal Issue Tracking System** is a full-stack web application that enables employees to raise internal workplace/IT issues and allows administrators to manage their resolution lifecycle.

All authentication, role-based access control (RBAC), and issue lifecycle state transitions are strictly enforced on the backend and persisted in **MongoDB**.

### Critical Business Rule

Issue statuses follow a strict one-way lifecycle:

```text
OPEN → IN_PROGRESS → RESOLVED
```

- Every newly created issue starts in `OPEN`.
- Skipping states (e.g., `OPEN → RESOLVED`) or reverting to previous states (e.g., `IN_PROGRESS → OPEN`, `RESOLVED → IN_PROGRESS`) is rejected by the API (`400 Bad Request`) and disallowed in the UI.

---

## Tech Stack Used

- **Frontend:** React 18, Vite, React Router DOM, CSS3
- **Backend:** Node.js, Express.js, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`
- **Database:** MongoDB with Mongoose ODM
- **Testing:** Node.js built-in test runner (`node:test`) + Supertest

---

## User Roles and Permissions

| Capability | `EMPLOYEE` | `ADMIN` |
| --- | :---: | :---: |
| Register (`POST /api/auth/register`) | Yes | No (seeded / DB-provisioned) |
| Login (`POST /api/auth/login`) | Yes | Yes |
| Create Issue (`POST /api/issues`) | Yes | No (`403 Forbidden`) |
| View Issues (`GET /api/issues`) | Own issues only | All reported issues |
| View Single Issue (`GET /api/issues/:id`) | Own issues only (`403` otherwise) | Any issue |
| Update Issue Status (`PATCH /api/issues/:id/status`) | No (`403 Forbidden`) | Yes (`OPEN → IN_PROGRESS → RESOLVED`) |
| Frontend Dashboard Route | `/employee` | `/admin` |

### Default Seeded Accounts

- **Admin (auto-seeded on backend startup or via `npm run seed`):**
  - Email: `admin@company.com`
  - Password: `Admin@123`
- **Sample Employee (created via `npm run seed`):**
  - Email: `employee@company.com`
  - Password: `Employee@123`

---

## API Endpoints

Base URL: `http://localhost:5000/api`

### Health Check
- `GET /health` — Verifies server and MongoDB connection status.

### Authentication (`/auth`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `EMPLOYEE` user and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user (`EMPLOYEE` or `ADMIN`) and return JWT |
| `GET` | `/api/auth/me` | Authenticated (JWT) | Return current authenticated user from MongoDB |

### Issues (`/issues`) — All Protected by JWT (`Authorization: Bearer <token>`)
| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| `POST` | `/api/issues` | `EMPLOYEE` | Create a new issue (initialized with `status: "OPEN"`) |
| `GET` | `/api/issues` | `EMPLOYEE`, `ADMIN` | List issues (`EMPLOYEE`: own; `ADMIN`: all). Supports `?status=OPEN\|IN_PROGRESS\|RESOLVED` |
| `GET` | `/api/issues/:id` | `EMPLOYEE`, `ADMIN` | Get issue details (`EMPLOYEE`: own only) |
| `PATCH` | `/api/issues/:id/status` | `ADMIN` | Advance issue status strictly along `OPEN → IN_PROGRESS → RESOLVED` |

---

## Database Schema (MongoDB Collections)

### `users` Collection (`User` Model)
| Field | Type | Constraints |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated primary key |
| `name` | `String` | Required, trimmed, 2–100 chars |
| `email` | `String` | Required, unique, lowercase, valid email |
| `password` | `String` | Required, min 6 chars, bcrypt-hashed, `select: false` |
| `role` | `String` | Enum: `EMPLOYEE` \| `ADMIN`, default `EMPLOYEE` |
| `createdAt` / `updatedAt` | `Date` | Managed automatically via Mongoose timestamps |

### `issues` Collection (`Issue` Model)
| Field | Type | Constraints |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated primary key |
| `title` | `String` | Required, trimmed, 3–150 chars |
| `description` | `String` | Required, trimmed, 5–2000 chars |
| `category` | `String` | Enum: `IT_SUPPORT`, `FACILITIES`, `HR`, `ACCESS`, `OTHER` (default `OTHER`) |
| `priority` | `String` | Enum: `LOW`, `MEDIUM`, `HIGH` (default `MEDIUM`) |
| `status` | `String` | Enum: `OPEN`, `IN_PROGRESS`, `RESOLVED` (default `OPEN`) |
| `createdBy` | `ObjectId` | Ref `User`, required, indexed |
| `statusHistory` | `Array` | Subdocuments `{ status, changedBy (Ref User), changedAt (Date) }` |
| `createdAt` / `updatedAt` | `Date` | Managed automatically via Mongoose timestamps |

---

## Steps to Run the Project Locally

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas connection string)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Update MONGODB_URI and JWT_SECRET in .env if needed
npm run seed
npm run dev
```
The backend API runs on `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
The frontend runs on `http://localhost:5173`.

### 3. Run Backend Integration Tests
```bash
cd backend
npm test
```

---

## Live Deployment Links

- **Live Frontend URL:** `<ADD_VERCEL_OR_NETLIFY_URL_HERE>`
- **Live Backend URL:** `<ADD_RENDER_OR_RAILWAY_URL_HERE>`

### Deployment Notes
1. **Database:** Create a free MongoDB Atlas cluster and copy its connection string into `MONGODB_URI`.
2. **Backend (Render / Railway):** Deploy the `backend/` folder with `npm start`, and set environment variables `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN` (your deployed frontend URL), `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
3. **Frontend (Vercel / Netlify):** Deploy the `frontend/` folder with build command `npm run build`, output directory `dist`, and environment variable `VITE_API_URL=https://<your-backend-domain>/api`.
