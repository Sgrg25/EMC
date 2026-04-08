import React from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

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
import NewUploadPage from './pages/NewUploadPage';
import Dashboard from './pages/Dashboard';
import ModelsPage from './pages/ModelsPage';
import AttendancePage from './pages/AttendancePage';
import PhotoClusteringPage from './pages/PhotoClusteringPage.jsx';
import OrganizerLogin from './pages/OrganizerLogin';
import OrganizerRegister from './pages/OrganizerRegister';
import OrganizerDashboard from './pages/OrganizerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import OrganizerEventsPage from './pages/OrganizerEventsPage';
import OrganizerPaymentPage from './pages/OrganizerPaymentPage';
import AddPhotographer from './pages/AddPhotographer';
import ClusterViewer from './components/photoClustering/ui/ClusterViewer';
import ClusterGrid from './components/photoClustering/ui/ClusterGrid';
import PhotographerLogin from './pages/PhotographerLogin';
import PhotographerRegister from './pages/PhotographerRegister';
import PhotographerDashboard from './pages/PhotographerDashboard';
import PhotographerEventPage from './pages/PhotographerEventPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import ClusteringDemoPage from './pages/ClusteringDemoPage';

import AidenBadgeFooter from './components/layout/AidenBadgeFooter';

function AppLayout({ children, isLanding, className, showNavbar = true }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Show global back button on all pages except the absolute landing page and photo clustering views.
  const showBackButton = location.pathname !== '/' &&
    location.pathname !== '/photo-clustering' &&
    !location.pathname.startsWith('/clusters/') &&
    !location.pathname.startsWith('/attendee/welcome') &&
    location.pathname !== '/gallery';

  return (
    <div className="app">
      {/* Global Header Area for Navigation (Stagnant, not floating) */}
      <header className="global-nav-header" style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        pointerEvents: 'none',
        height: '80px'
      }}>
        <div className="nav-header-container" style={{
          width: '100%',
          padding: '1.25rem 2rem', // Generous padding from the left edge
          display: 'flex',
          alignItems: 'center',
          pointerEvents: 'none'
        }}>
          {showBackButton && (
            <motion.button
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate(-1)}
              className="back-button-stagnant"
              style={{
                padding: '0.45rem 1rem',
                borderRadius: '8px',
                backgroundColor: '#F97316',
                color: 'white',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(249, 115, 22, 0.25)',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: '700',
                transition: 'all 0.2s',
                pointerEvents: 'auto' // Re-enable pointer events for the button only
              }}
              title="Go Back"
            >
              <ArrowLeft size={16} style={{ marginRight: '6px' }} /> Back
            </motion.button>
          )}
        </div>
      </header>

      {/* {showNavbar && <Navbar />} */}
      <main className={`main-content ${isLanding ? 'landing-mode' : ''} ${className || ''}`} style={{ 
        paddingTop: showNavbar ? '80px' : '0' 
      }}>
        <AnimatePresence mode="wait">
          {children}
        </AnimatePresence>
      </main>
      <AidenBadgeFooter />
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
  const isLanding = path === '/' || path === '/events' || path === '/landing' ||
    path === '/organizer/login' || path === '/organizer/register' ||
    path === '/organizer/events' ||
    path === '/organizer/payment' ||
    path === '/create' ||
    path === '/attendee/login' ||
    path === '/attendee-registration' ||
    path.includes('/attendee/welcome') ||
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
    path === '/clustering-demo' ||
    path === '/home'
  );

  // Determine if Navbar should be shown
  const showNavbar =
    path !== '/attendee/login' &&
    path !== '/attendee-registration' &&
    !path.includes('/attendee/welcome') &&
    path !== '/organizer/login' &&
    path !== '/organizer/events' &&
    path !== '/organizer/payment' &&
    path !== '/organizer/add-photographer' &&
    !path.includes('/admin/dashboard') &&
    path !== '/photo-clustering' &&
    !path.startsWith('/clusters/') &&
    path !== '/gallery' &&
    !path.startsWith('/organizer/event/') &&
    !path.startsWith('/photographer/') &&
    !(path.includes('/event/') && !path.includes('/organizer/'));




  return (
    <AppLayout isLanding={isLanding} className={isNoPadding ? 'no-padding' : ''} showNavbar={showNavbar}>
      <Routes location={location} key={location.pathname}>
        {/* Core Global Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/create" element={<EventRegistration />} />
        <Route path="/upload" element={<NewUploadPage />} />
        <Route path="/gallery" element={<ClusterGrid />} />
        <Route path="/share" element={<OrganizerDashboard />} />

        {/* Landing & Hero Pages */}
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/events" element={<EventLandingPage />} />
        <Route path="/event/:eventId" element={<SingleEventLanding />} />
        <Route path="/clustering-demo" element={<ClusteringDemoPage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/models" element={<ModelsPage />} />

        {/* Attendee Flow */}
        <Route path="/attendee-registration" element={<AttendeeRegistration />} />
        <Route path="/attendee/login" element={<AttendeeLogin />} />
        <Route path="/attendee/welcome/:attendeeId" element={<AttendeeWelcome />} />
        <Route path="/attendee/:attendeeId/upload/:eventId" element={<AttendeeEventUpload />} />
        <Route path="/attendee/dashboard/:clusterId" element={<AttendeeDashboard />} />

        {/* Legacy / Utility Routes */}
        <Route path="/photo-upload" element={<PhotoUpload />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/photo-clustering" element={<PhotoClusteringPage />} />
        <Route path="/cluster/:clusterId" element={<ClusterViewer />} />

        {/* Organizer Module */}
        <Route path="/organizer/login" element={<OrganizerLogin />} />
        <Route path="/organizer/register" element={<OrganizerRegister />} />
        <Route path="/organizer/events" element={
          <ProtectedRoute>
            <OrganizerEventsPage />
          </ProtectedRoute>
        } />
        <Route path="/organizer/add-photographer" element={
          <ProtectedRoute>
            <AddPhotographer />
          </ProtectedRoute>
        } />
        <Route path="/organizer/payment" element={
          <ProtectedRoute>
            <OrganizerPaymentPage />
          </ProtectedRoute>
        } />
        <Route path="/organizer/dashboard" element={
          <ProtectedRoute>
            <OrganizerDashboard />
          </ProtectedRoute>
        } />
        <Route path="/admin/dashboard" element={
          <ProtectedRoute>
            <AdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="/admin/dashboard/:eventId" element={
          <ProtectedRoute>
            <AdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="/organizer/event/:eventId/dashboard" element={
          <ProtectedRoute>
            <OrganizerDashboard />
          </ProtectedRoute>
        } />
        <Route path="/organizer/event/:eventId/upload" element={
          <ProtectedRoute>
            <NewUploadPage />
          </ProtectedRoute>
        } />
        <Route path="/clusters/:eventId" element={
          <ProtectedRoute>
            <ClusterGrid />
          </ProtectedRoute>
        } />

        {/* Photographer Module */}
        <Route path="/photographer/login" element={<PhotographerLogin />} />
        <Route path="/photographer/register" element={<PhotographerRegister />} />
        <Route path="/photographer/dashboard" element={<PhotographerDashboard />} />
        <Route path="/photographer/event/:eventId" element={<PhotographerEventPage />} />
      </Routes>
    </AppLayout>
  );
}

export default App;
