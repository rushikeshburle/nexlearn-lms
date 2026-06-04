# NexLearn — Product Requirements (Living Doc)

## Original Problem Statement
Build NexLearn — a scalable LMS + Training Management Platform that combines
training institute + internship + placement platform. Roles: Admin / Trainer / Student.

## Architecture
- Backend: FastAPI + MongoDB (Motor), JWT auth (Bearer + cookie), Emergent Object Storage
- Frontend: React 19 + React Router 7 + Shadcn UI + Tailwind + Recharts
- Theme: Swiss & High-Contrast (light), General Sans display, Work Sans body

## User Personas
- **Admin**: Manages users, subjects, jobs; views analytics
- **Trainer**: Uploads materials, schedules live classes, creates assignments, grades submissions, marks attendance
- **Student**: Enrolls in subjects, consumes materials, submits assignments, joins live classes, chats with trainer, applies for jobs

## Core Requirements (static)
- Role-based auth (Admin creates Trainer/Student; public Signup creates Student)
- Subject-wise dashboard (Notes/PDFs/Recorded Videos/Assignments/Attendance/Live links)
- Trainer-wise internal chat per subject
- Smart attendance with subject-wise summary
- Placement & internship board with apply + resume upload
- Admin analytics dashboard

## What's Implemented (2026-02 / Phase 1 MVP)
- JWT auth: login, signup, /me, logout, change-password
- Admin User CRUD with temp_password generation + assign subjects
- Subjects CRUD with 5 seeded courses (PFS, DA, AIML, JFS, PBI) and trainer assignment
- Materials (note/pdf/video/link) with file upload via Emergent Object Storage
- Assignments + Submissions + Grading
- Attendance marking (present/absent/late) + per-student subject summary with %
- Subject chat (real-time polling) with role-based access control
- Live classes (manual link based, scheduled, joinable)
- Jobs & Internships posting + student applications + resume upload
- Admin analytics: totals + attendance % by subject + enrollments chart
- Public signup page creating student accounts (auto Student ID NEXxxxx)
- Beautiful Swiss-brutalist UI with sticky header, sidebar nav, role-based menus

## Tested
- Backend: 22/23 passed (1st run), then health endpoint fixed — full pass
- Frontend: not auto-tested in iteration 1 (screenshot verified for login/signup pages)

## Prioritized Backlog
### P0 (next sprint)
- Frontend e2e testing run (browser flows)
- Device binding (one-device login, admin approval for new device) — promised by spec
- Force `must_change_password` flow on first login for admin-created users
- Real-time chat via WebSocket (replace polling)

### P1
- OTP login via Twilio
- Zoom / Google Meet integration with auto-recording linkback
- QR-based attendance
- Online exams / quizzes
- Certificate auto-generator
- Fee payment via Razorpay/Stripe

### P2
- AI doubt support (Claude Sonnet)
- Interview bot
- Resume analyzer (LLM)
- Coding compiler in-browser
- Leaderboard & referral program

## Credentials
See `/app/memory/test_credentials.md`
