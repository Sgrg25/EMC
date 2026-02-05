"""
Test script for the training process
This script tests the face detection and clustering training process
"""
import requests
import time
import json

API_BASE = "http://localhost:8000/face"

def test_training_flow():
    """Test the complete training flow"""
    
    print("=" * 60)
    print("Testing Photo Clustering Training Process")
    print("=" * 60)
    
    event_id = 1  # Default event
    admin_id = 1  # Default admin
    
    # 1. Check current metrics before training
    print("\n1. Checking current metrics...")
    response = requests.get(f"{API_BASE}/training/metrics")
    if response.status_code == 200:
        metrics = response.json()
        print(f"   Current Photos: {metrics['total_photos']}")
        print(f"   Current Faces: {metrics['total_faces']}")
        print(f"   Current Unique Identities: {metrics['unique_identities']}")
        print(f"   Training in Progress: {metrics['training_in_progress']}")
        
        if metrics['total_photos'] == 0:
            print("\n   ERROR: No photos in database. Please upload photos first!")
            return
    else:
        print(f"   ERROR: Failed to get metrics - Status {response.status_code}")
        return
    
    # 2. Start training
    print("\n2. Starting training process...")
    response = requests.post(
        f"{API_BASE}/training/start",
        data={
            'event_id': str(event_id),
            'admin_id': str(admin_id)
        }
    )
    
    if response.status_code == 200:
        result = response.json()
        print(f"   + Training started successfully")
        print(f"   Training Job ID: {result['training_job_id']}")
        print(f"   Total Photos to Process: {result['total_photos']}")
        training_job_id = result['training_job_id']
    else:
        print(f"   ERROR: Failed to start training - Status {response.status_code}")
        print(f"   Response: {response.text}")
        return
    
    # 3. Monitor training progress
    print("\n3. Monitoring training progress...")
    max_wait_time = 300  # 5 minutes max
    start_time = time.time()
    last_progress = -1
    
    while time.time() - start_time < max_wait_time:
        # Check active trainings
        response = requests.get(f"{API_BASE}/training/active")
        if response.status_code == 200:
            data = response.json()
            trainings = data.get('trainings', [])
            
            if not trainings:
                print("   ✓ Training completed!")
                break
            
            for training in trainings:
                if training['id'] == f"training_{training_job_id}":
                    progress = training['progress']
                    if progress != last_progress:
                        print(f"   Progress: {progress}% - Photos: {training['photosProcessed']}/{training['totalPhotos']} - Faces: {training['facesDetected']}")
                        last_progress = progress
                    
                    if training['status'] == 'completed':
                        print("   + Training completed!")
                        break
        
        time.sleep(2)  # Check every 2 seconds
    
    # 4. Get final metrics
    print("\n4. Checking final metrics...")
    time.sleep(1)  # Give DB a moment to update
    response = requests.get(f"{API_BASE}/training/metrics")
    if response.status_code == 200:
        metrics = response.json()
        print(f"   Total Photos: {metrics['total_photos']}")
        print(f"   Total Faces Detected: {metrics['total_faces']}")
        print(f"   Unique Identities: {metrics['unique_identities']}")
        print(f"   Completion Status: {metrics['completion_status']}")
        print(f"   Training in Progress: {metrics['training_in_progress']}")
    
    print("\n" + "=" * 60)
    print("Test completed!")
    print("=" * 60)

if __name__ == "__main__":
    try:
        test_training_flow()
    except KeyboardInterrupt:
        print("\n\nTest interrupted by user")
    except Exception as e:
        print(f"\n\nERROR: {e}")
        import traceback
        traceback.print_exc()
