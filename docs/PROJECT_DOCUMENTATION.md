# Gym Pro — Project Documentation

## Project Scope
- **Business name:** Gym Pro
- **Purpose:** Manage gym members, subscription plans, and attendance with role-based access (admin, trainer, user).
- **Actors:**
  - Admin: full access (manage members, plans, attendance, admin overview).
  - Trainer: view members, log attendance, view dashboard; cannot create/update/delete members or plans.
  - User: basic authenticated viewer (can view dashboard and attendance history).
- **Core features implemented:** Authentication (JWT), member CRUD (admin), plan CRUD (admin), attendance logging (admin + trainer), dashboard analytics, admin overview and member status controls.

## REST API Design (summary)
- Base: `/api`
- Public endpoints:
  - `GET /api/health` — health check
  - `POST /api/auth/login` — login
  - `POST /api/auth/signup` — create user (role: user)
- Authenticated endpoints (Bearer token required):
  - `GET /api/auth/me` — current user
  - `GET /api/dashboard/stats` — dashboard stats
  - `GET /api/members` — list members
  - `GET /api/members/:id` — get member
  - `POST /api/members` — create member (admin only)
  - `PUT /api/members/:id` — update member (admin only)
  - `DELETE /api/members/:id` — delete member (admin only)
  - `GET /api/plans` — list plans
  - `POST /api/plans` — create plan (admin only)
  - `PUT /api/plans/:id` — update plan (admin only)
  - `DELETE /api/plans/:id` — delete plan (admin only)
  - `GET /api/attendance` — list attendance
  - `POST /api/attendance` — log attendance (admin or trainer)
  - `DELETE /api/attendance/:id` — delete attendance (admin only)
  - `GET /api/admin/overview` — admin summary (admin only)
  - `PATCH /api/admin/members/:id/status` — update member status (admin only)

## Data Design (Mongoose models)
- `User`:
  - `name`, `email`, `passwordHash`, `role` (enum: `user`, `admin`, `trainer`)
- `Member`:
  - `name`, `email`, `phone`, `gender`, `dob`, `address`, `joinDate`, `plan` (ref `Plan`), `status`, `emergencyContact`, `notes`
- `Plan`:
  - `name`, `price`, `duration` (months), `description`, `active`
- `Attendance`:
  - `member` (ref `Member`), `checkInAt`, `notes`

## UI & Components
- Built as a SPA with React + Vite.
- Main components: `App` (routing), `DashboardPage`, `MembersPage`, `PlansPage`, `AttendancePage`, `AdminPage`, plus small form components (`Field`, `SelectField`, `StatCard`).
- Axios client `src/api/client.js` attaches the Bearer token automatically.

## Screenshots
- Place screenshots of the UI in `docs/screenshots/` and reference them here. Example markdown:

```
![Dashboard](docs/screenshots/dashboard.png)
```

## Repo & Submission
- Code is in this repository. Ensure your GitHub link points to the root of this repo and that `backend/.env` values are configured before running.
- Example run commands:

```
npm install
cd backend && npm install

# start backend (set MONGODB_URI in backend/.env)
npm run backend

# start frontend dev
npm run dev
```

## Notes
- The `trainer` role was added to allow gym staff to log attendance and view member lists without having full admin privileges. Trainers can view members but cannot create/update/delete member profiles or plans.
