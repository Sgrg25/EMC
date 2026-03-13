# Testing Plan — AI Vision Architecture (Photo Clustering Platform)

> **Base URLs:**
> - **General API:** `https://api.digitalnexusai.com`
> - **AI Processing API:** `https://aiapi.digitalnexusai.com`
> - **Frontend:** `https://digitalnexusai.com` (or local `http://localhost:5173`)
> - **S3 Uploads:** `https://photo-cluster-frontend.s3.ap-south-1.amazonaws.com`
> - **CloudFront CDN:** `https://dn1aj8426jdep.cloudfront.net`

---

## Table of Contents

1. [System Health & Infrastructure](#1-system-health--infrastructure)
2. [Authentication & Authorization](#2-authentication--authorization)
3. [Event Management](#3-event-management)
4. [Attendee Registration & Face Capture](#4-attendee-registration--face-capture)
5. [Attendee Login & Dashboard](#5-attendee-login--dashboard)
6. [Photo Upload (Organizer & Photographer)](#6-photo-upload-organizer--photographer)
7. [AI Processing & Clustering](#7-ai-processing--clustering)
8. [Cluster Viewer & Photo Browsing](#8-cluster-viewer--photo-browsing)
9. [Collage Editor](#9-collage-editor)
10. [Flipbook Manager](#10-flipbook-manager)
11. [Organizer Dashboard](#11-organizer-dashboard)
12. [Photographer Dashboard](#12-photographer-dashboard)
13. [Team & Photographer Management](#13-team--photographer-management)
14. [QR Code & Invitations](#14-qr-code--invitations)
15. [Downloads & Exports](#15-downloads--exports)
16. [Email Notifications](#16-email-notifications)
17. [Responsive Design & Cross-Browser](#17-responsive-design--cross-browser)
18. [Performance & Load Testing](#18-performance--load-testing)
19. [Security Testing](#19-security-testing)

---

## 1. System Health & Infrastructure

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 1.1 | General API health check | Send `GET /` | Returns `200 OK` with status message | `GET https://api.digitalnexusai.com/` |
| 1.2 | AI API health check | Send `GET /` | Returns `200 OK` | `GET https://aiapi.digitalnexusai.com/` |
| 1.3 | S3 bucket accessibility | Attempt to load a known S3 image URL | Image loads correctly, no CORS errors | `GET https://photo-cluster-frontend.s3.ap-south-1.amazonaws.com/<path>` |
| 1.4 | CloudFront CDN delivery | Load a photo URL through CloudFront | Photo loads with low latency, correct cache headers | `GET https://dn1aj8426jdep.cloudfront.net/<path>` |
| 1.5 | Database connectivity | Call any API endpoint that reads from DB (e.g., get events) | Returns valid data, no timeout or connection errors | `GET https://api.digitalnexusai.com/events/` |

---

## 2. Authentication & Authorization

### 2.1 Organizer Registration

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 2.1.1 | Register with valid data | Fill name, organization, email, password and submit | Account created, user redirected to login | `POST https://api.digitalnexusai.com/auth/register` |
| 2.1.2 | Register with existing email | Submit registration with an email already in use | Error message: "Email already registered" | `POST https://api.digitalnexusai.com/auth/register` |
| 2.1.3 | Register with empty fields | Leave required fields empty and submit | Client-side validation prevents submission | — |
| 2.1.4 | Register with invalid email format | Enter "notanemail" in the email field | Validation error shown | — |
| 2.1.5 | Register with weak password | Enter a very short password | Error or warning shown | — |

### 2.2 Organizer Login

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 2.2.1 | Login with valid credentials | Enter email + password, submit | User authenticated, redirected to dashboard, `organizer_user` set in localStorage | `POST https://api.digitalnexusai.com/auth/login` |
| 2.2.2 | Login with incorrect password | Enter valid email but wrong password | Error: "Invalid credentials" | `POST https://api.digitalnexusai.com/auth/login` |
| 2.2.3 | Login with unregistered email | Enter email that doesn't exist | Error: "User not found" | `POST https://api.digitalnexusai.com/auth/login` |

### 2.3 Photographer Registration & Login

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 2.3.1 | Register photographer | Fill name, email, password, submit on photographer registration page | Account created with role "photographer" | `POST https://api.digitalnexusai.com/auth/register` (with `role=photographer`) |
| 2.3.2 | Login as photographer | Enter photographer email + password | Authenticated, redirected to photographer dashboard | `POST https://api.digitalnexusai.com/auth/login` |

### 2.4 OTP Verification (Attendee Email)

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 2.4.1 | Send OTP to valid email | Enter email on attendee registration, click "Send OTP" | OTP email received, success toast shown | `POST https://api.digitalnexusai.com/auth/send-otp` |
| 2.4.2 | Verify OTP with correct code | Enter 6-digit OTP received via email | "Email Verified" badge shown, `Continue to Biometrics` enabled | `POST https://api.digitalnexusai.com/auth/verify-otp` |
| 2.4.3 | Verify OTP with incorrect code | Enter wrong OTP | Error: "Invalid OTP" | `POST https://api.digitalnexusai.com/auth/verify-otp` |
| 2.4.4 | Resend OTP | Click "Resend" after initial OTP sent | New OTP email sent | `POST https://api.digitalnexusai.com/auth/send-otp` |

### 2.5 Attendee Login

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 2.5.1 | Login with email + OTP | Enter registered attendee email, request OTP, verify | Logged in, redirected to attendee dashboard | `POST https://api.digitalnexusai.com/auth/verify-attendee` |
| 2.5.2 | Login with face recognition | Click "Face Login", allow camera, capture face | Face recognized, matched to registered attendee, logged in | `POST https://api.digitalnexusai.com/attendees/recognize` |
| 2.5.3 | Face login with unregistered face | Capture a face that was never registered | Error: "No match found" or appropriate message | `POST https://api.digitalnexusai.com/attendees/recognize` |

---

## 3. Event Management

### 3.1 Create Event

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 3.1.1 | Create event with all fields | Fill event name, date, location, type, time, event size, photographer, submit | Event created, QR code generated, redirected to dashboard | `POST https://api.digitalnexusai.com/events/create` |
| 3.1.2 | Create event without required fields | Leave name or date blank | Validation error prevents submission | — |
| 3.1.3 | Create event with photographer assignment | Select a photographer during creation | Event created with photographer assigned | `POST https://api.digitalnexusai.com/events/create` |

### 3.2 View Events

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 3.2.1 | List all organizer events | Navigate to organizer events page | All events for logged-in organizer displayed | `GET https://api.digitalnexusai.com/organizer/events/{userId}` |
| 3.2.2 | View single event details | Click on an event from the list | Event details (name, date, location, stats) shown | `GET https://api.digitalnexusai.com/events/{eventId}` |

### 3.3 Event Status Management

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 3.3.1 | Update event status to "active" | Click "Activate" on a draft event | Status changes to "active" | `PUT https://api.digitalnexusai.com/events/{eventId}/status` |
| 3.3.2 | End event (set to "completed") | Click "End Event" | Event marked completed, no further uploads accepted | `PUT https://api.digitalnexusai.com/events/{eventId}/status` |

### 3.4 Delete Event

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 3.4.1 | Delete an existing event | Click delete, confirm in modal | Event removed from list and database | `DELETE https://api.digitalnexusai.com/events/{eventId}` |
| 3.4.2 | Attempt delete on active event | Try deleting an event with photos and attendees | Confirm warning shown; data cleaned up on confirm | `DELETE https://api.digitalnexusai.com/events/{eventId}` |

---

## 4. Attendee Registration & Face Capture

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 4.1 | Navigate to registration via QR scan | Scan event QR code (or open the registration URL with `eventId` param) | Registration page loads with event ID pre-filled and event name displayed | — |
| 4.2 | Fill Step 1 details | Enter name, email, verify email via OTP | Step 1 validated, "Continue to Biometrics" enabled | — |
| 4.3 | Consent checkboxes required | Attempt to proceed without checking consent boxes | Button disabled; toast message if attempted | — |
| 4.4 | Camera permission granted | Click "Continue to Biometrics", allow camera permission | Camera feed visible in centered container, 4 instruction icons visible ("Only 1 face", "No blur", "No Mask", "No spectacles") | — |
| 4.5 | Camera permission denied | Deny camera access in browser prompt | Error message: "Unable to access camera. Please check permissions." | — |
| 4.6 | Capture selfie | Click "Click" button when camera is active | Photo captured, preview shown with "Retake" and "Submit Photo" buttons | — |
| 4.7 | Retake selfie | Click "Retake" after capture | Camera reactivated, new photo can be captured | — |
| 4.8 | Submit registration | Click "Submit Photo" after capture | Registration successful, redirected to welcome page | `POST https://api.digitalnexusai.com/attendees/register-face` |
| 4.9 | Submit without selfie | Try to submit without capturing a photo | Error: "Please capture your biometric scan before submitting" | — |
| 4.10 | Duplicate email registration | Register with an email already used for this event | Appropriate error or update behavior | `POST https://api.digitalnexusai.com/attendees/register-face` |
| 4.11 | Direct scan mode | Open URL with `directScan=true` parameter | Skips Step 1, goes directly to camera capture | — |
| 4.12 | State persistence on page reload | Fill Step 1, reload the page | Form data restored from localStorage | — |

---

## 5. Attendee Login & Dashboard

### 5.1 Attendee Dashboard

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 5.1.1 | View matched photos | Login as attendee, navigate to dashboard | Photos matched to attendee's face are displayed | `GET https://api.digitalnexusai.com/attendees/{attendeeId}/photos?event_id={eventId}` |
| 5.1.2 | View attendee details | Dashboard loads with attendee info | Name, email, event info displayed correctly | `GET https://api.digitalnexusai.com/attendees/{attendeeId}` |
| 5.1.3 | No photos state | Login as attendee with no matched photos | "No photos found" message displayed | — |

### 5.2 Attendee Photo Upload

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 5.2.1 | Upload photos as attendee | Select photos via file picker, upload | Photos uploaded successfully with progress | `POST https://api.digitalnexusai.com/attendees/{attendeeId}/upload` |
| 5.2.2 | Upload invalid file types | Try uploading a .pdf or .doc | File rejected or filtered out | — |

---

## 6. Photo Upload (Organizer & Photographer)

### 6.1 Organizer Dashboard Upload

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 6.1.1 | Drag and drop photos | Drag image files onto the Upload Photos drop zone | Drop zone highlights, upload starts | `POST https://api.digitalnexusai.com/photos/upload-folder` |
| 6.1.2 | Click "Upload Photos" button | Click button, select multiple images | File picker opens, upload starts with progress | `POST https://api.digitalnexusai.com/photos/upload-folder` |
| 6.1.3 | Upload folder | Click "Upload Folder", select a folder | All images in folder uploaded, folder name auto-detected | `POST https://api.digitalnexusai.com/photos/upload-folder` |
| 6.1.4 | Upload progress tracking | Upload a batch of 50+ photos | Progress bar fills to 100%, file count updates | — |
| 6.1.5 | Upload invalid file types | Drop .txt, .pdf files | Files filtered out, toast: "No valid images" | — |
| 6.1.6 | Upload history display | Refresh page after uploading | Upload history table shows folder name, photo count, date, status | `GET https://api.digitalnexusai.com/events/{eventId}/uploads` |

### 6.2 Photographer Event Page Upload

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 6.2.1 | Upload folder from photographer page | Login as photographer, navigate to assigned event, upload folder | Photos uploaded, progress modal shown | `POST https://api.digitalnexusai.com/photos/upload-folder` |
| 6.2.2 | View upload history | Check Upload History table on photographer event page | All past uploads listed with status | `GET https://api.digitalnexusai.com/events/{eventId}/uploads` |
| 6.2.3 | View folder contents | Click on a folder in history | Photos inside folder displayed | `GET https://api.digitalnexusai.com/photos/folders/{folderName}/photos?event_id={eventId}` |
| 6.2.4 | Delete a folder | Click delete on a folder | Folder and all photos removed | `DELETE https://api.digitalnexusai.com/photos/folders/{folderName}?event_id={eventId}` |

### 6.3 Folder Management

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 6.3.1 | Get all folders for event | Hover over event or navigate to folder view | All upload folders listed | `GET https://api.digitalnexusai.com/photos/folders?event_id={eventId}` |

---

## 7. AI Processing & Clustering

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 7.1 | Start AI processing | Click "Identify People" on organizer dashboard | Training job queued, toast shown | `POST https://api.digitalnexusai.com/clustering/start` |
| 7.2 | Check training metrics | Navigate to dashboard after processing starts | Metrics (total photos, faces detected, clusters formed) displayed | `GET https://api.digitalnexusai.com/clustering/metrics?event_id={eventId}` |
| 7.3 | Check active training jobs | During processing, check active jobs | Active job listed with status | `GET https://api.digitalnexusai.com/clustering/active` |
| 7.4 | Processing with no photos | Start AI processing on event with 0 photos | Appropriate error: "No photos to process" | `POST https://api.digitalnexusai.com/clustering/start` |
| 7.5 | Processing completion | Wait for processing to finish | Status changes to "completed", clusters available | `GET https://api.digitalnexusai.com/clustering/metrics?event_id={eventId}` |
| 7.6 | Re-run processing | Start processing after already processed | New run starts, old data updated or appended | `POST https://api.digitalnexusai.com/clustering/start` |

---

## 8. Cluster Viewer & Photo Browsing

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 8.1 | View all clusters | Navigate to "View Groups" from dashboard | All face clusters displayed as cards with sample faces | `GET https://api.digitalnexusai.com/clustering/clusters/{eventId}` |
| 8.2 | View faces in a cluster | Click on a cluster card | All photos belonging to that cluster displayed | `GET https://api.digitalnexusai.com/clustering/clusters/{clusterId}/faces?limit=100&offset=0` |
| 8.3 | Rename a cluster | Click on cluster name, type new name, save | Cluster name updated | `PUT https://api.digitalnexusai.com/clustering/clusters/rename` |
| 8.4 | Pagination on large clusters | Cluster has 100+ photos | Pagination or infinite scroll loads correctly | `GET https://api.digitalnexusai.com/clustering/clusters/{clusterId}/faces?limit=100&offset=100` |
| 8.5 | Empty cluster handling | A cluster with 0 faces (edge case) | Appropriate empty state shown | — |

---

## 9. Collage Editor

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 9.1 | Open collage from cluster | Click "Collage" on a cluster | Collage editor opens, cluster photos loaded in left sidebar | — |
| 9.2 | Select/deselect photos | Click checkboxes on photos in sidebar | Only selected photos appear on the canvas | — |
| 9.3 | Apply predefined template | Click a template thumbnail (Classic Grid, Hero+Strip, etc.) | Photos arranged per template layout, text layers added | — |
| 9.4 | Photos do not stretch in templates | Apply template to photos of varying aspect ratios | Photos maintain aspect ratio via `object-fit: contain` logic | — |
| 9.5 | Free-form resize photos | Drag a transformer handle on a photo | Photo resizes freely without forced aspect ratio | — |
| 9.6 | Crop photo (Square, Portrait, Landscape) | Select a photo, click a crop shape button | Photo cropped to the chosen aspect ratio | — |
| 9.7 | Adjust generation gap | Move the gap slider | Photos reposition with the selected gap in grid layout | — |
| 9.8 | Export / Download collage | Click the export button | Collage saved as an image file | — |

---

## 10. Flipbook Manager

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 10.1 | Open flipbook from cluster | Click "Flipbook" action on a cluster | Flipbook viewer opens with cluster photos | — |
| 10.2 | Navigate pages | Click next/previous or swipe | Pages flip with animation | — |
| 10.3 | Portrait photo handling | A portrait photo is loaded into a landscape flipbook page | Photo fits correctly without cutting off faces (Smart Photo Fitting) | — |
| 10.4 | Export flipbook | Click export option | Flipbook exported (e.g., as PDF or image sequence) | — |

---

## 11. Organizer Dashboard

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 11.1 | Dashboard loads after login | Login as organizer | Dashboard displays with metrics, quick actions, upload section | Multiple APIs called on load |
| 11.2 | Metrics display | Dashboard loads for an event with data | Total Photos, Guests Identified, Processing Status displayed correctly | `GET https://api.digitalnexusai.com/clustering/metrics?event_id={eventId}` |
| 11.3 | Quick actions work | Click "Identify People", "View Groups" | Correct actions triggered (start training, navigate to clusters) | — |
| 11.4 | Upload Photos section | Verify the Upload Photos card is visible | Drag-drop zone, Upload Photos button, Upload Folder button, upload history displayed | — |
| 11.5 | Guest uploads card | Check Guest Uploads section | Recent attendee-uploaded photos listed | `GET https://api.digitalnexusai.com/events/{eventId}/uploads` |
| 11.6 | Event switching | Switch between events (if organizer has multiple) | Dashboard updates to reflect selected event's data | — |
| 11.7 | Event details sidebar | Check right sidebar | QR code, event date, location displayed correctly | — |

---

## 12. Photographer Dashboard

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 12.1 | View assigned events | Login as photographer | All assigned events listed | `GET https://api.digitalnexusai.com/photographer/events/{userId}` |
| 12.2 | Navigate to event page | Click on an assigned event | Photographer event page loads with upload tools | — |
| 12.3 | No assigned events | Login as photographer with no assignments | Empty state message shown | — |

---

## 13. Team & Photographer Management

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 13.1 | View assigned photographers | Click "Manage Team" on organizer dashboard | Assigned tab shows all photographers for this event | `GET https://api.digitalnexusai.com/organizer/photographers/{eventId}` |
| 13.2 | Assign existing photographer | Go to "Add Existing" tab, click "Assign" | Photographer added to event | `POST https://api.digitalnexusai.com/organizer/photographers/{eventId}/assign` |
| 13.3 | Create new photographer | Go to "Create New" tab, fill details, submit | New photographer account created and assigned | `POST https://api.digitalnexusai.com/auth/register` (role=photographer) + auto-assign |
| 13.4 | Remove photographer | Click trash icon on assigned photographer | Photographer removed from event | `DELETE https://api.digitalnexusai.com/organizer/photographers/{eventId}/remove/{photographerId}` |
| 13.5 | List all available photographers | Open "Add Existing" tab | All photographers not yet assigned to this event listed | `GET https://api.digitalnexusai.com/organizer/photographers` |

---

## 14. QR Code & Invitations

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 14.1 | QR code generation | Create a new event | QR code generated automatically and displayed in sidebar | — |
| 14.2 | QR code scanning | Scan QR from mobile device | Redirects to attendee registration page with event ID pre-filled | — |
| 14.3 | Share QR code modal | Click "Expand" on QR section | Full-size QR code displayed in modal | — |
| 14.4 | Send email invitations | Enter comma-separated emails in modal, click "Send Invitations" | Invitations sent successfully, toast confirmation | `POST https://api.digitalnexusai.com/auth/send-invitations` |
| 14.5 | Invalid emails in invitation | Enter malformed emails | Appropriate error or partial success message | `POST https://api.digitalnexusai.com/auth/send-invitations` |

---

## 15. Downloads & Exports

| # | Test Case | Steps | Expected Result | API Endpoint |
|---|-----------|-------|-----------------|--------------|
| 15.1 | Download attendee's photos as ZIP | Click download on attendee dashboard | ZIP file generated and downloaded | `POST https://api.digitalnexusai.com/attendees/photos/download-zip` |
| 15.2 | Download with no photos | Attempt download for attendee with 0 photos | Error: "No photos to download" or empty ZIP | `POST https://api.digitalnexusai.com/attendees/photos/download-zip` |
| 15.3 | Download from organizer dashboard | Click "Download" quick action | Event photos download initiated | — |

---

## 16. Email Notifications

| # | Test Case | Steps | Expected Result |
|---|-----------|-------|-----------------|
| 16.1 | Event creation email | Create a new event | Organizer receives event confirmation email |
| 16.2 | Attendee registration email | Register as attendee | Attendee receives welcome/confirmation email |
| 16.3 | Processing completion email | AI processing finishes | Organizer notified that clusters are ready |
| 16.4 | Attendee photo-ready notification | Attendee's photos are matched | Attendee receives notification that their photos are available |

---

## 17. Responsive Design & Cross-Browser

| # | Test Case | Steps | Expected Result |
|---|-----------|-------|-----------------|
| 17.1 | Mobile layout (< 768px) | Open pages on a mobile device or use Chrome DevTools mobile emulation | All pages render correctly, navigation works, no horizontal overflow |
| 17.2 | Tablet layout (768px–1024px) | View dashboard, registration, and cluster pages on tablet-sized viewport | Sidebar collapses or stacks, grids adapt |
| 17.3 | Desktop layout (> 1024px) | Standard desktop browser | Full 2-column dashboard layout, sidebars visible |
| 17.4 | Camera on mobile | Open registration selfie capture on iPhone/Android | Camera opens (front-facing), icons display in horizontal row layout |
| 17.5 | Chrome compatibility | Test all flows on Chrome | No issues |
| 17.6 | Safari compatibility | Test all flows on Safari (especially camera) | Camera and WebRTC features work |
| 17.7 | Firefox compatibility | Test all flows on Firefox | No issues |
| 17.8 | Edge compatibility | Test all flows on Edge | No issues |

---

## 18. Performance & Load Testing

| # | Test Case | Steps | Expected Result |
|---|-----------|-------|-----------------|
| 18.1 | Upload 500+ photos in one batch | Upload a folder containing 500+ images via the Upload Folder button | Upload completes without timeout, progress bar tracks accurately |
| 18.2 | Dashboard load time | Navigate to organizer dashboard with 1000+ photos in the event | Page loads within 3 seconds |
| 18.3 | Cluster viewer with 50+ clusters | Open cluster viewer for an event with many clusters | All clusters render, no lag |
| 18.4 | Concurrent uploads | Two photographers uploading simultaneously to the same event | Both uploads succeed, no data corruption |
| 18.5 | API rate limiting | Send 100+ rapid API requests | API responds gracefully (either handles all or returns 429) |
| 18.6 | Large image file upload | Upload a single 30MB+ image | Upload succeeds, server handles the large payload |

---

## 19. Security Testing

| # | Test Case | Steps | Expected Result |
|---|-----------|-------|-----------------|
| 19.1 | Access dashboard without login | Navigate directly to `/organizer-dashboard` without logging in | Redirected to login page or "Not authenticated" error |
| 19.2 | Access other organizer's events | Modify the user ID or event ID in the URL/API call | Access denied or no data returned |
| 19.3 | SQL injection in form fields | Enter SQL injection strings in event name, email, etc. | Input sanitized, no database errors |
| 19.4 | XSS in event name / attendee name | Enter `<script>alert('xss')</script>` as event name | Rendered as text, no script execution |
| 19.5 | File upload validation | Upload a `.exe` or `.php` file disguised as `.jpg` | File rejected by the server |
| 19.6 | CORS policy | Make API calls from a non-whitelisted origin | CORS error, request blocked |
| 19.7 | Rate limiting on OTP | Request 50 OTPs in rapid succession | Rate limited after threshold (e.g., 5 per minute) |
| 19.8 | Password storage verification | Check database (if access available) | Passwords stored as hashed values (bcrypt), not plain text |

---

## Test Environment Setup

### Prerequisites
1. **Node.js** v18+ installed
2. **Python** 3.10+ installed (for backend)
3. Access to AWS test environment (S3, SQS, EC2, Lambda)
4. Test email accounts for OTP verification
5. Mobile devices (iOS + Android) for camera and responsive testing
6. Multiple browser versions installed

### Test Data Requirements
- At least 3 test organizer accounts
- At least 2 test photographer accounts
- At least 5 test attendee registrations per event
- A folder with 100+ test images (various orientations, sizes)
- At least 2 test events with different configurations

### Running the Frontend Locally
```bash
cd frontend
npm install
npm run dev
# Opens at http://localhost:5173
```

### API Testing Tools
- **Postman** or **Insomnia** for API endpoint testing
- **Browser DevTools** → Network tab for verifying frontend API calls
- **Chrome DevTools** → Device toolbar for responsive testing
