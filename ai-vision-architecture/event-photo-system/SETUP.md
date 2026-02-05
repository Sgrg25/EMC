# Quick Setup Guide

## Prerequisites
- Node.js (v16 or higher)
- npm or yarn package manager

## Installation Steps

1. **Extract the project folder**
   ```bash
   cd event-photo-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   - The app will automatically open at `http://localhost:3000`
   - If not, manually navigate to the URL shown in the terminal

## First Run

When you first run the application:

1. You'll see the **HomePage** with an overview of features
2. Navigate to **Create Event** to register a new event
3. Fill in the event details and generate a QR code
4. Use **Register Attendee** to simulate attendee registration with camera access
5. Upload photos via **Upload Photos** page
6. Monitor everything on the **Dashboard**

## Camera Access

For attendee registration:
- The app needs camera permissions
- Only works on HTTPS or localhost
- Make sure your browser has camera access enabled

## Building for Production

```bash
npm run build
```

The built files will be in the `dist/` folder.

## Project Features

✅ **Event Management**: Create and manage events
✅ **Attendee Registration**: Self-service with selfie capture
✅ **Photo Upload**: Drag-and-drop interface
✅ **Dashboard**: Real-time monitoring
✅ **Responsive Design**: Works on desktop and mobile
✅ **Dark Theme**: Modern UI with neon accents
✅ **Animations**: Smooth transitions with Framer Motion

## Next Steps for Production

This is a frontend prototype. For production deployment, you'll need:

1. **Backend API** for:
   - Event storage and management
   - User authentication
   - Photo storage (AWS S3 or Azure Blob)
   - Facial recognition processing
   - Email/WhatsApp notifications

2. **Database** for:
   - Event data
   - Attendee information
   - Photo metadata

3. **AI Service** for:
   - Facial recognition
   - Photo matching
   - Privacy-compliant data processing

4. **Infrastructure**:
   - Cloud hosting (AWS/Azure recommended)
   - CDN for photo delivery
   - Queue system for processing
   - Monitoring and analytics

## Technology Stack

- **React 18**: UI framework
- **Vite**: Build tool and dev server
- **React Router**: Navigation
- **Framer Motion**: Animations
- **Lucide React**: Icon library

## Support

For questions or issues, contact the development team.
