# Event Photo Recognition System

AI-powered facial recognition system for automated event photography management, attendance tracking, and workplace safety compliance.

## Features

### 1. Event Photography Management (Use Case 1)
- **Event Registration**: Create events via web portal with QR code generation
- **Attendee Registration**: Self-service registration with selfie capture for AI training
- **Photo Upload**: Multi-source upload from photographers and attendees
- **AI Processing**: Automated facial recognition to match attendees across photos
- **Smart Distribution**: Personalized photo collections sent via email/WhatsApp

### 2. Smart Attendance System (Use Case 2)
- Touchless attendance tracking using facial recognition
- Real-time attendance monitoring
- Automated reporting and analytics

### 3. PPE Detection System (Use Case 3)
- Workplace safety compliance monitoring
- Automated detection of safety equipment
- Alert system for violations

## Tech Stack

- **Frontend**: React 18 + Vite
- **Routing**: React Router v6
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Styling**: Custom CSS with CSS Variables

## Project Structure

```
event-photo-system/
├── src/
│   ├── pages/
│   │   ├── HomePage.jsx           # Landing page with features
│   │   ├── EventRegistration.jsx  # Create new events
│   │   ├── AttendeeRegistration.jsx # Register attendees with selfie
│   │   ├── PhotoUpload.jsx        # Upload event photos
│   │   └── Dashboard.jsx          # Monitor events and analytics
│   ├── App.jsx                    # Main app component with routing
│   ├── App.css                    # Global styles
│   └── main.jsx                   # Entry point
├── package.json
├── vite.config.js
└── index.html
```

## Installation

1. **Install dependencies**:
```bash
npm install
```

2. **Run development server**:
```bash
npm run dev
```

3. **Build for production**:
```bash
npm run build
```

4. **Preview production build**:
```bash
npm run preview
```

## Key Components

### HomePage
- Overview of features and use cases
- Statistics dashboard
- Call-to-action buttons

### EventRegistration
- Event creation form
- QR code generation for attendee registration
- Privacy and consent management

### AttendeeRegistration
- Selfie capture using device camera
- Contact information collection
- GDPR-compliant consent forms

### PhotoUpload
- Drag-and-drop file upload
- Multi-file support
- Upload progress tracking

### Dashboard
- Event monitoring
- Processing status
- Analytics and reporting

## Design System

### Color Palette
- **Background**: Dark theme (#0a0a0f)
- **Primary**: Neon green (#00ff88)
- **Accent**: Hot pink (#ff0066)
- **Warning**: Amber (#ffaa00)

### Typography
- **Display**: Epilogue (headings, body)
- **Monospace**: Space Mono (labels, data)

### Key Features
- Modern dark theme with neon accents
- Smooth animations and transitions
- Responsive grid layouts
- Accessible form controls

## Privacy & Compliance

- GDPR-compliant data handling
- Explicit consent management
- Encrypted data transmission
- Automatic data deletion after retention period
- No PII storage alongside facial data

## API Integration (To Be Implemented)

The frontend is designed to integrate with a backend API for:
- Event management
- Facial recognition processing
- Photo storage and retrieval
- User authentication
- Data analytics

### Expected Endpoints:
- `POST /api/events` - Create event
- `POST /api/attendees` - Register attendee
- `POST /api/photos` - Upload photos
- `GET /api/events/:id` - Get event details
- `GET /api/dashboard/stats` - Get dashboard statistics

## Development Roadmap

### Phase 1: Core Features (Current)
- ✅ Event registration portal
- ✅ Attendee registration with selfie
- ✅ Photo upload interface
- ✅ Dashboard monitoring

### Phase 2: AI Integration
- [ ] Facial recognition API integration
- [ ] Photo processing pipeline
- [ ] Automated distribution system

### Phase 3: Enhanced Features
- [ ] Multiple event types support
- [ ] Advanced analytics
- [ ] Mobile app
- [ ] Vendor marketplace

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers with camera support

## Camera Requirements

- Device with front-facing camera
- HTTPS connection (required for camera access)
- Camera permissions granted

## Contributing

This is a commercial product for Event Management Company (EMC). For inquiries, contact the development team.

## License

Proprietary - All rights reserved
© 2026 Event Photo Recognition System

## Support

For technical support or feature requests, contact:
- Neetha Girish
- Runa K
- Remit
