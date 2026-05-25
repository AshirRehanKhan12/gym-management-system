# Gym Management System

A full MERN gym management system with REST APIs, a React dashboard, members, plans, and attendance tracking.


## Features

- User signup + login with JWT authentication
- Dashboard analytics
- Member CRUD with search
- Plan CRUD with activation status
- Attendance check-ins
- Admin page with quick member status controls and operational overview
- Role-based permissions (admin vs user)
- REST API backend with MongoDB and Mongoose


## Run locally

1. Create a MongoDB database.
2. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`.
3. Set `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `backend/.env`.
4. Copy `.env.example` to `.env` if needed.
5. Install dependencies at the root and in `backend/`.
6. Start the backend and frontend separately.

Default login (if not overridden in env):

- Email: `admin@gym.local`
- Password: `admin123`


## API

- `GET /api/health`
- `POST /api/auth/login`
- `POST /api/auth/signup`
- `GET /api/auth/me`
- `GET /api/dashboard/stats`
- `GET /api/members`
- `GET /api/members/:id`
- `POST /api/members`
- `PUT /api/members/:id`
- `DELETE /api/members/:id`
- `GET /api/plans`
- `GET /api/plans/:id`
- `POST /api/plans`
- `PUT /api/plans/:id`
- `DELETE /api/plans/:id`
- `GET /api/attendance`
- `GET /api/attendance/:id`
- `POST /api/attendance`
- `DELETE /api/attendance/:id`
- `GET /api/admin/overview`
- `PATCH /api/admin/members/:id/status`

All routes except `GET /api/health`, `POST /api/auth/login`, and `POST /api/auth/signup` require a Bearer token.

Role access:

- Admin: full access to members/plans/attendance management and admin endpoints.
- Trainer: can view members, log attendance, and view dashboard/attendance history but cannot create/update/delete member profiles or plans.
- User: read-only for members/plans/attendance data and no admin endpoint access.
