# Photo Clustering System

The Photo Clustering System is a component of the AI Vision Architecture project that provides facial recognition and clustering functionality. This system detects faces in uploaded photos, groups similar faces together based on identity, and provides an interactive interface for viewing and managing face clusters.

## Architecture Overview

The system consists of the following components:

### Backend (Python FastAPI)
- Face detection using MTCNN (Multi-task Cascaded Convolutional Networks)
- Face embedding generation using InceptionResnetV1 pre-trained on VGGFace2
- Face clustering using Binary K-Means (Bisecting K-Means) algorithm
- REST API endpoints for managing clusters and retrieving face data

### Frontend (React)
- Interactive UI for viewing face clusters
- Face thumbnail display with cropping
- Cluster management including name editing
- Detailed view of all faces in a cluster

### Database (MySQL)
- Stores metadata for photos, faces, and clusters
- Maintains relationships between photos, faces, and identities
- Tracks training progress and status

## Features

1. **Face Detection**: Automatically detect faces in uploaded photos
2. **Face Clustering**: Group similar faces based on identity using machine learning
3. **Cluster Management**: View, edit, and organize face clusters
4. **Face Search**: Find all photos containing a specific person
5. **Training Analytics**: Monitor the training process and results

## Getting Started

### Prerequisites
- Python 3.9+ with required packages (see `backend/requirements.txt`)
- Node.js and npm for the React frontend
- MySQL database server

### Setup Instructions

1. **Database Setup**
   ```
   cd ai-vision-architecture/db
   python apply_schema.py
   ```

2. **Model Download**
   ```
   cd ai-vision-architecture/backend
   python download_models.py
   ```

3. **Start FastAPI Backend**
   ```
   cd ai-vision-architecture/backend
   uvicorn main:app --reload
   ```

4. **Start React Frontend**
   ```
   cd ai-vision-architecture
   npm install
   npm run dev
   ```

## API Endpoints

### Face Clustering Endpoints

- `GET /clustering/clusters/{event_id}`: Get all face clusters for an event
- `GET /clustering/clusters/{cluster_id}/faces`: Get all faces in a specific cluster
- `POST /clustering/clusters/{cluster_id}/name`: Update the name of a face cluster

### Training Endpoints

- `GET /clustering/metrics`: Get training analytics metrics
- `POST /clustering/start`: Start the face detection and clustering process
- `GET /clustering/active`: Get all active training jobs

### Photo Management Endpoints

- `POST /photos/upload`: Upload a folder of photos
- `GET /photos/folders`: Get list of photo folders
- `GET /photos/folders/{folder_name}/photos`: Get photos within a specific folder

## Implementation Details

### Face Detection Process

The face detection process uses the MTCNN model to identify faces in photos. This model is efficient at detecting faces in various orientations and lighting conditions. For each detected face:

1. Face is cropped from the original image
2. Face is aligned and normalized
3. Face bounding box coordinates are stored in the database

### Face Embedding Generation

After detection, each face is processed through an InceptionResnetV1 network pre-trained on the VGGFace2 dataset. This generates a 512-dimensional embedding vector that represents the facial features. These embeddings are used for comparing and clustering faces.

### Face Clustering

The Binary K-Means (Bisecting K-Means) algorithm is used to group similar faces. This algorithm is suitable for face clustering because:

1. It recursively bisects the largest cluster for balanced groupings
2. Automatic K selection is done via silhouette score optimization on cosine distances
3. It scales efficiently to large numbers of embeddings

The clustering process includes automatic K selection and post-clustering refinement:
- **K selection**: Tests a range of K values and selects the best via silhouette score
- **Cosine similarity threshold**: 0.82 for merging over-split clusters
- **Post-processing**: Validates clusters, merges similar ones, and reassigns misplaced faces

## Visualization Tools

The `visualize_clusters.py` script provides tools for analyzing and visualizing the clustering results:

```
python visualize_clusters.py --event 1 --samples --stats --embeddings
```

Options:
- `--event`: Filter by event ID
- `--cluster`: Focus on a specific cluster ID
- `--output`: Output directory for plots
- `--samples`: Plot sample faces from each cluster
- `--stats`: Plot cluster statistics
- `--embeddings`: Visualize face embeddings using PCA

## Further Development

Potential areas for improvement:
- GPU acceleration for face detection and embedding generation
- Enhanced clustering algorithms for better accuracy
- Real-time face detection and recognition
- Integration with other identification methods
- Face attribute detection (age, gender, emotions)

## Troubleshooting

Common issues:
- **No faces detected**: Adjust the confidence threshold in `face_api.py`
- **Poor clustering results**: Tune clustering thresholds in `face_api.py`
- **Database connection errors**: Check database configuration in `db/.env`
- **Slow processing**: Consider using GPU acceleration if available