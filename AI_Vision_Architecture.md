# AI Vision Systems – Frontend Reference Webpage

## Purpose

Build a **simple, clean, frontend-only React webpage** that visually explains and documents three AI Vision systems:

1. AI-based Safety Compliance & PPE Detection
2. Event Face Clustering & Grouping
3. Face Recognition–Based Attendance System

This page is **informational, architectural, and educational**.
No backend. No APIs. No real inference.
Just clarity, credibility, and calm confidence.

Target audience:
- Product managers
- Engineers
- Clients
- Investors
- Technical decision-makers

Tone:
Minimal. Secure. Trustworthy. Modern.

---

## Tech Stack

- React (Vite or CRA)
- Pure frontend
- CSS Modules or Tailwind CSS
- No Next.js
- No backend calls
- No mock APIs

---

## Design Guidelines

- Color palette:
  - Background: Soft off-white / light gray (#F7F8FA)
  - Primary: Deep blue / slate (#2E3A59)
  - Accent: Muted teal or cyan (#4FB6C2)
  - Warnings: Amber / soft red (used sparingly)

- Typography:
  - Headings: Inter / SF Pro / Poppins
  - Body: Inter / system-ui
  - Plenty of white space

- Layout:
  - Card-based sections
  - Rounded corners (8–12px)
  - Subtle shadows
  - Icons preferred over images

- Aesthetic:
  - Calm, enterprise-grade
  - No gradients shouting for attention
  - Feels like “secure AI infrastructure”, not a marketing landing page

---

## Page Structure

### 1. Hero Section

**Title:**
AI Vision Architecture Overview

**Subtitle:**
Secure, privacy-aware computer vision systems for real-world applications

**Description:**
This page explains how modern AI vision systems are architected using modular inference pipelines, secure processing boundaries, and privacy-first data handling.

---

### 2. System 1 – Safety Compliance & PPE Detection

#### Use Case
Monitor industrial environments to ensure workers follow safety rules like wearing helmets, masks, gloves, and safety vests.

#### Core AI Components

- **Person Detection**
  - Detects human presence in video frames
  - Common models:
    - YOLOv8
    - EfficientDet
    - Faster R-CNN

- **PPE Object Detection**
  - Detects safety gear such as helmets, masks, gloves, and safety vests

- **Rule Inference Engine**
  - Applies business logic (person + missing PPE → violation)

- **Inference Service**
  - Orchestrates model execution

#### Data & Privacy

- Only detection metadata is stored
- No raw images retained

---

### 3. System 2 – Event Face Clustering & Grouping

#### Use Case
Group photos from events by identifying and clustering similar faces without identifying individuals.

#### Core AI Components

- Face Detection
- Face Alignment
- Face Embedding
- Face Clustering

#### Data & Privacy

- Only embeddings are stored
- No raw images retained

---

### 4. System 3 – Face Recognition–Based Attendance

#### Use Case
Automatically mark attendance when known individuals pass through a camera.

#### Core AI Components

- Face Detection
- Face Alignment
- Face Embedding
- Face Matching

#### Data & Privacy

- Embeddings stored, not raw faces
- Attendance is metadata only

---

## Final Note

Build it clean. Build it sharp. Build it honest.
