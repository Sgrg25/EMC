# Face Pipeline Change Log

Date: March 30, 2026

## Purpose

This document records the code and documentation changes made to improve face detection, clustering quality, and reference-model tooling in the current repository.

It is focused on the work completed in this pass.

## Summary Of What Was Changed

### 1. Tightened face filtering in the active AI pipeline

Updated:

- `backend/ai_api/services/face_service.py`

Main improvements:

- raised the minimum face detection confidence
- increased the minimum acceptable face size
- increased the blur threshold
- reduced the allowed face-angle tolerance
- added a relative face-area filter to reject tiny distant faces
- added low-texture checks to reject flat non-face crops
- added landmark geometry validation
- strengthened cartoon / non-face rejection logic
- added stricter skin-fraction checks, including center-crop validation

Why:

- to reduce false positives such as helmets, cartoons, and unusable blurry background faces

## 2. Made clustering less permissive for junk detections

Updated:

- `backend/ai_api/services/training_service.py`
- `backend/ai_api/services/clustering_service.py`

Main improvements:

- changed DBSCAN defaults so isolated detections do not automatically become person clusters
- added configurable noise-assignment threshold
- added minimum face-area ratio validation in the training preprocessing path
- aligned training thresholds more closely with the stricter face-service thresholds
- added clustering config logging for easier debugging

Why:

- to stop one-photo junk detections from showing up as `Person_31`, `Person_35`, and similar low-quality clusters

## 3. Improved reference-model loading

Updated:

- `backend/ai_api/services/reference_face_service.py`

Main improvements:

- supports richer metadata from newer `.pkl` files
- logs version, backend, and embedding dimension when available
- remains backward-compatible with older legacy `.pkl` files

Why:

- to make model auditing and debugging more reliable

## 4. Reworked the reference-model builder

Updated:

- `backend/scripts/build_reference_model.py`

Main improvements:

- builder now expects one folder per real person
- builder now rejects UTKFace-style flat datasets
- supports `--min-images-per-person`
- supports `--report-json`
- stores richer metadata in the output `.pkl`
- records per-person quality and inclusion summary

Why:

- the previous builder path was not safe enough for identity-quality reference training
- UTKFace is not identity-labeled, so using it for this `.pkl` would reduce accuracy instead of improving it

## 5. Added a reference-model audit tool

Added:

- `backend/scripts/audit_reference_model.py`

Main purpose:

- inspect the current `.pkl`
- compare it against `backend/reference_faces`
- detect stale metadata and folder/model mismatch

Why:

- the current stored `.pkl` is legacy and does not match the current `reference_faces` folder

## 6. Fixed the diagnostic script

Updated:

- `backend/diagnose_faces.py`

Main improvements:

- points to the active AI face-service module
- uses stricter clustering defaults for diagnosis

Why:

- the previous diagnostic path had drifted from the live pipeline

## 7. Added analysis and documentation

Added:

- `docs/face_pipeline_analysis.md`

Main purpose:

- explain how the current `.pkl` works
- explain why UTKFace cannot be used for identity seeding
- describe the deep analysis findings
- describe what type of dataset is actually needed next

## Important Findings From This Work

### 1. The current reference model is stale

Observed state:

- current `backend/reference_faces` has only `3` person folders
- current stored `.pkl` contains `5` legacy numeric identities
- stored `.pkl` is missing newer metadata fields such as `names`, `backend`, and `embedding_dim`

This confirms the current stored model is out of sync with the source folder.

### 2. UTKFace cannot be used for this reference `.pkl`

Reason:

- UTKFace is labeled by `age_gender_race`
- it is not labeled by repeated person identity
- this project’s `.pkl` needs repeated images of the same real person in per-person folders

So:

- UTKFace is not suitable for rebuilding the identity-reference model used by this clustering pipeline

### 3. No production `.pkl` retraining was done in this pass

Reason:

- there is not yet a proper multi-person identity-labeled dataset available in the repository
- retraining the `.pkl` from UTKFace would be incorrect and would likely make matching worse

## Verification Performed

Completed checks:

- Python compile check for the updated backend modules
- audit of the existing `.pkl`
- validation that the new builder rejects the UTKFace directory
- runtime import checks for the updated training service and reference service

Results:

- updated Python files compiled successfully
- audit confirmed the current `.pkl` is legacy and mismatched with `backend/reference_faces`
- UTKFace rejection path worked correctly

## Files Changed In This Pass

Modified:

- `backend/ai_api/services/face_service.py`
- `backend/ai_api/services/training_service.py`
- `backend/ai_api/services/clustering_service.py`
- `backend/ai_api/services/reference_face_service.py`
- `backend/scripts/build_reference_model.py`
- `backend/diagnose_faces.py`

Added:

- `backend/scripts/audit_reference_model.py`
- `docs/face_pipeline_analysis.md`
- `docs/face_pipeline_change_log_2026_03_30.md`

## What Is Needed Next

To build a better `.pkl`, the project now needs a proper identity-labeled dataset in this structure:

```text
reference_faces/
  person_001/
    img1.jpg
    img2.jpg
    img3.jpg
  person_002/
    img1.jpg
    img2.jpg
    img3.jpg
```

Recommended minimum:

- at least `3` clean face images per person
- more identities are better
- avoid helmets, cartoons, tiny distant faces, masks, and extreme blur

Once such a dataset is available, the updated builder can generate a much stronger audited reference model.
