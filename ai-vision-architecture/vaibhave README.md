# Vaibhave Detailed Project README

This document is a deep, code-aligned analysis of the current ai-vision-architecture repository and how to run, extend, and maintain it.

Scope date: March 16, 2026.

---

## 1. What This Project Is

This is a privacy-first, role-based event photo platform with AI face clustering.

Primary goals:
- Event organizers create and manage events.
- Photographers upload event folders of photos.
- AI processes photos into identities (clusters).
- Attendees register with face data and only see/download their own matched photos.

Core stack:
- Frontend: React + Vite
- General API: FastAPI (business workflows)
- AI API: FastAPI (face processing, clustering, SQS worker)
- Database: PostgreSQL + pgvector (runtime)
- Storage: S3/CloudFront plus local compatibility paths
- Queue: AWS SQS

Key orchestrator files:
- [docker-compose.yml](docker-compose.yml)
- [frontend/src/App.jsx](frontend/src/App.jsx)
- [backend/general_api/main.py](backend/general_api/main.py)
- [backend/ai_api/main.py](backend/ai_api/main.py)

---

## 2. Runtime Architecture

### 2.1 Services

1. Database service
- PostgreSQL 17 + pgvector image
- Bootstraps schema from [backend/commons/schema.sql](backend/commons/schema.sql)

2. General API (port 3001)
- Handles auth, events, uploads, attendee-facing business actions
- Routers under [backend/general_api/routers](backend/general_api/routers)

3. AI API (port 5001)
- Handles training pipeline, embeddings, clustering, matching
- Worker bootstrapped on startup via SQS

### 2.2 Frontend networking behavior

- Vite local proxy is configured in [frontend/vite.config.js](frontend/vite.config.js):
  - /api -> localhost:3001
  - /ai-api -> localhost:5001
- In practice, some frontend API code also uses production URLs directly in [frontend/src/services/api.js](frontend/src/services/api.js), so local/prod behavior is mixed.

---

## 3. Repository Layout (Practical)

Top-level intent:
- frontend: UI and route flows
- backend/general_api: business API
- backend/ai_api: AI processing API
- backend/commons: PostgreSQL schema and shared-style files
- db: SQL scripts and patches (contains mixed historical SQL, including MySQL-style files)
- docs: architecture and supporting docs

Important note:
- Runtime schema source in Docker uses [backend/commons/schema.sql](backend/commons/schema.sql).
- There is also a separate, MySQL-style schema in [db/schema.sql](db/schema.sql), which differs from runtime PostgreSQL schema.

---

## 4. Frontend Analysis

Main route map lives in [frontend/src/App.jsx](frontend/src/App.jsx).

Role-focused pages:
- Organizer: events, dashboard, clustering management
- Photographer: dashboard and event upload flow
- Attendee: registration/login/welcome/dashboard/upload

Cluster and attendee experience:
- Cluster grid/viewer integrated via:
  - [frontend/src/components/photoClustering/ui/ClusterGrid.jsx](frontend/src/components/photoClustering/ui/ClusterGrid.jsx)
  - [frontend/src/components/photoClustering/ui/ClusterViewer.jsx](frontend/src/components/photoClustering/ui/ClusterViewer.jsx)
- Attendee dashboard:
  - [frontend/src/pages/AttendeeDashboard.jsx](frontend/src/pages/AttendeeDashboard.jsx)

Media/premium features are present:
- Cinematic slideshow
- Collage
- Flipbook

Representative component:
- [frontend/src/components/photoClustering/ui/cinematic/CinematicManager.jsx](frontend/src/components/photoClustering/ui/cinematic/CinematicManager.jsx)

---

## 5. Backend Analysis

### 5.1 General API responsibilities

Main entry: [backend/general_api/main.py](backend/general_api/main.py)

Routers:
- [backend/general_api/routers/auth.py](backend/general_api/routers/auth.py)
- [backend/general_api/routers/events.py](backend/general_api/routers/events.py)
- [backend/general_api/routers/photos.py](backend/general_api/routers/photos.py)
- [backend/general_api/routers/attendees.py](backend/general_api/routers/attendees.py)
- [backend/general_api/routers/clustering.py](backend/general_api/routers/clustering.py)
- [backend/general_api/routers/organizer.py](backend/general_api/routers/organizer.py)
- [backend/general_api/routers/photographer.py](backend/general_api/routers/photographer.py)

Observed behavior:
- Handles event lifecycle and upload workflows.
- Starts training by inserting a training job and pushing message to SQS.
- Serves clustering data and ZIP endpoints.
- Includes startup migration checks in main app startup.

### 5.2 AI API responsibilities

Main entry: [backend/ai_api/main.py](backend/ai_api/main.py)

Core pipeline service:
- [backend/ai_api/services/training_service.py](backend/ai_api/services/training_service.py)

Observed behavior:
- Loads face models.
- Processes photos by event.
- Stores faces and clusters in DB.
- Matches attendees to clusters.
- Updates training and event status.
- Sends organizer/attendee notifications.
- Starts/stops SQS worker during app lifecycle.

---

## 6. Data and Storage Model

Runtime schema source:
- [backend/commons/schema.sql](backend/commons/schema.sql)

Core tables:
- users, roles, user_roles
- events, user_events, event_photographers
- photos, upload_jobs
- attendees
- people_clusters, faces
- training_jobs

Vector usage:
- attendees.face_embedding vector(512)
- faces.embedding vector(512)
- people_clusters.centroid vector(512)

Storage strategy:
- Active uploads are often S3-key based in photo rows (storage_type + file_path).
- Local static mounts still exist for compatibility.
- Example patch related to storage type: [db/patch_storage_type.sql](db/patch_storage_type.sql)

---

## 7. End-to-End Flows

### 7.1 Organizer flow

1. Login/register.
2. Create events and assign photographers.
3. Monitor uploads and training metrics.
4. Trigger training.
5. Share QR/links and review cluster outputs.

### 7.2 Photographer flow

1. Login.
2. Open assigned event.
3. Upload event folder(s).
4. Track upload history/status.

### 7.3 Attendee flow

1. Register/login (often event-linked).
2. Face embedding linked to event.
3. View only matched photos.
4. Download matched photos as ZIP.

---

## 8. Local Setup Guide

### 8.1 Recommended (Docker)

1. Ensure Docker Desktop is running.
2. From repo root:
- docker compose up --build
3. Services:
- DB: 5432
- General API: 3001
- AI API: 5001
4. Frontend:
- cd frontend
- npm install
- npm run dev

### 8.2 Manual (without Docker)

Backend dependencies:
- [backend/general_api/requirements.txt](backend/general_api/requirements.txt)
- [backend/ai_api/requirements.txt](backend/ai_api/requirements.txt)

Run APIs:
- General API: python -m uvicorn general_api.main:app --host 0.0.0.0 --port 3001
- AI API: python -m uvicorn ai_api.main:app --host 0.0.0.0 --port 5001

Or use helper script:
- [backend/start.sh](backend/start.sh)

---

## 9. Environment and Infra Expectations

Expected external dependencies:
- PostgreSQL with pgvector
- AWS S3 bucket
- AWS SQS queue
- Optional API Gateway/Lambda trigger path (training startup integration)
- SMTP/mail scripts for notifications

Common environment variables used across services:
- DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
- AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
- AWS_S3_BUCKET_NAME, AWS_SQS_QUEUE_URL
- FRONTEND_URL

---

## 10. Current Strengths

- Clear service split between business API and AI processing.
- Good foundational schema for event-photo-face-cluster workflows.
- pgvector integration for similarity matching.
- Rich frontend workflows for all roles.
- Queue-driven training path exists.

---

## 11. Current Gaps and Risks (Based on Code Review)

1. Schema source drift
- Runtime PostgreSQL schema and db SQL scripts are not fully unified.

2. Local vs production API base drift
- Frontend uses both proxied local APIs and hardcoded production-style endpoints.

3. Mixed path conventions
- Local filesystem and S3 key paths both exist across flows.

4. Module import consistency
- Some backend modules still use path mutations/legacy import patterns.

5. Operational complexity
- Notifications rely on external JS script execution from Python.

---

## 12. Suggested Next Improvements

1. Define a single authoritative schema/migration pipeline.
2. Standardize frontend API base handling by environment only.
3. Consolidate shared backend logic into one reusable package.
4. Centralize storage abstraction (local vs S3) behind one interface.
5. Add integration tests for role isolation and attendee photo privacy.

---

## 13. Quick Validation Commands

Frontend:
- npm run lint
- npm run build

Current frontend lint baseline after cleanup pass:
- errors: 0
- warnings: reduced from 179 to 81

---

## 14. Maintainer Notes

If you are onboarding a new developer, ask them to read in this order:
1. [docker-compose.yml](docker-compose.yml)
2. [frontend/src/App.jsx](frontend/src/App.jsx)
3. [backend/general_api/main.py](backend/general_api/main.py)
4. [backend/ai_api/main.py](backend/ai_api/main.py)
5. [backend/commons/schema.sql](backend/commons/schema.sql)

This gives the fastest accurate mental model of how the project behaves today.

---

## 15. Login Details (Verified From Current Code)

This section documents actual login behavior implemented right now.

### 15.1 Organizer login

Frontend page:
- [frontend/src/pages/OrganizerLogin.jsx](frontend/src/pages/OrganizerLogin.jsx)

API endpoint:
- POST /auth/login in [backend/general_api/routers/auth.py](backend/general_api/routers/auth.py)

Usable options:
1. Demo bypass account (frontend-only shortcut):
- Email: organizer@emc.com
- Password: any value (password is not validated for this one shortcut)

2. Real organizer account:
- Create via Organizer Register UI or POST /auth/register
- Login with the same email/password

Important note:
- The organizer login page has a hardcoded demo bypass for organizer@emc.com.

### 15.2 Photographer login

Frontend page:
- [frontend/src/pages/PhotographerLogin.jsx](frontend/src/pages/PhotographerLogin.jsx)

API endpoint used:
- POST /auth/login (same as organizer)

How to create photographer credentials:
1. Register from photographer register screen
- [frontend/src/pages/PhotographerRegister.jsx](frontend/src/pages/PhotographerRegister.jsx)
2. Or create from organizer-side add photographer flow
- [frontend/src/pages/AddPhotographer.jsx](frontend/src/pages/AddPhotographer.jsx)

Important role caveat in current backend:
- In [backend/general_api/routers/auth.py](backend/general_api/routers/auth.py), /auth/login explicitly allows only admin or organizer roles.
- If a user has explicit photographer role in user_roles, login may be denied.
- Many created users still work because register flow does not populate user_roles, and backend falls back to organizer when role is null.

### 15.3 Attendee login

Frontend page:
- [frontend/src/pages/AttendeeLogin.jsx](frontend/src/pages/AttendeeLogin.jsx)

API endpoints:
- POST /auth/verify-attendee
- POST /auth/send-otp
- POST /auth/verify-otp

Flow:
1. Enter attendee email (and optional eventId in URL query).
2. System first checks direct attendee verification.
3. If not found, OTP flow is used.

Dev/demo behavior:
- In [backend/general_api/routers/auth.py](backend/general_api/routers/auth.py), if email send fails, /auth/send-otp returns otp_hint in response (demo mode).

### 15.4 Session keys stored in browser

Current localStorage keys used by frontend:
- organizer_user
- photographer_user

Source examples:
- [frontend/src/pages/OrganizerLogin.jsx](frontend/src/pages/OrganizerLogin.jsx)
- [frontend/src/pages/PhotographerLogin.jsx](frontend/src/pages/PhotographerLogin.jsx)

### 15.5 SQL seed credentials caveat

There are legacy SQL files containing default usernames/password comments, for example:
- [db/create_all.sql](db/create_all.sql)

However:
1. Those files are MySQL-style and not the active Docker runtime schema.
2. Their seeded hashes are bcrypt-style, while current login code hashes input with SHA-256.
3. So those legacy seeded credentials are generally not valid for the current runtime path.

### 15.6 Quick test accounts recommendation

For predictable local testing, use:
1. Organizer demo login:
- organizer@emc.com (password can be anything)
2. Create a fresh photographer via register UI, then login with that email/password.
3. Create attendee through attendee registration, then login with attendee email and OTP flow.
