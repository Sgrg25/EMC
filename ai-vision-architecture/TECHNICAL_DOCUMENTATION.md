# Photo Clustering System: Technical Documentation

This document provides technical details about the implementation of the Photo Clustering System for the Event Photography Management System.

## System Architecture

The Photo Clustering System is built on a modern client-server architecture:

### Backend (Modular FastAPI)
- **Framework**: FastAPI
- **Database**: MySQL
- **Architecture**: Service-oriented modular design
- **Machine Learning**: PyTorch with face detection and recognition models
- **Processing**: Background task processing for training jobs

### Frontend (React)

- **Framework**: React
- **State Management**: React Hooks
- **Routing**: React Router
- **UI Components**: Custom components for various user roles

## Face Recognition Pipeline

The system uses a three-step pipeline for face processing:

1. **Face Detection**: Using MTCNN (Multi-task Cascaded Convolutional Networks)
   - Identifies faces in images
   - Provides bounding boxes and confidence scores
   - Configured with parameters optimized for event photos

2. **Face Embedding Generation**: Using InceptionResnetV1
   - Generates 512-dimensional face embeddings
   - Pre-trained on VGGFace2 dataset
   - Provides robust representations for clustering

3. **Face Clustering**: Using Binary K-Means (Bisecting K-Means)
   - Groups similar faces based on embedding cosine similarity
   - Automatic K selection via silhouette score optimization
   - Uses cosine similarity metric for comparing embeddings

## API Endpoints

### Face Detection and Recognition

- **POST `/attendees/recognize`**: Recognize faces in an uploaded photo
  - Input: Image file
  - Output: Array of detected faces with bounding boxes and identity info

### Face Clustering

- **GET `/clustering/clusters/{event_id}`**: Get all face clusters for an event
  - Output: Array of clusters with sample faces and counts

- **GET `/clustering/clusters/{cluster_id}/faces`**: Get all faces in a specific cluster
  - Parameters: Optional limit and offset for pagination
  - Output: Array of faces with photo URLs and metadata

- **POST `/clustering/clusters/{cluster_id}/name`**: Update cluster name
  - Input: New name for the cluster
  - Output: Success status and updated cluster info

### Photo Management

- **POST `/photos/upload`**: Upload folder of photos
  - Input: Multiple files, folder name, event ID, photographer ID
  - Output: Upload status and file details

- **GET `/photos/folders`**: Get list of photo folders for an event
  - Output: Array of folders with photo counts and metadata

- **GET `/photos/folders/{folder_name}/photos`**: Get photos in a specific folder
  - Output: Array of photos with URLs and metadata

### Attendee Photo Matching

- **GET `/attendees/photos/{attendee_id}`**: Get photos matching an attendee
  - Parameters: Attendee ID and event ID
  - Output: Array of matched photos with similarity scores

- **POST `/attendees/photos/download-zip`**: Download attendee photos as ZIP
  - Input: Attendee ID and event ID
  - Output: ZIP file download URL

### Training Management

- **GET `/clustering/metrics`**: Get training analytics
  - Output: Metrics about photos processed, faces detected, etc.

- **POST `/clustering/start`**: Start training process
  - Input: Event ID and admin ID
  - Output: Training job status

- **GET `/clustering/active`**: Get active training jobs
  - Output: Array of active training jobs with progress info

## Database Schema

The database schema is designed to efficiently store and retrieve face and photo data:

### Tables

- **photos**: Stores uploaded photos
  - `id`: Primary key
  - `event_id`: Foreign key to events table
  - `user_id`: Uploader ID (photographer)
  - `file_path`: Path to the image file
  - `original_filename`: Original filename
  - `mime_type`: Image MIME type
  - `file_size`: Image size in bytes
  - `upload_date`: Upload timestamp
  - `width`, `height`: Image dimensions

- **faces**: Stores detected faces
  - `id`: Primary key
  - `photo_id`: Foreign key to photos table
  - `person_cluster_id`: Foreign key to people_clusters table
  - `x`, `y`, `width`, `height`: Face bounding box
  - `confidence`: Detection confidence
  - `embedding_path`: Path to face embedding file

- **clusters**: Stores face clusters
  - `id`: Primary key
  - `event_id`: Foreign key to events table
  - `cluster_name`: Name of the cluster (identity)
  - `signature`: Face embedding centroid (BLOB)

- **training_jobs**: Tracks training jobs
  - `id`: Primary key
  - `event_id`: Foreign key to events table
  - `status`: Job status (queued, in_progress, completed, failed)
  - `progress`: Completion percentage
  - `photos_processed`: Number of photos processed
  - `faces_detected`: Number of faces detected
  - `unique_identities`: Number of unique identities found
  - `started_at`: Job start timestamp
  - `completed_at`: Job completion timestamp

## Implementation Details

### Face Detection

The face detection implementation uses MTCNN with the following parameters:

```python
mtcnn = MTCNN(
    image_size=160,
    margin=20,
    min_face_size=20,
    thresholds=[0.6, 0.7, 0.7],
    factor=0.709,
    post_process=True,
    device=device
)
```

These parameters are optimized for event photography:
- `image_size=160`: Standard size for face recognition
- `margin=20`: Adds context around the face
- `min_face_size=20`: Detects smaller faces in group photos
- `thresholds=[0.6, 0.7, 0.7]`: Balanced detection confidence
- `factor=0.709`: Scale factor for the image pyramid

### Face Clustering

The face clustering uses Binary K-Means (Bisecting K-Means) with automatic K selection:

```python
from sklearn.cluster import BisectingKMeans

# Automatic K selection via silhouette score
best_k = select_best_k_via_silhouette(distance_matrix, embeddings_normalized)

# Final clustering
bkm = BisectingKMeans(
    n_clusters=best_k,
    bisecting_strategy='largest_cluster',
    random_state=42,
    n_init=5
)
cluster_labels = bkm.fit_predict(embeddings_normalized)
```

Key characteristics of this approach:
- **Automatic K selection**: Tests multiple K values and selects the one with the best silhouette score
- **Bisecting strategy**: Splits the largest cluster at each step for balanced results
- **Cosine similarity**: Uses L2-normalized embeddings so Euclidean distance ≈ cosine distance
- **Post-clustering refinement**: Merges over-split clusters and verifies assignments using cosine similarity thresholds

### Error Handling

The system includes robust error handling:

1. **Model Loading**: Safe loading of ML models with retries
2. **Database Connection**: Connection pooling and error recovery
3. **API Endpoints**: Proper error responses with meaningful messages
4. **Frontend**: Graceful error handling and user feedback

### Performance Optimizations

1. **Lazy Loading**: Models are only loaded when needed
2. **Background Processing**: Long-running tasks run in the background
3. **Database Connection Pooling**: Efficient database connections
4. **Pagination**: Large result sets are paginated
5. **GPU Acceleration**: CUDA is used when available

## Security Considerations

The system is built with security in mind:

1. **Role-Based Access Control**: Each user role has appropriate permissions
2. **Input Validation**: All API inputs are validated
3. **Query Parameterization**: Prevents SQL injection
4. **Error Handling**: Proper error handling without information leakage
5. **File Validation**: Uploaded files are validated for type and size

## Testing

The system includes tests for critical components:

1. **Face Detection Testing**: Tests for face detection accuracy
2. **Clustering Parameter Testing**: Tests for optimal clustering parameters
3. **API Endpoint Testing**: Tests for API functionality
4. **Frontend Integration Testing**: Tests for frontend-backend integration

## Deployment Considerations

For production deployment, consider:

1. **HTTPS**: Ensure all communication uses HTTPS
2. **GPU Resources**: Provision adequate GPU resources for face processing
3. **Storage**: Plan for growing storage needs for photos and embeddings
4. **Database Scaling**: Consider database scaling options
5. **Monitoring**: Implement monitoring for system health

## Future Enhancements

Potential enhancements for future versions:

1. **Improved Face Recognition**: Advanced face recognition capabilities
2. **Multi-Event Support**: Better support for multi-event scenarios
3. **Real-time Updates**: Real-time notifications for training completion
4. **Mobile App Integration**: APIs for mobile app integration
5. **Advanced Analytics**: More detailed analytics for administrators