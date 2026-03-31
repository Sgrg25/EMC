import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';

// Layout
import Navbar from './components/layout/NavbarNew';

// Pages
import LandingPage from './pages/LandingPage';
import EventLandingPage from './pages/EventLandingPage';
import SingleEventLanding from './pages/SingleEventLanding';
import HomePage from './pages/HomePage';
import EventRegistration from './pages/EventRegistration';
import AttendeeRegistration from './pages/AttendeeRegistration';
import AttendeeLogin from './pages/AttendeeLogin';
import AttendeeWelcome from './pages/AttendeeWelcome';
import AttendeeDashboard from './pages/AttendeeDashboard';
import AttendeeEventUpload from './pages/AttendeeEventUpload';
import PhotoUpload from './pages/PhotoUpload';
import Dashboard from './pages/Dashboard';
import ModelsPage from './pages/ModelsPage';
import AttendancePage from './pages/AttendancePage';
import PhotoClusteringPage from './pages/PhotoClusteringPage';
import OrganizerLogin from './pages/OrganizerLogin';
import OrganizerRegister from './pages/OrganizerRegister';
import OrganizerDashboard from './pages/OrganizerDashboard';
import OrganizerEventsPage from './pages/OrganizerEventsPage';
import AddPhotographer from './pages/AddPhotographer';
import ClusterGrid from './components/photoClustering/ui/ClusterGrid'; // Added route
import ClusterViewer from './components/photoClustering/ui/ClusterViewer';
import PhotographerLogin from './pages/PhotographerLogin';
import PhotographerRegister from './pages/PhotographerRegister';
import PhotographerDashboard from './pages/PhotographerDashboard';
import PhotographerEventPage from './pages/PhotographerEventPage';
import ClusteringDemoPage from './pages/ClusteringDemoPage';
import CollectionPage from './pages/CollectionPage';
import CollectionCinematicPage from './pages/CollectionCinematicPage';
import CollectionFlibbook from './pages/CollectionFlibbook';
import CollectionFlibbookCoverPage from './pages/CollectionFlibbookCoverPage';

function AppLayout({ children, isLanding, className, showNavbar = true }) {
  // Navbar is always visible unless showNavbar is false.
  // We use isLanding ONLY to adjust the main container's padding/width constrains.
  return (
    <div className="app">
      {/* {showNavbar && <Navbar />} */}
      <main className={`main-content ${isLanding ? 'landing-mode' : ''} ${className || ''}`} style={{ paddingTop: showNavbar ? '70px' : '0' }}>
        <AnimatePresence>
          {children}
        </AnimatePresence>
      </main>
    </div>
  );
}



function App() {
  const location = useLocation();
  // Normalize path
  const path = location.pathname.endsWith('/') && location.pathname.length > 1
    ? location.pathname.slice(0, -1)
    : location.pathname;

  // Check if we are on a landing style page
  // Check if we are on a landing style page
  const isLanding = path === '/' || path === '/events' ||
    path === '/organizer/login' || path === '/organizer/register' ||
    path === '/organizer/events' ||

    path === '/event-registration' ||
    path === '/attendee/login' ||
    path === '/attendee-registration' ||
    path === '/photographer/login' ||
    path === '/photographer/register' ||
    path === '/clustering-demo' ||
    path === '/index.html' ||
    (path.includes('/event/') && !path.includes('/organizer/'));

  // Check if we are on a full-width app page (no padding, but sidebar pushes)
  const isNoPadding = !isLanding && (
    path.includes('/organizer') ||
    path.includes('/photographer') ||
    path.includes('/attendee') ||
    path.includes('/dashboard') ||
    path.includes('/cluster') ||
    path.includes('/attendance') ||
    path.includes('/photo-clustering') ||
    path.startsWith('/collection') ||
    path === '/clustering-demo'
  );

  // Determine if Navbar should be shown
  const showNavbar = path !== '/attendee/login' && !path.startsWith('/collection') && !(path.includes('/event/') && !path.includes('/organizer/'));

  return (
    <AppLayout isLanding={isLanding} className={isNoPadding ? 'no-padding' : ''} showNavbar={showNavbar}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/events" element={<EventLandingPage />} />
        <Route path="/event/:eventId" element={<SingleEventLanding />} /> {/* New Event Landing Route */}
        <Route path="/clustering-demo" element={<ClusteringDemoPage />} /> {/* Maybe can be deleted because it's not being used */}
        <Route path="/home" element={<HomePage />} />
        <Route path="/models" element={<ModelsPage />} />
        <Route path="/event-registration" element={<EventRegistration />} />
        <Route path="/attendee-registration" element={<AttendeeRegistration />} />
        <Route path="/attendee/login" element={<AttendeeLogin />} />
        <Route path="/attendee/welcome/:attendeeId" element={<AttendeeWelcome />} />
        <Route path="/attendee/:attendeeId/upload/:eventId" element={<AttendeeEventUpload />} />
        <Route path="/attendee/dashboard/:clusterId" element={<AttendeeDashboard />} />
        <Route path="/photo-upload" element={<PhotoUpload />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/photo-clustering" element={<PhotoClusteringPage />} />
        <Route path="/collection" element={<CollectionPage />} />
        <Route path="/collection/cinematic" element={<CollectionCinematicPage />} />
        <Route path="/collection/flibbook" element={<CollectionFlibbook />} />
        <Route path="/collection/flibbook/view" element={<CollectionFlibbookCoverPage />} />
        <Route path="/collection/flipbook" element={<CollectionFlibbook />} />
        <Route path="/collection/flipbook/view" element={<CollectionFlibbookCoverPage />} />

        {/* Organizer Routes */}
        {/* Organizer Routes */}
        <Route path="/organizer/login" element={<OrganizerLogin />} />
        <Route path="/organizer/register" element={<OrganizerRegister />} />
        <Route path="/organizer/events" element={<OrganizerEventsPage />} />
        <Route path="/organizer/add-photographer" element={<AddPhotographer />} />
        <Route path="/organizer/dashboard" element={<OrganizerDashboard />} /> {/* Fallback/Legacy */}
        <Route path="/organizer/event/:eventId/dashboard" element={<OrganizerDashboard />} />
        <Route path="/clusters/:eventId" element={<ClusterGrid />} /> {/* New Route */}
        <Route path="/cluster/:clusterId" element={<ClusterViewer />} />

        {/* Photographer Routes */}
        <Route path="/photographer/login" element={<PhotographerLogin />} />
        <Route path="/photographer/register" element={<PhotographerRegister />} />
        <Route path="/photographer/dashboard" element={<PhotographerDashboard />} />
        <Route path="/photographer/event/:eventId" element={<PhotographerEventPage />} />
      </Routes>
    </AppLayout>
  );
}

export default App;