import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Camera, Users, Upload, Zap, Shield, Clock, ArrowRight } from 'lucide-react';

function HomePage() {
  const features = [
    {
      icon: Camera,
      title: 'AI-Powered Recognition',
      description: 'Advanced facial recognition technology to automatically identify and match attendees across thousands of photos.'
    },
    {
      icon: Users,
      title: 'Smart Attendance',
      description: 'Automated attendance tracking through facial recognition for events, offices, and educational institutions.'
    },
    {
      icon: Shield,
      title: 'Privacy First',
      description: 'GDPR-compliant data handling with explicit consent management and secure encrypted storage.'
    },
    {
      icon: Zap,
      title: 'Instant Distribution',
      description: 'Automated photo distribution to attendees via email or WhatsApp within 1-2 days of event completion.'
    },
    {
      icon: Clock,
      title: 'Real-time Processing',
      description: 'Efficient processing of large photo collections with real-time progress tracking and notifications.'
    },
    {
      icon: Upload,
      title: 'Multi-source Upload',
      description: 'Support for multiple photographers and attendees to upload photos from various devices.'
    }
  ];

  const useCases = [
    {
      title: 'Event Photography',
      description: 'Weddings, birthdays, corporate events - automate photo collection and distribution',
      path: '/event-registration',
      color: 'var(--color-primary)'
    },
    {
      title: 'Smart Attendance',
      description: 'Touchless attendance tracking for offices, schools, and institutions',
      path: '/attendee-registration',
      color: 'var(--color-accent)'
    },
    {
      title: 'PPE Detection',
      description: 'Workplace safety compliance monitoring with automated alerts',
      path: '/dashboard',
      color: 'var(--color-warning)'
    }
  ];

  return (
    <motion.div 
      className="page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="page-header" style={{ textAlign: 'center', marginBottom: '4rem' }}>
        <motion.h1 
          className="page-title"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          style={{ fontSize: '4rem', marginBottom: '1rem' }}
        >
          EventCapture AI
        </motion.h1>
        <motion.p 
          className="page-description"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          style={{ margin: '0 auto', fontSize: '1.25rem' }}
        >
          AI-powered facial recognition system for automated event photography management, 
          attendance tracking, and workplace safety compliance.
        </motion.p>
      </div>

      <div className="stats-grid">
        <motion.div 
          className="stat-card"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <div className="stat-value">99.2%</div>
          <div className="stat-label">Recognition Accuracy</div>
        </motion.div>
        <motion.div 
          className="stat-card"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <div className="stat-value">&lt;2min</div>
          <div className="stat-label">Processing Time</div>
        </motion.div>
        <motion.div 
          className="stat-card"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <div className="stat-value">100%</div>
          <div className="stat-label">GDPR Compliant</div>
        </motion.div>
        <motion.div 
          className="stat-card"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          <div className="stat-value">24/7</div>
          <div className="stat-label">Cloud Availability</div>
        </motion.div>
      </div>

      <section style={{ marginTop: '4rem' }}>
        <h2 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '2rem', textAlign: 'center' }}>
          Use Cases
        </h2>
        <div className="grid grid-3">
          {useCases.map((useCase, index) => (
            <motion.div
              key={useCase.title}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.8 + index * 0.1 }}
            >
              <Link to={useCase.path} style={{ textDecoration: 'none' }}>
                <div className="card" style={{ height: '100%', cursor: 'pointer' }}>
                  <h3 style={{ 
                    fontSize: '1.5rem', 
                    fontWeight: '700', 
                    marginBottom: '1rem',
                    color: useCase.color
                  }}>
                    {useCase.title}
                  </h3>
                  <p style={{ color: 'var(--color-text-dim)', marginBottom: '1.5rem' }}>
                    {useCase.description}
                  </p>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '0.5rem',
                    color: useCase.color,
                    fontWeight: '600'
                  }}>
                    Get Started <ArrowRight size={20} />
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      <section style={{ marginTop: '4rem' }}>
        <h2 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '2rem', textAlign: 'center' }}>
          Key Features
        </h2>
        <div className="feature-grid">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                className="feature-card"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.1 + index * 0.1 }}
              >
                <Icon className="feature-icon" />
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section style={{ 
        marginTop: '4rem', 
        padding: '3rem', 
        background: 'var(--gradient-surface)',
        borderRadius: '16px',
        border: '1px solid var(--color-border)',
        textAlign: 'center'
      }}>
        <h2 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '1rem' }}>
          Ready to Get Started?
        </h2>
        <p style={{ color: 'var(--color-text-dim)', marginBottom: '2rem', fontSize: '1.125rem' }}>
          Create your first event and experience the power of AI-driven photo management.
        </p>
        <Link to="/event-registration">
          <button className="btn btn-primary" style={{ fontSize: '1.125rem', padding: '1rem 2.5rem' }}>
            <Camera size={24} />
            Create Event
          </button>
        </Link>
      </section>
    </motion.div>
  );
}

export default HomePage;
