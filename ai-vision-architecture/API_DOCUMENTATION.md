# API Documentation for Photo Clustering System

This document provides detailed information about the API endpoints available in the Photo Clustering System.

## Base URL

All API endpoints are relative to the base URL:

```
https://events.digitalnexusai.com/api
```

For production environments, replace with your domain.

## Authentication

Currently, the API does not require authentication tokens. For production use, implement appropriate authentication mechanisms.

---

## Face Recognition API

### Recognize Faces in Photo

Detects and recognizes faces in an uploaded photo.

- **URL**: `/attendees/recognize`
- **Method**: `POST`
- **Content-Type**: `multipart/form-data`
- **Parameters**:
  - `file`: Image file to analyze

#### Response

```json
{
  "faces_detected": 2,
  "results": [
    {
      "identity": "John Doe",
      "confidence": 0.985,
      "bbox": [100, 200, 150, 150]
    },
    {
      "identity": "Unknown",
      "confidence": 0.723,
      "bbox": [300, 200, 140, 140]
    }
  ]
}
```

- `faces_detected`: Number of faces detected
- `results`: Array of face detection results
  - `identity`: Recognized person name or "Unknown"
  - `confidence`: Recognition confidence (0-1)
  - `bbox`: Bounding box coordinates [x, y, width, height]

#### Errors

- `503 Service Unavailable`: Face recognition models not available

---

## Face Clustering API

### Get Face Clusters for Event

Retrieves all face clusters for a specific event.

- **URL**: `/clustering/clusters/{event_id}`
- **Method**: `GET`
- **Parameters**:
  - `event_id`: ID of the event (path parameter)

#### Response

```json
{
  "clusters": [
    {
      "id": 1,
      "name": "John Doe",
      "sample_faces": [
        {
          "id": 101,
          "bbox": [100, 200, 150, 150],
          "confidence": 0.999,
          "photo_id": 501,
          "photo_url": "/uploads/event_1/folder1/photo1.jpg"
        },
        ...
      ],
      "total_faces": 25
    },
    ...
  ],
  "count": 10,
  "event_id": 1
}
```

- `clusters`: Array of face clusters
  - `id`: Cluster ID
  - `name`: Cluster name (person name)
  - `sample_faces`: Sample faces from this cluster (up to 5)
  - `total_faces`: Total number of faces in this cluster
- `count`: Total number of clusters
- `event_id`: Event ID

#### Errors

- `500 Internal Server Error`: Failed to retrieve clusters

---

### Get Faces in a Cluster

Retrieves all faces belonging to a specific cluster.

- **URL**: `/clustering/clusters/{cluster_id}/faces`
- **Method**: `GET`
- **Parameters**:
  - `cluster_id`: ID of the cluster (path parameter)
  - `limit`: Maximum number of faces to return (default: 100)
  - `offset`: Offset for pagination (default: 0)

#### Response

```json
{
  "faces": [
    {
      "id": 101,
      "bbox": [100, 200, 150, 150],
      "confidence": 0.999,
      "photo_id": 501,
      "photo_url": "/uploads/event_1/folder1/photo1.jpg",
      "filename": "original_filename.jpg"
    },
    ...
  ],
  "count": 25,
  "total": 25,
  "cluster": {
    "id": 1,
    "cluster_name": "John Doe",
    "event_id": 1
  }
}
```

- `faces`: Array of faces in the cluster
  - `id`: Face ID
  - `bbox`: Bounding box coordinates [x, y, width, height]
  - `confidence`: Detection confidence
  - `photo_id`: Photo ID
  - `photo_url`: URL to the photo
  - `filename`: Original filename
- `count`: Number of faces returned
- `total`: Total number of faces in the cluster
- `cluster`: Cluster information

#### Errors

- `404 Not Found`: Cluster not found
- `500 Internal Server Error`: Failed to retrieve cluster faces

---

### Update Cluster Name

Updates the name of a face cluster.

- **URL**: `/clustering/clusters/{cluster_id}/name`
- **Method**: `POST`
- **Content-Type**: `application/x-www-form-urlencoded`
- **Parameters**:
  - `cluster_id`: ID of the cluster (path parameter)
  - `name`: New name for the cluster (form parameter)

#### Response

```json
{
  "success": true,
  "cluster_id": 1,
  "message": "Cluster name updated to 'John Doe'",
  "new_name": "John Doe"
}
```

- `success`: Whether the update was successful
- `cluster_id`: Cluster ID
- `message`: Success message
- `new_name`: New cluster name

#### Errors

- `404 Not Found`: Cluster not found
- `500 Internal Server Error`: Failed to update cluster name

---

## Photo Management API

### Upload Photos

Uploads a folder of photos to an event.

- **URL**: `/photos/upload`
- **Method**: `POST`
- **Content-Type**: `multipart/form-data`
- **Parameters**:
  - `files`: Array of photo files
  - `folder_name`: Name of the folder being uploaded
  - `event_id`: Event ID
  - `photographer_id`: ID of photographer uploading

#### Response

```json
{
  "success": true,
  "folder_name": "Wedding Reception",
  "event_id": "1",
  "total_files": 50,
  "uploaded": 50,
  "failed": 0,
  "files": [
    {
      "filename": "IMG_0001.jpg",
      "stored_filename": "f8e43d2c-1a3b-4567-b8c9-0123456789ab.jpg",
      "path": "uploads/event_1/Wedding Reception/f8e43d2c-1a3b-4567-b8c9-0123456789ab.jpg",
      "size": 2500000
    },
    ...
  ],
  "errors": []
}
```

- `success`: Whether the upload was successful
- `folder_name`: Name of the uploaded folder
- `event_id`: Event ID
- `total_files`: Total number of files in the upload
- `uploaded`: Number of successfully uploaded files
- `failed`: Number of files that failed to upload
- `files`: Array of successfully uploaded files
- `errors`: Array of upload errors

#### Errors

- `400 Bad Request`: Invalid parameters
- `500 Internal Server Error`: Upload failed

---

### Get Folders

Retrieves a list of photo folders for an event.

- **URL**: `/photos/folders`
- **Method**: `GET`
- **Parameters**:
  - `event_id`: Event ID (optional, defaults to 1)

#### Response

```json
{
  "folders": [
    {
      "id": "folder_1",
      "name": "Wedding Ceremony",
      "event_id": 1,
      "photographer_id": 101,
      "photographer_name": "Jane Smith",
      "photo_count": 200,
      "upload_date": "2023-06-15T14:30:00",
      "folder_path": "uploads/event_1/Wedding Ceremony",
      "subfolders": []
    },
    ...
  ],
  "event_id": 1,
  "count": 5,
  "total_photos": 850
}
```

- `folders`: Array of folders
  - `id`: Folder ID
  - `name`: Folder name
  - `event_id`: Event ID
  - `photographer_id`: Photographer ID
  - `photographer_name`: Photographer name
  - `photo_count`: Number of photos in the folder
  - `upload_date`: Upload date
  - `folder_path`: Path to the folder
  - `subfolders`: Array of subfolders (if any)
- `event_id`: Event ID
- `count`: Number of folders
- `total_photos`: Total number of photos across all folders

---

### Get Photos in Folder

Retrieves all photos within a specific folder.

- **URL**: `/photos/folders/{folder_name}/photos`
- **Method**: `GET`
- **Parameters**:
  - `folder_id`: Folder ID (path parameter)
  - `event_id`: Event ID (query parameter, optional)
  - `folder_name`: Folder name (query parameter)

#### Response

```json
{
  "folder_id": "folder_1",
  "folder_name": "Wedding Ceremony",
  "photos": [
    {
      "id": 501,
      "filename": "IMG_0001.jpg",
      "file_path": "uploads/event_1/Wedding Ceremony/f8e43d2c-1a3b-4567-b8c9-0123456789ab.jpg",
      "url": "/uploads/event_1/Wedding Ceremony/f8e43d2c-1a3b-4567-b8c9-0123456789ab.jpg",
      "mime_type": "image/jpeg",
      "file_size": 2500000,
      "upload_date": "2023-06-15T14:30:00",
      "width": 4000,
      "height": 3000
    },
    ...
  ],
  "count": 200
}
```

- `folder_id`: Folder ID
- `folder_name`: Folder name
- `photos`: Array of photos
  - `id`: Photo ID
  - `filename`: Original filename
  - `file_path`: Path to the file
  - `url`: URL to the file
  - `mime_type`: MIME type
  - `file_size`: File size in bytes
  - `upload_date`: Upload date
  - `width`: Image width
  - `height`: Image height
- `count`: Number of photos

---

## Attendee Photo Matching API

### Get Attendee Photos

Retrieves photos that match a specific attendee's face.

- **URL**: `/attendees/photos/{attendee_id}`
- **Method**: `GET`
- **Parameters**:
  - `attendee_id`: Attendee ID (path parameter)
  - `event_id`: Event ID (query parameter)

#### Response

```json
{
  "attendee_id": "101",
  "attendee_name": "John Doe",
  "event_id": "1",
  "event_name": "Company Holiday Party",
  "matched_photos": [
    {
      "id": "501",
      "url": "/uploads/event_1/folder1/photo1.jpg",
      "title": "IMG_0001.jpg",
      "tags": ["face", "confidence:0.987"],
      "face_box": {
        "x": 100,
        "y": 200,
        "width": 150,
        "height": 150
      },
      "similarity_score": 0.95
    },
    ...
  ],
  "total_matches": 25
}
```

- `attendee_id`: Attendee ID
- `attendee_name`: Attendee name
- `event_id`: Event ID
- `event_name`: Event name
- `matched_photos`: Array of matched photos
  - `id`: Photo ID
  - `url`: URL to the photo
  - `title`: Photo title (original filename)
  - `tags`: Array of tags
  - `face_box`: Face bounding box coordinates
  - `similarity_score`: Similarity score between attendee and face (0-1)
- `total_matches`: Total number of matched photos

#### Errors

- `400 Bad Request`: Invalid attendee ID or event ID
- `500 Internal Server Error`: Failed to match attendee photos

---

### Download Attendee Photos

Generates a ZIP file of photos matching an attendee.

- **URL**: `/attendees/photos/download-zip`
- **Method**: `POST`
- **Content-Type**: `application/x-www-form-urlencoded`
- **Parameters**:
  - `attendee_id`: Attendee ID (form parameter)
  - `event_id`: Event ID (form parameter)

#### Response

```json
{
  "success": true,
  "download_url": "/downloads/John_Doe_1688974985.zip",
  "total_photos": 25,
  "message": "ZIP file created with 25 photos"
}
```

- `success`: Whether the ZIP creation was successful
- `download_url`: URL to download the ZIP file
- `total_photos`: Number of photos in the ZIP
- `message`: Success message

#### Errors

- `400 Bad Request`: Invalid attendee ID or event ID
- `500 Internal Server Error`: Failed to create ZIP file

---

## Training Management API

### Get Training Metrics

Retrieves training analytics metrics.

- **URL**: `/clustering/metrics`
- **Method**: `GET`
- **Parameters**:
  - `event_id`: Event ID (optional, for specific event metrics)

#### Response

```json
{
  "total_photos": 850,
  "total_faces": 1275,
  "unique_identities": 55,
  "completion_status": "100%",
  "last_training_timestamp": "2023-06-16T09:45:00",
  "training_in_progress": false
}
```

- `total_photos`: Total number of photos processed
- `total_faces`: Total number of faces detected
- `unique_identities`: Number of unique identities (clusters)
- `completion_status`: Training completion status
- `last_training_timestamp`: Timestamp of last completed training
- `training_in_progress`: Whether training is currently in progress

---

### Start Training

Starts the face detection and clustering training process.

- **URL**: `/clustering/start`
- **Method**: `POST`
- **Content-Type**: `application/x-www-form-urlencoded`
- **Parameters**:
  - `event_id`: Event ID (form parameter)
  - `admin_id`: Admin user ID (form parameter)

#### Response

```json
{
  "success": true,
  "message": "Training process started",
  "event_id": "1",
  "training_job_id": 10,
  "total_photos": 850,
  "timestamp": "2023-06-16T09:30:00"
}
```

- `success`: Whether the training job was created successfully
- `message`: Success message
- `event_id`: Event ID
- `training_job_id`: ID of the created training job
- `total_photos`: Total number of photos to process
- `timestamp`: Timestamp of job creation

#### Errors

- `400 Bad Request`: No photos found for event
- `500 Internal Server Error`: Failed to start training

---

### Get Active Training Jobs

Retrieves all active and queued training jobs.

- **URL**: `/clustering/active`
- **Method**: `GET`

#### Response

```json
{
  "trainings": [
    {
      "id": "training_10",
      "eventName": "Company Holiday Party",
      "status": "in_progress",
      "progress": 45,
      "startedAt": "2023-06-16T09:30:00",
      "photosProcessed": 382,
      "totalPhotos": 850,
      "facesDetected": 573
    },
    ...
  ],
  "count": 2
}
```

- `trainings`: Array of active training jobs
  - `id`: Training job ID
  - `eventName`: Event name
  - `status`: Job status (in_progress, queued)
  - `progress`: Completion percentage
  - `startedAt`: Start timestamp
  - `photosProcessed`: Number of photos processed
  - `totalPhotos`: Total number of photos to process
  - `facesDetected`: Number of faces detected so far
- `count`: Number of active training jobs

---

## Events API

### Get Events List

Retrieves a list of all events.

- **URL**: `/events`
- **Method**: `GET`

#### Response

```json
{
  "events": [
    {
      "id": 1,
      "name": "Company Holiday Party",
      "date": "2023-12-15",
      "location": "Grand Hotel",
      "total_photos": 850,
      "total_clusters": 55
    },
    ...
  ],
  "count": 3
}
```

- `events`: Array of events
  - `id`: Event ID
  - `name`: Event name
  - `date`: Event date
  - `location`: Event location
  - `total_photos`: Number of photos in the event
  - `total_clusters`: Number of face clusters in the event
- `count`: Number of events

---

### Create Event

Creates a new event.

- **URL**: `/events/create`
- **Method**: `POST`
- **Content-Type**: `application/x-www-form-urlencoded`
- **Parameters**:
  - `name`: Event name (form parameter)
  - `date`: Event date (form parameter)
  - `location`: Event location (form parameter)
  - `admin_id`: Admin ID (form parameter)

#### Response

```json
{
  "success": true,
  "event_id": "generated-uuid",
  "name": "Company Holiday Party",
  "date": "2023-12-15",
  "location": "Grand Hotel"
}
```

- `success`: Whether the event creation was successful
- `event_id`: ID of the created event
- `name`: Event name
- `date`: Event date
- `location`: Event location

#### Errors

- `400 Bad Request`: Invalid parameters
- `500 Internal Server Error`: Failed to create event