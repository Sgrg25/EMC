# Face Pipeline Analysis

Date: March 30, 2026

## What The Current `.pkl` Actually Is

The file [backend/models/face_chinese_whispers_model.pkl](/c:/photo-clustering/ai-vision-architecture/backend/models/face_chinese_whispers_model.pkl) is not a full face-recognition model trained from scratch.

It is a reference-identity embedding store used by [reference_face_service.py](/c:/photo-clustering/ai-vision-architecture/backend/ai_api/services/reference_face_service.py) to seed clustering with known people before the normal event-photo clustering flow runs.

That means accuracy depends on two separate things:

1. Face detection and quality filtering must reject junk detections before clustering.
2. The reference `.pkl` must be built from a real identity-labeled dataset with multiple photos per person.

## Deep Project Findings

### 1. The active clustering path is the AI API

The event-photo clustering pipeline runs through:

- [training_service.py](/c:/photo-clustering/ai-vision-architecture/backend/ai_api/services/training_service.py)
- [face_service.py](/c:/photo-clustering/ai-vision-architecture/backend/ai_api/services/face_service.py)
- [clustering_service.py](/c:/photo-clustering/ai-vision-architecture/backend/ai_api/services/clustering_service.py)

This is the path responsible for the helmet, cartoon, and blurry background-face problems you reported.

### 2. The current reference model is stale and the source folder is tiny

Audit of the current repo state showed:

- `backend/reference_faces` currently contains only `3` person folders with `2` images each.
- The existing `.pkl` is older/stale and does not contain the newer metadata fields like `names`, `backend`, or `embedding_dim`.
- The `.pkl` identity count does not cleanly match the current source folder, so it is not a reliable documented training artifact.

### 3. `UTKFace` is not suitable for this `.pkl`

The `UTKFace` dataset is labeled like:

- `age_gender_race_timestamp.jpg`

It does not provide stable identity folders such as:

- `person_a/image1.jpg`
- `person_a/image2.jpg`
- `person_b/image1.jpg`

Because of that, `UTKFace` can be useful for age/gender/race tasks, but not for building this project’s identity-reference `.pkl`.

If we tried to use `UTKFace` here, the system would learn one-image pseudo-identities instead of real repeated identities, which would hurt matching quality rather than improve it.

### 4. The false positives were coming from both detection and clustering policy

Before the fixes, the active pipeline had several permissive choices:

- detection confidence floor was low
- minimum face size was low
- blur threshold was low
- wide pose angles were accepted
- no relative face-size filter existed
- landmark geometry sanity checks were missing
- `dbscan_min_samples` was `1`, so every isolated detection could become its own person cluster

That last point is especially important: even a single bad helmet or cartoon detection could survive as a visible `Person_X` cluster.

### 5. There is still some code drift in the repo

There is a second face-service implementation under [backend/general_api/services/face_service.py](/c:/photo-clustering/ai-vision-architecture/backend/general_api/services/face_service.py).

The clustering fixes in this pass were applied to the active AI clustering path first. The duplicated service remains a maintenance risk and should eventually be unified or kept in sync.

## Changes Made

### 1. Tightened the active AI face-quality gate

Updated [face_service.py](/c:/photo-clustering/ai-vision-architecture/backend/ai_api/services/face_service.py) to be more conservative:

- higher minimum detection confidence
- larger minimum face size
- stronger blur threshold
- stricter pose tolerance
- relative face-area filter to reject tiny distant faces
- low-texture rejection for flat helmet/cartoon-like crops
- 5-point landmark geometry sanity checks
- stronger skin-fraction checks, including the center of the face crop

These changes are aimed directly at the issues you showed:

- helmet detected as person
- cartoon detected as person
- very small blurry background faces becoming clusters

### 2. Stopped isolated detections from automatically becoming people

Updated [training_service.py](/c:/photo-clustering/ai-vision-architecture/backend/ai_api/services/training_service.py) and [clustering_service.py](/c:/photo-clustering/ai-vision-architecture/backend/ai_api/services/clustering_service.py):

- `dbscan_min_samples` now defaults to `2`
- noise assignment threshold is stricter
- singleton handling is explicit instead of effectively letting every detection become a person

This materially reduces one-photo junk clusters.

### 3. Improved reference-model tooling

Updated [build_reference_model.py](/c:/photo-clustering/ai-vision-architecture/backend/scripts/build_reference_model.py):

- requires identity-labeled folder structure
- warns and aborts on UTKFace-style flat datasets
- supports minimum valid images per person
- writes richer metadata into the `.pkl`
- can emit a JSON report for auditability

Added [audit_reference_model.py](/c:/photo-clustering/ai-vision-architecture/backend/scripts/audit_reference_model.py):

- inspects the `.pkl`
- compares it with `backend/reference_faces`
- flags metadata gaps and folder/model mismatches

### 4. Fixed diagnostic script drift

Updated [diagnose_faces.py](/c:/photo-clustering/ai-vision-architecture/backend/diagnose_faces.py) so it points at the current AI face service instead of an outdated module path.

## How To Build A Better Reference Model

You need a dataset with real repeated identities.

Recommended structure:

```text
reference_faces/
  person_001/
    img1.jpg
    img2.jpg
    img3.jpg
    img4.jpg
  person_002/
    img1.jpg
    img2.jpg
    img3.jpg
```

Recommended data quality:

- at least `3` to `10` clean photos per person
- front and slight side angles are okay
- avoid helmets, masks, cartoons, paintings, posters, screenshots
- avoid tiny distant faces
- avoid heavy blur and extreme motion blur

Build command:

```powershell
cd C:\photo-clustering\ai-vision-architecture\backend
..\.venv\Scripts\python.exe scripts\build_reference_model.py `
  --input-dir C:\path\to\reference_faces `
  --output C:\photo-clustering\ai-vision-architecture\backend\models\face_chinese_whispers_model.pkl `
  --min-images-per-person 3 `
  --report-json C:\photo-clustering\ai-vision-architecture\backend\models\face_chinese_whispers_model.report.json
```

Audit command:

```powershell
cd C:\photo-clustering\ai-vision-architecture\backend
..\.venv\Scripts\python.exe scripts\audit_reference_model.py
```

Note:
The path above must contain one folder per real person. A flat UTKFace folder should not be used here.

## What Is Still Needed From You

To truly train this `.pkl` with more people, I still need a proper identity-labeled dataset from you.

Good options:

- your own `reference_faces` folder with one folder per person
- event photos that have been manually sorted into per-person folders
- any internal dataset where each folder is one real repeated identity

What will not work correctly for this `.pkl`:

- `UTKFace`
- generic celebrity datasets without folder identity mapping in this format
- one-image-per-person datasets

## Recommended Next Step

Prepare a clean folder like:

- `C:\somewhere\reference_faces\person_001\...`
- `C:\somewhere\reference_faces\person_002\...`

Once you have that, the new builder can generate a much better audited `.pkl` for the project.
