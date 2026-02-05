import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Users, Upload, Settings, Home } from 'lucide-react';
import HomePage from './pages/HomePage';
import EventRegistration from './pages/EventRegistration';
import AttendeeRegistration from './pages/AttendeeRegistration';
import PhotoUpload from './pages/PhotoUpload';
import Dashboard from './pages/Dashboard';
import './App.css';

function Navigation() {
  const location = useLocation();
  
  const navItems = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/event-registration', icon: Camera, label: 'Create Event' },
    { path: '/attendee-registration', icon: Users, label: 'Register Attendee' },
    { path: '/photo-upload', icon: Upload, label: 'Upload Photos' },
    { path: '/dashboard', icon: Settings, label: 'Dashboard' }
  ];

  return (
    <nav className="navigation">
      <div className="nav-brand">
        <Camera className="brand-icon" />
        <span className="brand-text">EventCapture AI</span>
      </div>
      <div className="nav-links">
        {navItems.map(({ path, icon: Icon, label }) => (
          <Link
            key={path}
            to={path}
            className={`nav-link ${location.pathname === path ? 'active' : ''}`}
          >
            <Icon size={20} />
            <span>{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

function App() {
  return (
    <Router>
      <div className="app">
        <Navigation />
        <main className="main-content">
          <AnimatePresence mode="wait">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/event-registration" element={<EventRegistration />} />
              <Route path="/attendee-registration" element={<AttendeeRegistration />} />
              <Route path="/photo-upload" element={<PhotoUpload />} />
              <Route path="/dashboard" element={<Dashboard />} />
            </Routes>
          </AnimatePresence>
        </main>
      </div>
    </Router>
  );
}

export default App;
