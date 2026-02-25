# 📁 Project Structure — AI Vision Architecture (Event Management Company)

> Auto-generated on 2026-02-12. This document covers the full folder/file structure, line counts, file purposes, and hardcoded values.

---

## Table of Contents

- [Root Files](#root-files)
- [backend/ — Backend API & Services](#backend--backend-api--services)
- [src/ — React Frontend](#src--react-frontend)
- [db/ — Database Scripts & Schema](#db--database-scripts--schema)
- [face_recog/ — Standalone Face Recognition App](#face_recog--standalone-face-recognition-app)
- [Hardcoded Values Summary](#-hardcoded-values-summary)

---

## Root Files

| File | Lines | Purpose | Hardcoded? |
|------|------:|---------|-----------|
| `index.html` | 15 | Vite entry point HTML shell for the React SPA | — |
| `vite.config.js` | 8 | Vite configuration (React plugin) | — |
| `eslint.config.js` | 29 | ESLint configuration for JS/JSX linting rules | — |
| `package.json` | — | Dependencies & scripts for the React frontend | — |
| `start_photo_clustering.bat` | 57 | Windows batch script to start all backend servers (FastAPI + Node services) | ⚠️ Hardcoded paths |
| `start_photo_clustering.sh` | 57 | Linux/Mac equivalent startup script | ⚠️ Hardcoded paths |
| `start_react_apps.bat` | 22 | Batch script to start React dev servers | ⚠️ Hardcoded paths |
| `test-models.html` | 236 | Standalone HTML page for testing AI models in browser | ⚠️ `localhost` URLs |
| `check_clusters.py` | 107 | Utility to inspect face clusters in the database | ⚠️ DB config defaults |
| `check_photographers.py` | 37 | Utility to check photographer records in DB | ⚠️ DB config defaults |
| `check_training.py` | 71 | Utility to inspect training job status in DB | ⚠️ DB config defaults |
| `inspect_db_schema.py` | 29 | Utility to print database table schemas | ⚠️ DB config defaults |
| `list_dbs.py` | 11 | Utility to list all MySQL databases | ⚠️ DB config defaults |
| `rename_event_column.py` | 35 | Migration: rename an event column in the DB | ⚠️ DB config defaults |
| `test_training.py` | 113 | Test script for the training pipeline | ⚠️ DB config defaults |
| `visualize_clusters.py` | 229 | Generates cluster visualizations (PCA/t-SNE plots) from embeddings | ⚠️ DB config defaults |

### Root Documentation Files

| File | Lines | Purpose |
|------|------:|---------|
| `README.md` | 147 | Project overview, setup instructions, architecture description |
| `API_DOCUMENTATION.md` | 638 | Complete REST API reference for all endpoints |
| `DOCUMENTATION.md` | 46 | Short project summary documentation |
| `TECHNICAL_DOCUMENTATION.md` | 243 | Technical deep-dive: architecture, algorithms, data flow |
| `USER_GUIDE.md` | 188 | End-user guide for organizers, photographers, attendees |
| `PHOTO_CLUSTERING_README.md` | 146 | Photo clustering feature-specific documentation |
| `changed_files.txt` | 35 | Log of recently changed files |

### Root Directories (non-code)

| Directory | Purpose |
|-----------|---------|
| `banners/` | Event banner images used during event creation |
| `uploads/` | Uploaded event photos (organized by event_id/folder) |
| `downloads/` | Generated ZIP files for downloads |
| `embeddings/` | Stored face embedding files |
| `models/` | ML model weights (MTCNN, InceptionResNet, InsightFace) |
| `public/` | Static assets (`.htaccess`, `vite.svg`) |
| `docs/` | Additional docs — contains `photo_url_handling.md` (104 lines) |

---

## backend/ — Backend API & Services

### Core API & Routers

| File | Lines | Purpose |
|------|------:|---------|
| `main.py` | ~75 | **FastAPI app entry point.** Mounts all modular routers, configures CORS, serves static files. |
| `config.py` | ~50 | **Central Configuration.** Environment variables, paths, and constants. |
| `database.py` | ~215 | **Database Layer.** Connection pooling and query helpers. |
| `routers/auth.py` | ~80 | Authentication: Login, Registration, OTP handling. |
| `routers/events.py` | ~120 | Event management: creation, deletion, status updates. |
| `routers/photos.py` | ~100 | Photo management: uploads, folder listing. |
| `routers/clustering.py` | ~90 | Clustering & Training: start jobs, view metrics, manage clusters. |
| `routers/attendees.py` | ~130 | Attendee management: registration, face matching, downloads. |
| `routers/organizer.py` | ~90 | Organizer dashboard endpoints and photographer management. |
| `routers/photographer.py` | ~50 | Photographer specific endpoints (e.g., assigned events). |

### Services & ML Logic

| File | Lines | Purpose |
|------|------:|---------|
| `services/face_service.py` | ~110 | Core face ML logic (InsightFace, embeddings). |
| `services/training_service.py` | ~500+ | Training pipeline logic (Chinese Whispers, centroids). |
| `services/notification_service.py` | ~50 | Python bridge to Node.js email services. |
| `services/zip_service.py` | ~50 | Utilities for generating ZIP archives. |
| `model_manager.py` | ~210 | ML model downloader and device placement logic. |

### Email Notification Services (Node.js)

| File | Lines | Purpose |
|------|------:|---------|
| `mail_service.js` | 87 | OTP authentication emails. |
| `photographer_notification.js` | 116 | Photographer invitations. |
| `organizer_notification.js` | 143 | Upload completion notifications. |
| `invitation_service.js` | 142 | Event invitations with QR codes. |
| `completion_service.js` | 109 | Sends training/processing completion emails to organizers | ⚠️ Same SMTP config hardcoded |
| `attendee_notification.js` | 109 | Sends attendee notification emails (photos ready) | ⚠️ Same SMTP config hardcoded |

### Migration & Utility Scripts

| File | Lines | Purpose | Hardcoded? |
|------|------:|---------|-----------|
| `migrate_add_event_id.py` | 115 | Migration: adds `event_id` column to tables | ⚠️ DB config defaults |
| `migrate_events.py` | 53 | Migration: events table schema changes | ⚠️ DB config defaults |
| `update_events_banner.py` | 46 | Migration: adds banner fields to events table | ⚠️ DB config defaults |
| `update_events_qr.py` | 44 | Migration: adds QR code fields to events table | ⚠️ DB config defaults |
| `update_events_upload_complete.py` | 59 | Migration: adds upload completion tracking fields | ⚠️ DB config defaults |
| `update_users_schema.py` | 51 | Migration: updates users table schema | ⚠️ DB config defaults |
| `seed_demo_data.py` | 145 | Seeds database with demo/sample data | ⚠️ DB config, demo data values |
| `setup_photographer.py` | 39 | Creates a photographer user in the database | ⚠️ DB config defaults |
| `generate_demo_embeddings.py` | 123 | Generates fake face embeddings for demo purposes | ⚠️ DB config defaults |
| `generate_samples.py` | 170 | Generates sample face images for testing | — |
| `download_samples.py` | 141 | Downloads sample images from the internet | ⚠️ External URLs |
| `download_models.py` | 120 | Downloads ML model weights | ⚠️ Model download URLs |
| `decode_qr.py` | 34 | Decodes QR code images and prints content | — |
| `verify_qr.py` | 34 | Verifies QR code data against database records | ⚠️ DB config defaults |
| `fix_photographers.py` | 48 | Fixes photographer data issues in DB | ⚠️ DB config defaults |
| `list_routes.py` | 15 | Lists all registered FastAPI routes | — |

### Debug & Inspection Scripts

| File | Lines | Purpose |
|------|------:|---------|
| `debug_db.py` | 40 | Debug database connectivity |
| `debug_photographers.py` | 49 | Debug photographer records |
| `inspect_db.py` | 42 | Inspect database tables and data |
| `inspect_events.py` | 30 | Inspect events table |
| `inspect_latest_event.py` | 41 | Inspect the most recent event |
| `inspect_users.py` | 32 | Inspect users table |
| `check_event_photos.py` | 42 | Check photo records for an event |
| `check_statuses.py` | 7 | Quick status check utility |
| `check_users_data.py` | 33 | Check user data integrity |
| `list_events_db.py` | 33 | List all events from DB |

### Test Files

| File | Lines | Purpose |
|------|------:|---------|
| `test_create_event.py` | 32 | Test event creation endpoint |
| `test_cw_logic.py` | 99 | Test Chinese Whispers clustering logic |
| `test_db_import.py` | 29 | Test database import/connection |
| `test_endpoints.py` | 12 | Basic endpoint availability tests |
| `test_event_id_format.py` | 47 | Test event ID format validation |
| `test_face_detection.py` | 178 | Test face detection pipeline |
| `test_import.py` | 27 | Test Python imports |
| `test_upload.py` | 59 | Test photo upload functionality |

### Other fastapi/ Files

| File | Lines | Purpose |
|------|------:|---------|
| `requirements.txt` | 48 | Python dependencies list |
| `package.json` | — | Node.js dependencies for email services |
| `install_dependencies.bat` | 74 | Windows installer for Python + Node deps |
| `install_depd.sh` | 60 | Linux installer for dependencies |
| `start_api.bat` | 56 | Start FastAPI server (Windows) |
| `start_api.sh` | 41 | Start FastAPI server (Linux) |
| `start_all_apis.bat` | 15 | Start all API services (Windows) |
| `start_all_apis.sh` | 27 | Start all API services (Linux) |

---

## src/ — React Frontend

### Entry & Config

| File | Lines | Purpose | Hardcoded? |
|------|------:|---------|-----------|
| `App.jsx` | 128 | **Main React app.** Defines all routes (30+ routes), determines layout mode (landing vs. dashboard), controls Navbar visibility. | ✅ Routing + layout logic + navbar control | ⚠️ Hardcoded route path strings for layout logic |
| `main.jsx` | 33 | React entry point. Wraps App with `BrowserRouter` and `ToastProvider`. | — | — |

### CSS Files

| File | Lines | Purpose |
|------|------:|---------|
| `index.css` | 1024 | Base global styles, CSS variables, theme tokens |
| `styles.css` | 1910 | Extended global styles, component classes, responsive layouts |
| `custom-overrides.css` | 523 | Override styles for specific components |
| `landing.css` | 1668 | Landing page-specific styles, animations, gradients |
| `index.css.backup` | — | Backup of original index.css |

### src/services/

| File | Lines | Purpose | Hardcoded? |
|------|------:|---------|-----------|
| `api.js` | 481 | **Central API service layer.** All API calls grouped by domain: `eventAPI`, `attendeeAPI`, `photoAPI`, `trainingAPI`, `clusterAPI`, `dashboardAPI`, `organizerAPI`, `photographerAPI`, `authAPI`. | ✅ Multi-domain API aggregation | ⚠️ `API_BASE = 'https://events.digitalnexusai.com/api'` |

### src/utils/

| File | Lines | Purpose | Hardcoded? |
|------|------:|---------|-----------|
| `api.js` | 46 | Legacy API base URL export | ⚠️ `API_BASE_URL = 'https://events.digitalnexusai.com/api'` |
| `eventConstants.js` | 31 | Event type constants and banner mappings | ⚠️ Hardcoded event types and banner filenames |
| `eventService.js` | 61 | Event service utilities (banner selection by event type) | — |
| `photoClusteringApi.js` | 293 | Photo clustering-specific API calls (training, clusters, folders, uploads) | ⚠️ `API_BASE = 'https://events.digitalnexusai.com/api'` |

### src/context/

| File | Lines | Purpose |
|------|------:|---------|
| `ToastContext.jsx` | 50 | React context for toast notification system |

### src/data/

| File | Lines | Purpose | Hardcoded? |
|------|------:|---------|-----------|
| `aiModels.js` | 504 | Static AI model catalog data (names, descriptions, stats) | ⚠️ All model data is hardcoded |
| `featuredModels.js` | 171 | Featured model showcase data | ⚠️ All data is hardcoded |

### src/pages/ (26 files)

| File | Lines | Purpose | Multi-responsibility? | Hardcoded? |
|------|------:|---------|----------------------|-----------|
| `LandingPage.jsx` | 446 | Public landing page with hero, features, CTA sections | — | — |
| `HomePage.jsx` | 363 | Home page after login with model showcase | — | — |
| `EventLandingPage.jsx` | 268 | Public events listing and browsing page | — | — |
| `SingleEventLanding.jsx` | 372 | Individual event detail/registration landing page | — | ⚠️ Fallback `http://localhost:8001` |
| `EventRegistration.jsx` | 678 | **Event creation form.** Handles event details, photographer selection (checkboxes), event type, banner, date/time, data retention. Submits to backend. | ✅ Form + photographer multi-select + banner logic + API submission | ⚠️ `https://events.digitalnexusai.com/api` for QR/banner URLs |
| `OrganizerLogin.jsx` | 147 | Organizer login page | — | — |
| `OrganizerRegister.jsx` | 191 | Organizer registration page | — | — |
| `OrganizerEventsPage.jsx` | 467 | Organizer's event list view with status, stats, actions | ✅ Event listing + status management + navigation | — |
| `OrganizerDashboard.jsx` | 1156 | **Organizer's main dashboard.** Event stats, photo management, training controls, cluster viewing, QR code display, photographer management, download controls. | ✅ Very multi-responsibility (stats + photos + training + clusters + QR + photographers + downloads) | ⚠️ `API_BASE = 'https://events.digitalnexusai.com/api'` for QR images |
| `AttendeeLogin.jsx` | 323 | Attendee OTP-based login (email + OTP verification) | — | — |
| `AttendeeRegistration.jsx` | 500 | Attendee selfie registration with camera capture | ✅ Camera capture + form + selfie upload | — |
| `AttendeeDashboard.jsx` | 449 | Attendee's photo gallery with matched photos and download | ✅ Photo display + filtering + ZIP download | ⚠️ Fallback `https://events.digitalnexusai.com/api` |
| `PhotographerLogin.jsx` | 223 | Photographer login page | — | — |
| `PhotographerRegister.jsx` | 242 | Photographer registration page | — | — |
| `PhotographerDashboard.jsx` | 274 | Photographer's assigned events dashboard | — | — |
| `PhotographerEventPage.jsx` | 726 | **Photographer's event workspace.** Folder management, batch photo upload with progress, upload completion marking, folder deletion. | ✅ Upload + folder CRUD + progress tracking + completion notification | ⚠️ `https://events.digitalnexusai.com/api` for API calls |
| `AddPhotographer.jsx` | 232 | Admin page to add new photographers | — | — |
| `PhotoUpload.jsx` | 361 | Generic photo upload page with drag-and-drop | — | — |
| `PhotoClusteringPage.jsx` | 538 | Main photo clustering UI with training, clusters, analytics | ✅ Training controls + cluster grid + analytics | — |
| `Dashboard.jsx` | 305 | General-purpose dashboard with stats cards | — | — |
| `AttendancePage.jsx` | 389 | Live video attendance page with face detection | ✅ Camera feed + face detection + attendance marking | — |
| `FaceRecognitionPage.jsx` | 151 | Face recognition demo page | — | — |
| `ClusteringDemoPage.jsx` | 174 | Interactive clustering algorithm demo page | — | — |
| `ModelsPage.jsx` | 85 | AI models catalog page | — | — |
| `TestModels.jsx` | 50 | Test page for ML model loading | — | — |
| `PhotographerEventPage_modal.txt` | 153 | Text file — modal component code snippet (not active code) | — | — |

### src/components/ (14 top-level + 5 subdirectories)

#### Top-level Components

| File | Lines | Purpose |
|------|------:|---------|
| `Hero.jsx` | 166 | Hero section with animated text and visuals |
| `Home.jsx` | 255 | Home section with AI model cards and features |
| `LoginPopup.jsx` | 373 | Multi-role login modal (organizer, photographer, attendee) |
| `ModelGrid.jsx` | 213 | Grid display of AI model cards |
| `ModelShowcase.jsx` | 231 | Featured model showcase with animations |
| `ApiConnectivityTest.jsx` | 214 | API health-check component for debugging connectivity |
| `CameraFeed.jsx` | 87 | Camera feed component using `getUserMedia` |
| `CaptureController.jsx` | 101 | Camera capture button and controls |
| `FocusText.jsx` | 41 | Animated text focus effect |
| `ScrambleText.jsx` | 74 | Text scramble animation effect |
| `TypingText.jsx` | 53 | Typewriter text animation |
| `modelGrid.css` | 365 | Styles for ModelGrid component |
| `modelShowcase.css` | 467 | Styles for ModelShowcase component |
| `modelShowcaseImages.css` | 46 | Image styles for ModelShowcase |

#### src/components/layout/

| File | Lines | Purpose |
|------|------:|---------|
| `NavbarNew.jsx` | 301 | **Main navigation bar.** Role-aware nav links, login popup trigger, glassmorphism styling, scroll-based effects. |
| `Header.jsx` | 150 | Alt header component |
| `Footer.jsx` | 106 | Footer with links and branding |
| `Layout.jsx` | 50 | Layout wrapper with Navbar + main content |
| `Navbar.jsx` | 0 | Empty file (deprecated, replaced by NavbarNew) |

#### src/components/landing/

| File | Lines | Purpose |
|------|------:|---------|
| `GlobalParticles.jsx` | 166 | Animated particle effects background |
| `NeuralWeb.jsx` | 149 | Neural network web animation |
| `HeroBackground.jsx` | 100 | Hero section background effects |
| `MatrixRain.jsx` | 98 | Matrix-style rain animation |
| `CyberWaves.jsx` | 98 | Cyberpunk wave animation |

#### src/components/models/

| File | Lines | Purpose |
|------|------:|---------|
| `FaceDetection.jsx` | 310 | Face detection demo with bounding box drawing |
| `FaceRecognitionDemo.jsx` | 228 | Face recognition demo with name matching |
| `AttendanceSystem.jsx` | 342 | Attendance marking system demo |
| `PPEDetection.jsx` | 331 | PPE (Personal Protective Equipment) detection demo |
| `Demo.jsx` | 164 | General AI model demo component |

#### src/components/ui/

| File | Lines | Purpose |
|------|------:|---------|
| `AILoader.jsx` | 41 | AI-themed loading spinner |
| `AILoader.css` | 100 | Styles for AI loader |
| `AIToast.jsx` | 62 | Toast notification component |
| `AIToast.css` | 151 | Styles for toast notifications |
| `ConfirmationModal.jsx` | 73 | Reusable confirmation dialog |
| `ConfirmationModal.css` | 156 | Styles for confirmation modal |

#### src/components/photoClustering/ (33 files across subdirectories)

| File | Lines | Purpose |
|------|------:|---------|
| `PhotoClusteringHero.jsx` | 115 | Hero section for the photo clustering feature page |
| `index.js` | 25 | Barrel export file |
| `sampleData.js` | 100 | Sample/mock data for photo clustering UI demos |

**modals/**:

| File | Lines | Purpose |
|------|------:|---------|
| `ConfirmationModal.jsx` | 159 | Clustering-specific confirmation modal |
| `DeleteConfirmationModal.jsx` | 121 | Delete confirmation with warnings |
| `FolderPhotosModal.jsx` | 291 | Modal to browse photos in a folder |
| `FolderPhotosModal.css` | 338 | Styles for folder photos modal |
| `PhotoModal.jsx` | 51 | Full-screen photo preview modal |

**ui/**:

| File | Lines | Purpose |
|------|------:|---------|
| `ClusterGrid.jsx` | 393 | Grid layout of face clusters with thumbnails |
| `ClusterGrid.css` | 4 | Minimal cluster grid styles |
| `ClusterViewer.jsx` | 447 | Detailed cluster viewer with all matched faces |
| `ClusterViewer.css` | 489 | Styles for cluster viewer |
| `ClusterCard.jsx` | 256 | Individual cluster card component |
| `ClusterCard.css` | 217 | Styles for cluster card |
| `FaceThumbnail.jsx` | 191 | Face thumbnail with crop and fallback logic |
| `FaceThumbnail.css` | 95 | Styles for face thumbnail |
| `FolderList.jsx` | 167 | Folder listing for uploaded photo batches |
| `FolderList.css` | 225 | Styles for folder list |
| `PhotoBrowser.jsx` | 258 | Photo browser with grid and lightbox |
| `PhotoBrowser.css` | 203 | Styles for photo browser |
| `UploadSection.jsx` | 277 | Drag-and-drop upload section with progress |
| `UploadSection.css` | 247 | Styles for upload section |
| `TrainingAnalytics.jsx` | 214 | Training metrics and stats display |
| `TrainingControl.jsx` | 61 | Training start/stop controls |
| `ActiveTrainings.jsx` | 92 | Active training jobs display |
| `WelcomeCard.jsx` | 82 | Welcome card for new users |
| `CollageManager.jsx` | 298 | Photo collage generation UI |
| `CinematicManager.jsx` | 896 | Cinematic video-style photo slideshow player |
| `PhotoPlayer.jsx` | 901 | Full photo player with transitions and music |
| `constants.js` | 109 | Constants for cinematic/collage features |

**views/**:

| File | Lines | Purpose |
|------|------:|---------|
| `AdminView.jsx` | 152 | Admin view of photo clustering |
| `AttendeeView.jsx` | 179 | Attendee view of photo clustering |
| `PhotographerView.jsx` | 44 | Photographer view of photo clustering |

---

## db/ — Database Scripts & Schema

| File | Lines | Purpose | Hardcoded? |
|------|------:|---------|-----------|
| `schema.sql` | 241 | **Main database schema.** All table definitions: users, events, photos, clusters, faces, attendees, training_jobs, upload_jobs, event_photographers. | ⚠️ Default values for some fields |
| `schema.sql.bak` | — | Backup of schema | — |
| `create_all.sql` | 245 | Combined SQL to create all tables + indexes | — |
| `demo_ready.sql` | 259 | Full demo dataset SQL (sample events, users, photos) | ⚠️ All demo data hardcoded |
| `sample_data.sql` | 117 | Sample data for development | ⚠️ All sample data hardcoded |
| `insert_default_event.sql` | 26 | Inserts a default event record | ⚠️ Hardcoded event values |
| `create_upload_jobs_table.sql` | 25 | Creates the upload_jobs table | — |
| `db.js` | 174 | **Node.js database connection.** MySQL connection pool for Node email services. | ⚠️ DB config defaults (fallback to `localhost`, `root`, empty password) |
| `import-sample-data.js` | 89 | Node.js script to import sample data | ⚠️ DB config defaults |
| `create_database.py` | 101 | Python script to create the database | ⚠️ DB config defaults |
| `apply_schema.py` | 82 | Applies SQL schema to the database | ⚠️ DB config defaults |
| `setup_default_data.py` | 76 | Seeds default data into DB | ⚠️ DB config + default data values |
| `apply_schema.bat` | 34 | Windows batch for schema application | — |
| `setup_database.bat` | 63 | Full database setup batch script | — |
| `setup_db.bat` | 40 | Quick DB setup batch script | — |
| `setup_default_data.bat` | 33 | Batch for default data setup | — |

---

## face_recog/ — Standalone Face Recognition App

A separate Vite+React app for face recognition demos.

| File | Lines | Purpose |
|------|------:|---------|
| `index.html` | 15 | Vite entry HTML |
| `vite.config.js` | 8 | Vite config |
| `eslint.config.js` | 29 | ESLint config |
| `src/App.jsx` | 36 | App component with routing |
| `src/main.jsx` | 13 | React entry point |
| `src/index.css` | 3335 | Complete standalone CSS |
| `src/components/CameraFeed.jsx` | 87 | Camera feed component |
| `src/components/CaptureController.jsx` | 101 | Capture controls |
| `src/components/Hero.jsx` | 173 | Hero section |
| `src/components/Home.jsx` | 238 | Home component |
| `src/components/layout/Layout.jsx` | 50 | Layout wrapper |
| `src/components/layout/Sidebar.jsx` | 200 | Sidebar navigation |
| `src/components/models/AttendanceSystem.jsx` | 342 | Attendance demo |
| `src/components/models/Demo.jsx` | 90 | Demo component |
| `src/components/models/FaceDetection.jsx` | 310 | Face detection demo |
| `src/components/models/FaceRecognitionDemo.jsx` | 228 | Recognition demo |
| `src/components/models/PPEDetection.jsx` | 331 | PPE detection demo |
| `src/components/systems/FaceClustering.jsx` | 224 | Clustering demo |
| `src/components/systems/FaceRecognition.jsx` | 228 | Recognition system |
| `src/components/systems/SafetyCompliance.jsx` | 228 | Safety compliance demo |
| `src/pages/FaceRecognitionPage.jsx` | 141 | Face recognition page |
| `src/utils/api.js` | 20 | API utilities |
| `fastapi/face_api.py` | 116 | Lightweight face API for this sub-app |
| `fastapi/requirements.txt` | 13 | Python deps for sub-app |

---

## 🚨 Hardcoded Values Summary

### Critical — Security & Credentials

| Location | Value | Risk |
|----------|-------|------|
| `fastapi/face_api.py:4111-4112` | SMTP creds: `admissions@digitalnexusai.com` / `Nanite12#` | 🔴 **Password exposed in source code** |
| `fastapi/mail_service.js:13-21` | Same SMTP creds hardcoded | 🔴 **Password exposed** |
| `fastapi/photographer_notification.js:8-16` | Same SMTP creds hardcoded | 🔴 **Password exposed** |
| `fastapi/organizer_notification.js` | Same SMTP creds hardcoded | 🔴 **Password exposed** |
| `fastapi/invitation_service.js` | Same SMTP creds hardcoded | 🔴 **Password exposed** |
| `fastapi/completion_service.js` | Same SMTP creds hardcoded | 🔴 **Password exposed** |
| `fastapi/attendee_notification.js` | Same SMTP creds hardcoded | 🔴 **Password exposed** |

### High — API URLs (Breaks in Production)

| Location | Value | Impact |
|----------|-------|--------|
| `src/services/api.js:6` | `API_BASE = 'https://events.digitalnexusai.com/api'` | 🟠 All API calls fail in production |
| `src/utils/api.js:2` | `API_BASE_URL = 'https://events.digitalnexusai.com/api'` | 🟠 Same issue |
| `src/utils/photoClusteringApi.js` | `API_BASE = 'https://events.digitalnexusai.com/api'` | 🟠 Same issue |
| `src/pages/EventRegistration.jsx:168,175` | `apiUrl = 'https://events.digitalnexusai.com/api'` | 🟠 Inline hardcoded |
| `src/pages/PhotographerEventPage.jsx:167,277` | `https://events.digitalnexusai.com/api` in fetch calls | 🟠 Inline hardcoded |
| `src/pages/OrganizerDashboard.jsx:361` | `API_BASE = 'https://events.digitalnexusai.com/api'` | 🟠 Inline hardcoded |
| `src/pages/SingleEventLanding.jsx:59` | Fallback to `http://localhost:8001` | 🟠 Wrong port fallback |
| `fastapi/mail_service.js:48` | Portal link `https://events.digitalnexusai.com/ZAF/` | 🟠 Hardcoded dev URL in email |

### Medium — Configuration Defaults

| Location | Value | Note |
|----------|-------|------|
| `fastapi/database.py` | DB defaults: `localhost`, port `3306`, user `root`, db `digitalnexusai_emc_db` | Uses `.env` with fallbacks |
| `fastapi/main.py:56` | `allow_origins=["*"]` | CORS wide open |
| `fastapi/main.py:136` | `port=8000, host="0.0.0.0"` | Binds to all interfaces |
| `fastapi/face_api.py` | Clustering thresholds: `0.55`, `0.82`, `0.90` | Algorithm tuning params |
| `fastapi/face_api.py:4093` | OTP store `otp_store = {}` in-memory | Won't persist across restarts |
| `fastapi/model_manager.py` | Model download URLs from GitHub | External dependency |
| `src/data/aiModels.js` | All 500+ lines of model catalog data | Static content |

---

## 📊 Project Totals

| Metric | Count |
|--------|------:|
| **Total source files** | ~229 |
| **Total lines of code** (excl. CSS) | ~21,000+ |
| **Total CSS lines** | ~12,000+ |
| **Largest file** | `fastapi/face_api.py` — **5,298 lines** |
| **React pages** | 26 |
| **React components** | ~50 |
| **API endpoints** | 80+ |
| **Email services** | 6 Node.js files |
| **Database scripts** | 16 files |
| **Migration scripts** | 6 |
| **Test files** | 8 |
