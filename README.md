# Joineazy Round 2: Course, Group and Assignment Management System

Joineazy Round 2 enhances the academic collaboration platform by introducing **Courses**, course-scoped **Groups**, **Individual** and **Group** assignment submission tracks, and a **Two-Step Submission & Leader-Only Acknowledgment** workflow with real-time progress analytics.

## Live Links

| | |
|---|---|
| Frontend (Vercel) | https://joineazy-assignment2-a11d.vercel.app |
| Backend API (Render) | https://joineazy-round2-backend.onrender.com |
| Health check | https://joineazy-round2-backend.onrender.com/health |
| Repository | https://github.com/gowthame23/Joineazy_assignment2 |
| Demo video | https://drive.google.com/file/d/1Y_QIBi6PG19xlcN5QDWXYu1v8H9UFOIQ/view?usp=sharing |

Demo accounts are listed in [section 3](#3-demo-accounts). The backend is on Render's free plan, so the first request after a period of inactivity can take up to a minute while the server wakes up (the app shows a banner while it waits).

---

## Table of Contents

1. [Overview & Role Capabilities](#1-overview--role-capabilities)
2. [UI/UX Design Choices and Why](#2-uiux-design-choices-and-why)
3. [Demo Accounts](#3-demo-accounts)
4. [Getting Started (Docker & Manual)](#4-getting-started)
5. [Environment Variables](#5-environment-variables)
6. [Database Architecture & Mermaid ER Diagram](#6-database-architecture)
7. [API Summary](#7-api-summary)
8. [Project Structure & Component Architecture](#8-project-structure--component-architecture)
9. [Screenshots](#9-screenshots)
10. [Round 1 → Round 2: What Changed](#10-round-1--round-2-what-changed)
11. [Deployment](#11-deployment)

---

## 1. Overview & Role Capabilities

### 🎓 Student Role
- **Course Enrollment:** View enrolled courses with active completion progress rings, next deadlines, and instructor metadata.
- **Course-Scoped Groups:** Form or join a single team per course. Team leaders can invite enrolled peers by email or Student ID, remove members, or transfer leadership. Members can leave a team.
- **Submission Workflow (Individual):** Mark individual assignments as submitted after uploading deliverables, then acknowledge to officially stamp the submission.
- **Two-Step Group Acknowledgment:** Any team member can mark a group assignment as submitted. However, **only the group leader can acknowledge** the submission within an atomic database transaction. Once acknowledged, the status is immediately shared across all team members.
- **Live State Synchronization:** Automatically refetches assignment state every 15 seconds and upon window focus so peer submissions and leader sign-offs appear seamlessly.

### 👨‍🏫 Professor Role
- **Course Management:** Create and edit courses with unique codes (e.g. `CS301`), titles, syllabi descriptions, and visual color swatches.
- **Assignment Creation & Control:** Post individual or group assignments with deadlines, markdown instructions, and cloud submission links. Editing assignment submission type is safeguarded once student work is submitted.
- **Student Enrollment:** Batch enroll students using comma-separated or newline-separated emails and Student IDs with immediate status reporting (enrolled, not found, already enrolled).
- **Submissions & Review:** Real-time filterable submission table with status tabs (`All`, `Not started`, `Submitted`, `Acknowledged`, `Overdue`), instant search (debounced 300ms), and one-click **CSV Export**.
- **Visual Analytics:** Stacked visual submission breakdowns and Recharts bar charts showing course-by-course acknowledgment rates.

---

## 2. UI/UX Design Choices and Why

- **Accessible Color System (Indigo Action + Semantic Badges):** Primary action color is clean Indigo (`#4F46E5`), with teal accents (`#0D9488`). Statuses are represented with distinctive background tints, high-contrast foreground text, and dedicated Lucide icons (`Circle` for Not Started, `Clock` for Awaiting Acknowledgment, `CheckCircle2` for Acknowledged, `AlertTriangle` for Overdue, and `Timer` for Late). **Status is never conveyed by color alone**, meeting WCAG 2.1 AA accessibility standards.
- **Per-Course Color Identities:** Each course is assigned a unique palette color (`#4F46E5`, `#0D9488`, `#DB2777`, `#EA580C`, `#7C3AED`, `#0284C7`), enabling instantaneous visual recognition across dashboard cards, assignment chips, and course banners.
- **Progress Bar + Status Timeline:** The assignment page shows a progress bar (0% not started, 50% submitted, 100% acknowledged; red when overdue) above a three-step timeline *Assigned* → *Submitted* → *Acknowledged* with timestamps and the names of who submitted and acknowledged. The bar answers "how far along am I?" at a glance; the timeline answers "what happens next, and who does it?". For group work both are labelled as the group's shared progress.
- **Progress Everywhere It Matters:** Course cards show a progress bar of completed assignments, course banners and the professor's submissions page show progress rings, and all of them animate in from zero when the page opens.
- **Hiding vs. Disabling Leader Acknowledgment:** Rather than presenting group members with a confusing disabled button, plain group members see an explanatory info card showing who their leader is and explaining that only their leader can acknowledge. Once the leader acknowledges, the UI updates smoothly.
- **Live Background Refresh for Members:** Plain members' assignment screens poll every 15 seconds and trigger refetches on browser window focus.
- **Subtle Motion with Reduced-Motion Support:** Framer-motion transitions (200ms page fade-up, pop animations, and error card shakes) are strictly disabled when `@media (prefers-reduced-motion: reduce)` is active.
- **Split-Screen Authentication:** Responsive split-screen layout with feature bullets and "Try a demo account" chips for one-click testing. Errors appear under each field as soon as you leave it, the submit button shows a spinner while waiting, and a failed sign-in shakes the form so the error is noticed. After login, the server's `redirectTo` sends each role to its own dashboard.
- **Honest Loading and Error States:** Every page shows skeleton placeholders while loading, a friendly empty state when there is nothing yet, and a separate "Couldn't load this page / Try again" state when the server cannot be reached, so a network problem is never mistaken for "you have no courses".
- **Accessible Dialogs:** Confirmation dialogs keep keyboard focus inside, close with Esc, and return focus to the button that opened them. Irreversible actions (acknowledging, deleting) always ask for confirmation first.

---

## 3. Demo Accounts

All demo accounts share the password: `password123`

| Role | Name | Email | Student ID / Dept | Description |
|---|---|---|---|---|
| **Professor** | Dr. Anita Sharma | `prof.sharma@joineazy.com` | Computer Science | Teaches CS301, CS302, CS410 |
| **Professor** | Dr. Vikram Rao | `prof.rao@joineazy.com` | Mathematics | Teaches MA201 |
| **Student** | Aarav Patel | `student1@joineazy.com` | `STU2001` | **Group Leader** ("Alpha Devs" in CS301) |
| **Student** | Diya Sharma | `student2@joineazy.com` | `STU2002` | **Group Member** ("Alpha Devs" in CS301) |
| **Student** | Riya Sen | `student12@joineazy.com` | `STU2012` | **No Group** (CS301 only; shows empty states) |

---

## 4. Getting Started

### Option A: Docker Compose (Recommended)

1. Ensure Docker Desktop is running.
2. From the project root, start PostgreSQL, the backend and the frontend:
   ```bash
   docker compose up -d --build
   ```
3. Load the demo data (the tables are created automatically when the backend starts):
   ```bash
   docker compose exec backend npm run seed
   ```
4. Access the application:
   - Frontend: [http://localhost:5173](http://localhost:5173)
   - Backend API: [http://localhost:4000](http://localhost:4000)
   - Health check: [http://localhost:4000/health](http://localhost:4000/health)

### Option B: Local Manual Setup

#### Prerequisites
- Node.js 20+
- PostgreSQL 16 running locally on port 5432 with database `joineazy`

#### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run db:reset    # Runs schema migrations & seeds rich demo dataset
npm test            # Runs backend tests
npm run dev         # Starts server on http://localhost:4000
```

#### 2. Frontend Setup
```bash
cd ../frontend
cp .env.example .env   # VITE_API_URL=http://localhost:4000
npm install
npm test            # Runs frontend unit tests
npm run dev         # Starts Vite dev server on http://localhost:5173
```

---

## 5. Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Example / Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgres://postgres:postgres@localhost:5432/joineazy` |
| `JWT_SECRET` | Secret key used to sign session JWTs | `dev-only-secret-change-me` |
| `JWT_EXPIRES_IN` | Token expiration duration | `7d` |
| `PROFESSOR_INVITE_CODE` | Required invite code for faculty registration | `joineazy-prof-2026` |
| `CORS_ORIGIN` | Allowed client origins (comma-separated) | `http://localhost:5173` |
| `PORT` | Express listening port | `4000` |

### Frontend (`frontend/.env`)

| Variable | Description | Example / Default |
|---|---|---|
| `VITE_API_URL` | Backend API base URL | `http://localhost:4000` |

---

## 6. Database Architecture

The schema uses PostgreSQL with raw parameterised queries and foreign key cascades.

### How the task's "collections" map to tables

The task describes the data as collections (students, professors, courses, assignments, groups). PostgreSQL is relational, so each collection becomes one or more tables linked by foreign keys. This avoids storing the same fact in two places (for example, a submission status copied into both a student and an assignment record).

| Task requirement | Table(s) | How it is met |
|---|---|---|
| **Students** collection with enrolled courses, assignments and submission status | `users` (`role = 'student'`, `student_id`) + `course_enrollments` + `submissions` | A student's enrolled courses come from `course_enrollments`. Their assignments are the assignments of those courses. Their submission status for each assignment comes from `submissions` (their own row for individual work, their group's row for group work). |
| **Professors** collection with the courses they teach | `users` (`role = 'professor'`, `department`) + `courses.professor_id` | Students and professors share one `users` table because they log in the same way (email, password hash, JWT). The `role` column drives permissions and the redirect after login. A professor's courses are the rows in `courses` with their `professor_id`. |
| **Courses** collection that associates students and assignments | `courses`, `course_enrollments`, `assignments.course_id` | `course_enrollments` links students to a course (many-to-many). Every assignment belongs to exactly one course. |
| **Assignments** collection with details and the submission status of each student | `assignments` + `submissions` | `assignments` holds the title, description, deadline, submission type (`individual` / `group`) and link. `submissions` holds the status of each student (individual) or group (group): `submitted` then `acknowledged`, with who acted and when. "Not started", "Overdue" and "Late" are calculated from the deadline, so they are always correct. |
| **Groups** collection with references to the students and their leader | `groups` (`leader_id`) + `group_members` | Groups belong to a course. `group_members` lists the students, and `UNIQUE (course_id, student_id)` ensures a student is in only one group per course. `groups.leader_id` marks the only member allowed to acknowledge. |
| Acknowledgments tracked for individual and group submissions | `submissions.acknowledged_by`, `submissions.acknowledged_at` | A group's acknowledgment is stored once, on the group's row, so it is shown to every member automatically. |

```mermaid
erDiagram
    users ||--o{ courses : "teaches"
    users ||--o{ course_enrollments : "enrolls"
    courses ||--o{ course_enrollments : "has"
    courses ||--o{ groups : "contains"
    users ||--o{ groups : "leads"
    groups ||--o{ group_members : "includes"
    users ||--o{ group_members : "joins"
    courses ||--o{ assignments : "has"
    users ||--o{ assignments : "creates"
    assignments ||--o{ submissions : "tracks"
    users ||--o| submissions : "submits (individual)"
    groups ||--o| submissions : "submits (group)"
    users ||--o{ submissions : "submitted_by"
    users ||--o{ submissions : "acknowledged_by"

    users {
        uuid id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar role
        varchar student_id UK
        varchar department
        timestamptz created_at
    }

    courses {
        uuid id PK
        varchar code UK
        varchar title
        text description
        varchar color
        uuid professor_id FK
        timestamptz created_at
    }

    course_enrollments {
        uuid course_id PK, FK
        uuid student_id PK, FK
        timestamptz enrolled_at
    }

    groups {
        uuid id PK
        uuid course_id FK
        varchar name
        uuid leader_id FK
        timestamptz created_at
    }

    group_members {
        uuid group_id PK, FK
        uuid course_id FK
        uuid student_id PK, FK
        timestamptz joined_at
    }

    assignments {
        uuid id PK
        uuid course_id FK
        varchar title
        text description
        timestamptz deadline
        varchar submission_type
        text submission_link
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    submissions {
        uuid id PK
        uuid assignment_id FK
        uuid student_id FK
        uuid group_id FK
        varchar status
        uuid submitted_by FK
        timestamptz submitted_at
        uuid acknowledged_by FK
        timestamptz acknowledged_at
    }
```

### Shared Group Acknowledgment Mechanism
In `submissions`, each row points either to a single `student_id` (individual) or a `group_id` (group) via the XOR constraint: `CHECK ((student_id IS NULL) <> (group_id IS NULL))`.
For group assignments, any member can create the initial record with status `'submitted'`. Acknowledgment requires acquiring an exclusive row lock (`SELECT ... FOR UPDATE`) and verifying `group.leader_id === req.user.id`. The resulting `'acknowledged'` record is tied to `group_id`, so any member fetching `/api/assignments/:id` views the shared acknowledgment status simultaneously.

---

## 7. API Summary

Refer to [API.md](API.md) for full endpoint specifications, request bodies, and JSON responses.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register student or professor |
| `POST` | `/api/auth/login` | Public | Authenticate user & receive JWT |
| `GET` | `/api/auth/me` | Authenticated | Fetch current profile |
| `GET` | `/api/courses` | Authenticated | List enrolled or taught courses |
| `POST` | `/api/courses` | Professor | Create course |
| `GET` | `/api/courses/:id` | Enrolled/Prof | Course details |
| `PATCH` | `/api/courses/:id` | Professor | Update course details |
| `DELETE` | `/api/courses/:id` | Professor | Delete course & cascade |
| `GET` | `/api/courses/:id/students` | Professor | List enrolled students |
| `POST` | `/api/courses/:id/enroll` | Professor | Batch enroll students |
| `DELETE` | `/api/courses/:id/students/:studentId` | Professor | Unenroll student |
| `GET` | `/api/courses/:id/analytics` | Professor | Course analytics breakdown |
| `GET` | `/api/courses/:courseId/assignments` | Enrolled/Prof | Course assignments list |
| `POST` | `/api/courses/:courseId/assignments` | Professor | Create assignment |
| `GET` | `/api/assignments/:id` | Enrolled/Prof | Assignment details & status |
| `PATCH` | `/api/assignments/:id` | Professor | Update assignment |
| `DELETE` | `/api/assignments/:id` | Professor | Delete assignment |
| `GET` | `/api/assignments/:id/submissions` | Professor | Submissions with filter & search |
| `POST` | `/api/assignments/:id/submit` | Student | Submit assignment (individual or group) |
| `POST` | `/api/assignments/:id/acknowledge` | Student/Leader | Acknowledge submission (Leader-only for groups) |
| `DELETE` | `/api/assignments/:id/submit` | Student/Leader | Undo submitted assignment |
| `GET` | `/api/courses/:courseId/groups/mine` | Student | Current student's group |
| `GET` | `/api/courses/:courseId/groups` | Professor | List course groups |
| `POST` | `/api/courses/:courseId/groups` | Student | Create course group |
| `POST` | `/api/groups/:id/members` | Leader | Add member to group |
| `DELETE` | `/api/groups/:id/members/:studentId` | Leader/Member | Remove member or leave group |
| `PATCH` | `/api/groups/:id/leader` | Leader | Transfer group leadership |

---

## 8. Project Structure & Component Architecture

The frontend and backend are separate apps in their own folders.

```
.
├── backend/                      Node.js + Express API
│   ├── src/
│   │   ├── server.js             Checks env vars, runs migrations, starts the server
│   │   ├── app.js                Express app: security middleware, CORS, routes, error handler
│   │   ├── db/
│   │   │   ├── schema.sql        All tables, constraints and indexes (idempotent)
│   │   │   ├── migrate.js        Runs schema.sql on startup
│   │   │   ├── pool.js           PostgreSQL connection pool
│   │   │   ├── access.js         Shared access checks (enrolled? owns course? student's group)
│   │   │   └── seed.js           Demo data: 2 professors, 12 students, 4 courses, groups, assignments
│   │   ├── middleware/
│   │   │   ├── auth.js           requireAuth (verifies JWT), requireRole
│   │   │   └── validate.js       zod body validation, UUID parameter checks
│   │   ├── routes/
│   │   │   ├── auth.js           Register, login (returns redirectTo), current user
│   │   │   ├── courses.js        Course CRUD, enrollment, analytics
│   │   │   ├── assignments.js    Assignment CRUD, submissions list, submit / acknowledge / undo
│   │   │   └── groups.js         Course groups, members, leadership transfer
│   │   └── utils/
│   │       ├── http.js           HttpError, asyncHandler
│   │       └── security.js       Constant-time invite code comparison
│   ├── scripts/
│   │   ├── reset-db.js           Drop all tables, recreate and reseed
│   │   └── smoke-test.js         End-to-end API checks against a running server
│   ├── tests/                    Unit tests (node:test)
│   └── Dockerfile
│
├── frontend/                     React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── main.jsx              Entry point, wraps the app in an ErrorBoundary
│   │   ├── App.jsx               Routes, role-protected pages, page transitions
│   │   ├── index.css             Tailwind layers, animations, reduced-motion rules
│   │   ├── api/                  One module per resource, all through client.js
│   │   │   ├── client.js         fetch wrapper: JWT header, 401 handling, server wake-up banner
│   │   │   ├── auth.js · courses.js · assignments.js · groups.js
│   │   ├── context/
│   │   │   └── AuthContext.jsx   Logged-in user, login / logout, session restore
│   │   ├── components/
│   │   │   ├── AppShell.jsx      Sidebar, mobile drawer, top bar with breadcrumbs
│   │   │   ├── AuthLayout.jsx    Split-screen layout for login and register
│   │   │   ├── ProtectedRoute.jsx  Redirects by login state and role
│   │   │   ├── ErrorBoundary.jsx
│   │   │   └── ui/               Reusable UI kit (exported from ui/index.js)
│   │   │       ├── Button, Input, Textarea, Select, Alert
│   │   │       ├── Card, StatTile, Tabs, FilterChips, Avatar
│   │   │       ├── Badge (StatusBadge), TypeTag, Countdown
│   │   │       ├── ProgressBar, ProgressRing, StackedBar, AnimatedCheck
│   │   │       ├── Modal, ConfirmDialog
│   │   │       └── Skeleton, Spinner, EmptyState, LoadErrorState, WakeupBanner
│   │   ├── constants/
│   │   │   └── status.js         Status labels, icons and colours; course colours
│   │   ├── pages/
│   │   │   ├── Login.jsx · Register.jsx · NotFound.jsx
│   │   │   ├── StudentDashboard.jsx        Course grid, stats, upcoming deadlines
│   │   │   ├── StudentCoursePage.jsx       Course assignments + My Group tab
│   │   │   ├── StudentAssignmentPage.jsx   Progress, timeline, submit / acknowledge
│   │   │   ├── ProfessorDashboard.jsx      Courses taught, stats, chart
│   │   │   ├── ProfessorCoursePage.jsx     Assignments, students, groups, analytics tabs
│   │   │   └── AssignmentSubmissionsPage.jsx  Status filters, search, CSV export
│   │   └── utils/
│   │       ├── date.js           Date formatting and local date/time form helpers
│   │       └── session.js        Where the login is stored ("Remember me")
│   ├── tailwind.config.js        Design tokens: colours, fonts, radius, shadows, animations
│   ├── vercel.json               Sends every route to index.html
│   └── Dockerfile · nginx.conf
│
├── docker-compose.yml            PostgreSQL + backend + frontend for local use
├── render.yaml                   Render blueprint for the backend
├── API.md                        Full API reference
└── docs/screenshots/             Screenshots used in this README
```

**How a request flows:** a page calls a module in `src/api/` → `client.js` adds the JWT and sends it → the backend route checks the token (`middleware/auth.js`), validates the body (`middleware/validate.js`) and checks access (`db/access.js`) → it runs parameterised SQL → the JSON response updates the page.

### Component diagram

```mermaid
graph TD
    App[App.jsx] --> AuthProvider[AuthProvider]
    App --> Shell[AppShell]
    App --> AuthLayout[AuthLayout]

    AuthLayout --> Login[Login.jsx]
    AuthLayout --> Register[Register.jsx]

    Shell --> StudentDash[StudentDashboard.jsx]
    Shell --> StudentCourse[StudentCoursePage.jsx]
    Shell --> StudentAssign[StudentAssignmentPage.jsx]
    Shell --> ProfDash[ProfessorDashboard.jsx]
    Shell --> ProfCourse[ProfessorCoursePage.jsx]
    Shell --> ProfSubs[AssignmentSubmissionsPage.jsx]

    StudentDash --> UIComponents[UI Kit Components]
    StudentCourse --> UIComponents
    StudentAssign --> UIComponents
    ProfDash --> UIComponents
    ProfCourse --> UIComponents
    ProfSubs --> UIComponents

    UIComponents --> ProgressRing[ProgressRing]
    UIComponents --> StackedBar[StackedBar]
    UIComponents --> StatTile[StatTile]
    UIComponents --> Countdown[Countdown]
    UIComponents --> StatusBadge[StatusBadge]
    UIComponents --> AnimatedCheck[AnimatedCheck]
    UIComponents --> Modal[Modal / ConfirmDialog]

    StudentDash --> ApiCourses[coursesApi]
    StudentAssign --> ApiAssignments[assignmentsApi]
    StudentCourse --> ApiGroups[groupsApi]
    Login --> ApiAuth[authApi]

    ApiCourses --> BackendRoutes[Backend REST API /api/*]
    ApiAssignments --> BackendRoutes
    ApiGroups --> BackendRoutes
    ApiAuth --> BackendRoutes
```

---

## 9. Screenshots

The UI flow in order: signing in, the student's side, an assignment as an individual and as a group member, then the professor's side.

**1. Login:** split-screen layout, inline validation and one-click demo accounts

![Login](docs/screenshots/login.png)

**2. Register:** student / professor toggle, password strength meter and live checklist

![Register](docs/screenshots/register.png)

**3. Student dashboard:** enrolled courses in a responsive grid, each with its progress bar and next deadline; stats and upcoming deadlines

![Student dashboard](docs/screenshots/student-dashboard.png)

**4. Course page:** course progress ring, status filters, and assignment cards showing Individual/Group, the Leader badge and each status

![Course page](docs/screenshots/student-course.png)

**5. Assignment page:** title, description, deadline countdown and submission type; progress bar and timeline (step 2 of 3 done); the acknowledge button

![Assignment page awaiting acknowledgment](docs/screenshots/assignment-page.png)

**6. Group assignment, seen by a member:** the group leader (Aarav) acknowledged it, and the acknowledgment is shown to every member of the group: the timeline is complete and all three members are marked Acknowledged

![Group assignment acknowledged by the leader, seen by a member](docs/screenshots/assignment-member.png)

**7. Professor dashboard:** courses taught with student counts and a submission status breakdown per course; acknowledgment rate chart

![Professor dashboard](docs/screenshots/professor-dashboard.png)

**8. Professor course page:** every assignment with its acknowledgment ring and status counts; create, edit and delete

![Professor course page](docs/screenshots/professor-course.png)

**9. Submissions:** status tiles that filter the table, search, CSV export, and who submitted or acknowledged each one and when

![Assignment submissions](docs/screenshots/submissions.png)

---

## 10. Round 1 → Round 2: What Changed

| Aspect | Round 1 | Round 2 |
|---|---|---|
| **Role Naming** | `admin` | `professor` throughout database, API routes, middleware, and frontend |
| **Course Layer** | No course concept; global assignments | Added `courses` & `course_enrollments`; all assignments & groups belong to a course |
| **Groups Scope** | Global groups across the entire app | Per-course groups; students can form distinct teams in different courses |
| **Submission Types** | Group-only submissions | Choice between `individual` and `group` submissions per assignment |
| **Acknowledgment Flow** | Any group member could confirm | **Strictly Leader-Only:** Only the group leader can acknowledge group work; enforced via database row locks |
| **Member UX** | Disabled confirmation buttons | Explanatory banner showing who the leader is, with automatic 15-second live refresh |
| **Design System** | Monolithic `ui.jsx` | Modular UI kit in `src/components/ui/`, Plus Jakarta Sans typography, and tokenized palette |
| **Professor Features** | Basic student list | Multi-course analytics, dynamic Recharts visualization, search with debounce, CSV export |
| **Invite Codes** | `ADMIN_INVITE_CODE` | `PROFESSOR_INVITE_CODE` with safe constant-time cryptographic verification |

---

## 11. Deployment

| Part | Platform | Config in this repo |
|---|---|---|
| Database | Neon (PostgreSQL) | Tables are created automatically when the backend starts |
| Backend | Render (Docker, free plan) | `render.yaml`, `backend/Dockerfile` |
| Frontend | Vercel (Vite) | `frontend/vercel.json` (sends every route to `index.html` so page refreshes work) |

Steps:

1. **Neon:** create a project and copy its connection string. It must end with `?sslmode=require`.
2. **Load the demo data** from your machine into Neon (this also creates the tables):
   ```bash
   cd backend
   DATABASE_URL="<neon connection string>" npm run db:reset
   ```
3. **Render:** create a service from `render.yaml` (New → Blueprint), then set `DATABASE_URL` (Neon string) and `CORS_ORIGIN` (the Vercel URL, added after step 4). `JWT_SECRET` is generated automatically and `PROFESSOR_INVITE_CODE` is preset. Check `<render url>/health` returns `{"status":"ok"}`.
4. **Vercel:** import the repository, set **Root Directory** to `frontend`, and add the environment variable `VITE_API_URL` = the Render URL (no trailing slash).
5. Put the Vercel URL into Render's `CORS_ORIGIN` (no trailing slash) and redeploy the backend.
6. Log in with a demo account on the live site to confirm everything is connected.
