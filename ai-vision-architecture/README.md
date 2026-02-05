# Event Photography Management System – README

## Objective
Build a **role-based Event Photography Management System** that clusters photographs using facial recognition, allows controlled training, and enables attendees to securely view and download only their photos.

This system must be **folder-driven**, not file-driven.

---

## Core Architectural Rules

- **Folders > Files**
  - All uploads and processing must operate on **folders** (event/session based).
  - No single-image upload flows anywhere in the system.

- **Roles**
  - Admin
  - Photographer
  - Event Manager
  - Event Attendee

Each role has a distinct UI, permissions, and data scope.

---

## Landing / Admin Entry Page

### Hero Section
- Photo Clustering Hero Section (visual placeholder acceptable).

### Login CTAs (below Hero)
1. Photographer Login
2. Event Manager Login
3. Event Attendee Login

UI structure and interaction must be similar to:
https://digitalnexusai.com/trainings/full-stack/admin/course-view.php?id=1

(Structure only. Do not copy content.)

---

## Admin / Event Manager Panel

### Training Control (Replaces “Edit Course”)

Rename **Edit Course** → **Train**

Training Lock:
- Toggle: **Photographs cannot be uploaded anymore** → Yes / No

When set to **Yes**:
- Training starts immediately
- Display message:
  “Training has started. You will be notified once it’s done.”

### Sessions
- Rename **Sessions** → **Photos**
- Each session represents a photo batch / folder

### Training Analytics Dashboard
Display real metrics:
- Total photographs processed
- Total faces detected
- Total unique identities
- Training completion status
- Last training timestamp

If data is unavailable, show `—`.

---

## Photographer Flow

- Can upload photo **folders only**
- Upload disabled once training is locked
- No access to attendee data or analytics

---

## Attendee Flow

### Authentication State
- Attendee is already logged in
- Display greeting:
  “Welcome, <Attendee Name>”

### Profile Section
- Profile picture (used for face matching)
- Event details:
  - Event name
  - Event date
  - Location (optional)

### View My Photos

Button: **View My Photos**

On click, display message:
“There are **X photos of you** out of **XXX total event photos**.”

Below:
- Grid of photo thumbnails (matched photos only)
- Lazy loading preferred

### Download

Button: **Download My Photos**
- Downloads all matched photos as a **.zip**
- Zip generated server-side

---

## Multiple Attendees

- Logging in as Attendee 2:
  - Shows only Attendee 2’s photos
  - No cross-user visibility
- Same UI, same flow, isolated data

---

## Non‑Negotiables

- No photo upload after training starts
- No attendee can see another attendee’s photos
- Facial matching is read-only post training
- Must scale for large photo sets

---

## Technical Expectations

- Role-aware backend APIs
- Folder-based ingestion pipeline
- Face embeddings stored per event
- Secure, performant zip generation

---

## Final Note

This is not a gallery.
It is a **privacy-first, ML-powered photo distribution system**.

Build it like it will be audited.
Because it will.
