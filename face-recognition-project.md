# Face Recognition React App

This project is a production-ready React frontend that performs real-time face recognition using a backend API.

## Project Structure

```
src/
 ├── pages/
 │    └── FaceRecognitionPage.jsx    # Main page component
 ├── components/
 │    ├── CameraFeed.jsx             # Handles webcam access and video display
 │    └── CaptureController.jsx      # Manages frame capture and API communication
 ├── utils/
 │    └── api.js                     # API utility functions
 ├── App.jsx                         # Root component
 └── main.jsx                        # Entry point
```

## Component Responsibilities

### CameraFeed.jsx
- Opens the webcam using MediaDevices API
- Attaches the stream to a video element
- Stops tracks on component unmount
- Handles permission errors gracefully

### CaptureController.jsx
- Captures frames from video using canvas
- Converts canvas to JPEG Blob
- Sends Blob to API
- Returns API response to parent component

### api.js
- Contains function to POST image blob to recognition API
- Handles API response and errors

### FaceRecognitionPage.jsx
- Combines CameraFeed and CaptureController
- Manages overall UI layout and state
- Displays recognition results

## Technical Implementation Details

- Uses React functional components only
- Implements React hooks (useRef, useEffect, useState)
- No external camera libraries
- Uses fetch API for network requests
- Responsive design for desktop and mobile
- Clean and minimal UI

## API Integration

- Endpoint: `POST http://3.109.232.136:8000/recognize`
- Request format: `multipart/form-data` with field name "image"
- Image format: JPEG (~0.8 quality)
- Response: JSON data displayed on UI

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Start development server:
```bash
npm run dev
```

3. Build for production:
```bash
npm run build
```

## Browser Support

This application requires browser support for:
- MediaDevices API
- Canvas API
- Fetch API
- Blob objects and FormData

Most modern browsers (Chrome, Firefox, Safari, Edge) support these features.