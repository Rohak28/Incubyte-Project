# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking System built with **Node.js, TypeScript, Express, SQLite (`node:sqlite`), React, and Tailwind CSS**, following Test-Driven Development (TDD) and clean SOLID architecture.

## Features

### Backend REST API (`/api`)
- **Authentication & Authorization**: JWT-based authentication (`POST /api/auth/register`, `POST /api/auth/login`) with bcrypt password hashing and role-based access control (`user` and `admin`).
- **Event Management**:
  - `POST /api/events` (Admin) — Create event with unique `eventCode`.
  - `GET /api/events` — List all upcoming events ordered by date/time.
  - `GET /api/events/search` — Filter events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, and `maxPrice`.
  - `PUT /api/events/:id` (Admin) — Update event details while enforcing unique `eventCode`.
  - `DELETE /api/events/:id` (Admin) — Delete an event.
  - `POST /api/events/:id/add-seats` (Admin) — Add seats to an existing event.
- **Bookings & Cancellations**:
  - `POST /api/events/:id/book` — Atomically books whole-number tickets (`>= 1` and `<= seatsAvailable`) for upcoming events, calculates `totalPrice`, and decrements `seatsAvailable`.
  - `GET /api/bookings/me` — Lists the logged-in user's bookings with event details.
  - `POST /api/bookings/:id/cancel` — Allows only the booking owner to cancel before the event starts, restoring seats atomically and preventing double cancellation.

### Frontend SPA (`React + Vite + Tailwind CSS`)
- **Sign In / Register** with role selection (`Customer` or `Admin`).
- **Upcoming Events Dashboard** with search & advanced filters (venue, category, price range, date range).
- **Ticket Booking Modal** with live total price calculation; booking is disabled for sold-out or past events.
- **My Bookings** view with status badges and one-click cancellation for eligible bookings.
- **Admin Controls** to create, edit, delete events, and add seats.

---

## Local Setup & Running

### Prerequisites
- **Node.js v22.5+** (tested on **v24.12.0**, which includes built-in `node:sqlite`)
- **npm v10+**

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
The API server starts at `http://localhost:5000` (health check: `GET /api/health`).

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The React app starts at `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

### Quick Demo Credentials (Auto-Seeded)
On first startup with an empty database, the backend automatically seeds **6 upcoming events** (including a sold-out event) and **2 demo accounts** (also available via one-click buttons on the Sign In page):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `alex@stagepass.com` | `User123!` |
| **Admin** | `admin@stagepass.com` | `Admin123!` |

### 3. Production Build (Single-Server Mode)
You can build and run the entire full-stack app from the repository root (Express serves both `/api` and the compiled React SPA):
```bash
npm run install:all
npm run build
npm start
```
Open `http://localhost:5000` to view the live production app.

### 4. One-Click Cloud Deployment
- **Render**: Includes [render.yaml](./render.yaml) — connect your GitHub repository on Render and deploy as a single Web Service (`GET /api/health`).
- **Docker**: Includes [Dockerfile](./Dockerfile) — `docker build -t stagepass . && docker run -p 5000:5000 stagepass`.

### 5. Running Tests & Coverage
```bash
cd backend
npm test
npm run test:coverage
```
See [TEST_REPORT.md](./TEST_REPORT.md) for the full Vitest + v8 coverage report (**21/21 passing**, **96.05% function coverage**).

---

## Project Structure
```text
├── backend/
│   ├── src/
│   │   ├── config/          # Environment configuration
│   │   ├── controllers/     # Express HTTP handlers + Zod validation
│   │   ├── db/              # File-backed SQLite schema & connection
│   │   ├── middleware/      # JWT auth, admin guard, error handler
│   │   ├── repositories/    # SQLite data-access layer
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic & atomic transactions
│   │   ├── types/           # TypeScript domain models
│   │   ├── utils/           # Custom HTTP error classes
│   │   ├── app.ts           # Express app factory
│   │   └── server.ts        # HTTP entry point
│   └── tests/               # Vitest + Supertest integration test suites
└── frontend/
    └── src/
        ├── api/             # Typed fetch client
        ├── components/      # AuthForm, EventCard, BookModal, AdminEventModal, MyBookings
        ├── types/           # Frontend TypeScript interfaces
        └── App.tsx          # Main SPA shell & state orchestration
```

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)**: Used as an AI coding assistant throughout the backend and frontend implementation.

### How I Used AI
- **Architecture & Database Design**: Used Antigravity to structure the layered Express backend (`routes -> controllers -> services -> repositories`) and leverage Node 24's built-in `node:sqlite` (`DatabaseSync`) with transactional booking and cancellation logic.
- **Test-Driven Development**: Wrote Vitest + Supertest integration test suites (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`) covering all business rules (unique event codes, whole-number seat bounds, past-event guards, ownership checks, and double-cancellation prevention) before implementing the corresponding service/controller logic.
- **Frontend UI**: Used Antigravity to scaffold the React + TypeScript + Tailwind CSS components (`AuthForm`, `EventCard`, `BookModal`, `AdminEventModal`, `MyBookings`) and Vite API proxy configuration.

### Reflection
Using AI accelerated boilerplate creation for Express routes, Zod schemas, and Tailwind UI components while allowing me to focus on enforcing strict business invariants, transactional consistency, and comprehensive test coverage. Every generated module was reviewed and verified against the assessment requirements and test suite.
