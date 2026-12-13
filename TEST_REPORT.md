# Test Report — StagePass Event Ticket Booking System

Generated via `npm run test:coverage` in `backend/` using **Vitest v2.1.9** (`@vitest/coverage-v8`) and **Supertest**.

## Summary
- **Test Files**: 3 passed (3)
- **Tests**: 21 passed (21)
- **Duration**: 2.83s
- **Function Coverage (Overall)**: 96.05%

## Test Suites
1. **`tests/auth.test.ts`** (7 tests)
   - User registration with JWT token issuance & password exclusion
   - Admin role registration
   - Duplicate email rejection (`409 Conflict`)
   - Input validation (`400 Bad Request`)
   - User login with valid credentials (`200 OK`)
   - Wrong password rejection (`401 Unauthorized`)
   - Unknown email rejection (`401 Unauthorized`)

2. **`tests/events.test.ts`** (8 tests)
   - Admin event creation (`201 Created`)
   - Non-admin creation rejection (`403 Forbidden`)
   - Duplicate `eventCode` rejection (`409 Conflict`)
   - Authentication requirement on `GET /api/events` (`401 Unauthorized`)
   - Upcoming events filtering & chronological ordering
   - Multi-criteria search (`name`, `venue`, `category`, `minPrice`, `maxPrice`)
   - Admin event update & duplicate `eventCode` check on update
   - Admin event deletion & non-admin denial (`403 Forbidden`)

3. **`tests/bookings.test.ts`** (6 tests)
   - Ticket booking, `totalPrice` calculation, and atomic `seatsAvailable` decrement
   - Invalid ticket count rejection (`0`, negative, decimal, exceeding available) without seat mutation
   - Past event booking rejection (`400 Bad Request`)
   - Admin `add-seats` endpoint & non-admin denial
   - `GET /api/bookings/me`, owner-only cancellation, seat restoration, and double-cancellation rejection
   - Cancellation blocked after event start time

## Coverage Output (`v8`)

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   72.51 |    72.63 |   96.05 |   72.51 |                   
 src               |   95.65 |      100 |     100 |   95.65 |                   
  app.ts           |   95.65 |      100 |     100 |   95.65 | 28                
 src/config        |     100 |      100 |     100 |     100 |                   
  env.ts           |     100 |      100 |     100 |     100 |                   
 src/controllers   |   86.95 |    67.74 |     100 |   86.95 |                   
  auth.controller  |     100 |      100 |     100 |     100 |                   
  booking.ctrl     |   81.48 |    57.14 |     100 |   81.48 | ...47,51-52,58-59 
  event.controller |   85.71 |       65 |     100 |   85.71 | ...05-106,116-117 
 src/db            |    8.88 |    33.33 |      50 |    8.88 |                   
  database.ts      |   85.71 |       50 |     100 |   85.71 | 14-15             
  seed.ts          |       0 |        0 |       0 |       0 | 1-121             
 src/middleware    |   85.18 |    78.57 |     100 |   85.18 |                   
  auth.middleware  |   85.71 |    77.77 |     100 |   85.71 | 31-32,44-46       
  error.middleware |   84.21 |       80 |     100 |   84.21 | 26-28             
 src/repositories  |   91.02 |    69.64 |     100 |   91.02 |                   
  booking.repo     |   93.65 |    72.72 |     100 |   93.65 | 98-99,111-112     
  event.repo       |   88.18 |    66.66 |     100 |   88.18 | ...52-153,197-198 
  user.repo        |   95.45 |    77.77 |     100 |   95.45 | 63-64             
 src/routes        |     100 |      100 |     100 |     100 |                   
  auth.routes.ts   |     100 |      100 |     100 |     100 |                   
  booking.routes   |     100 |      100 |     100 |     100 |                   
  event.routes.ts  |     100 |      100 |     100 |     100 |                   
 src/services      |   87.62 |    78.18 |     100 |   87.62 |                   
  auth.service.ts  |     100 |      100 |     100 |     100 |                   
  booking.service  |   84.81 |    76.92 |     100 |   84.81 | ...74,86-87,95-96 
  event.service.ts |   79.31 |    66.66 |     100 |   79.31 | ...77,81-82,86-87 
 src/utils         |   94.11 |      100 |   85.71 |   94.11 |                   
  errors.ts        |   94.11 |      100 |   85.71 |   94.11 | 35-36             
-------------------|---------|----------|---------|---------|-------------------
```
