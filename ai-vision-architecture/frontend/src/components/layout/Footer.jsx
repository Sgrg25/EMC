import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const Footer = ({ style, className }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // Check if we're not on the main page
  const isNotMainPage = location.pathname !== '/';

  const handleNavigation = (e, sectionId) => {
    e.preventDefault();

    if (isNotMainPage) {
      // If we're not on the main page, navigate to main with the section hash
      navigate(`/${sectionId !== 'home' ? '#' + sectionId : ''}`);
    } else {
      // If we're already on the main page, just scroll to the section
      const section = document.getElementById(sectionId);
      if (section) {
        window.scrollTo({
          top: section.offsetTop - 20,
          behavior: 'smooth'
        });
      }
    }
  };

  return (
    <footer className={className} style={{
      background: '#172554',
      borderTop: '1px solid #1E3A8A',
      padding: '2rem 0 1.5rem',
      marginTop: 'auto',
      zIndex: 10,
      position: 'relative',
      fontSize: '0.85rem',
      ...style
    }}>
      <style>{`
        .f-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 2rem;
        }
        .f-grid {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr;
          gap: 2rem;
          margin-bottom: 2rem;
        }
        .f-bottom {
          border-top: 1px solid #1E3A8A;
          padding-top: 1rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 1rem;
        }
        .f-link {
          color: #DBEAFE;
          text-decoration: none;
          transition: color 0.2s;
        }
        .f-link:hover {
          color: #ffffff;
        }
        @media (max-width: 1024px) {
          .f-grid {
            grid-template-columns: 1fr 1fr;
          }
          .f-brand {
            grid-column: 1 / -1;
            margin-bottom: 1rem;
          }
        }
        @media (max-width: 640px) {
          .f-container {
            padding: 0 1.5rem;
          }
          .f-grid {
            grid-template-columns: 1fr 1fr;
            gap: 1.5rem 1rem;
          }
          .f-bottom {
            flex-direction: column;
            align-items: center;
            text-align: center;
          }
        }
      `}</style>
      <div className="f-container">

        <div className="f-grid">
          {/* Brand Column */}
          <div className="f-brand">
            <div style={{ color: '#F8FAFC', fontWeight: '700', fontSize: '1rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '8px', height: '8px', background: '#60A5FA', borderRadius: '50%' }}></div>
              Event Management Company
            </div>
            <p style={{ color: '#BFDBFE', maxWidth: '300px', lineHeight: '1.5', margin: 0 }}>
              Advanced biometric identity resolution and event photo management system. Built for scale and precision.
            </p>
          </div>

          {/* Platform */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ color: '#93C5FD', fontWeight: '600', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Platform</div>
            <a href="/organizer/login" className="f-link">Create Event</a>
            <a href="/dashboard" className="f-link">Dashboard</a>
            <a href="/events" className="f-link">Events</a>
            <a href="/gallery" className="f-link">Photo Gallery</a>
          </div>

          {/* Resources */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ color: '#93C5FD', fontWeight: '600', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Resources</div>
            <a href="/docs" className="f-link">Documentation</a>
            <a href="/api" className="f-link">API Reference</a>
            <a href="/status" className="f-link">System Status</a>
          </div>

          {/* Legal */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ color: '#93C5FD', fontWeight: '600', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Legal</div>
            <a href="/privacy" className="f-link">Privacy</a>
            <a href="/terms" className="f-link">Terms</a>
            <a href="/security" className="f-link">Security</a>
          </div>
        </div>

        <div className="f-bottom">
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#BFDBFE' }}>
            <span style={{ display: 'inline-block', width: '6px', height: '6px', background: '#4ADE80', borderRadius: '50%', marginRight: '6px' }}></span>
            All systems operational
          </p>
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#93C5FD' }}>
            <span>© 2026 Developed by Aiden</span>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;