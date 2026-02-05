import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(true);
  const [isSystemsOpen, setIsSystemsOpen] = useState(false);
  const [isModelsOpen, setIsModelsOpen] = useState(false);
  const location = useLocation();
  
  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };
  
  const toggleSystems = () => {
    setIsSystemsOpen(!isSystemsOpen);
  };
  
  const toggleModels = () => {
    setIsModelsOpen(!isModelsOpen);
  };
  
  const isActive = (path) => location.pathname === path;
  
  return (
    <>
      {/* Mobile menu toggle */}
      <div className="sidebar-toggle" onClick={toggleSidebar}>
        <div className={`hamburger ${isOpen ? 'open' : ''}`}>
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    
      {/* Sidebar */}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h2 className="sidebar-title">AI Vision Architecture</h2>
        </div>
        
        <nav className="sidebar-nav">
          <ul>
            <li className="sidebar-nav-item">
              <Link to="/" className={`sidebar-link ${isActive('/') ? 'active' : ''}`}>
                <div className="sidebar-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                    <polyline points="9 22 9 12 15 12 15 22"></polyline>
                  </svg>
                </div>
                <span>Home</span>
              </Link>
            </li>
            
            {/* Models Dropdown */}
            <li className="sidebar-nav-item">
              <button 
                onClick={toggleModels} 
                className={`sidebar-link sidebar-dropdown-toggle ${isModelsOpen ? 'open' : ''}`}
              >
                <div className="sidebar-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 0-4-4h-6z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                </div>
                <span>Models</span>
                <svg 
                  className="dropdown-arrow" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>
              
              <ul className={`sidebar-submenu ${isModelsOpen ? 'open' : ''}`}>
                <li className="sidebar-nav-item">
                  <Link to="/models/face-detection" className={`sidebar-link sidebar-sublink ${isActive('/models/face-detection') ? 'active' : ''}`}>
                    <div className="sidebar-icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                      </svg>
                    </div>
                    <span>Face Detection</span>
                  </Link>
                </li>
                <li className="sidebar-nav-item">
                  <Link to="/models/attendance-system" className={`sidebar-link sidebar-sublink ${isActive('/models/attendance-system') ? 'active' : ''}`}>
                    <div className="sidebar-icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                      </svg>
                    </div>
                    <span>Attendance System</span>
                  </Link>
                </li>
                <li className="sidebar-nav-item">
                  <Link to="/models/ppe-detection" className={`sidebar-link sidebar-sublink ${isActive('/models/ppe-detection') ? 'active' : ''}`}>
                    <div className="sidebar-icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2a5 5 0 0 1 5 5v3h2a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2V7a5 5 0 0 1 5-5z"></path>
                      </svg>
                    </div>
                    <span>PPE Detection</span>
                  </Link>
                </li>
              </ul>
            </li>
            
            {/* Systems Dropdown */}
            <li className="sidebar-nav-item">
              <button 
                onClick={toggleSystems} 
                className={`sidebar-link sidebar-dropdown-toggle ${isSystemsOpen ? 'open' : ''}`}
              >
                <div className="sidebar-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                    <polyline points="2 17 12 22 22 17"></polyline>
                    <polyline points="2 12 12 17 22 12"></polyline>
                  </svg>
                </div>
                <span>Systems</span>
                <svg 
                  className="dropdown-arrow" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>
              
              <ul className={`sidebar-submenu ${isSystemsOpen ? 'open' : ''}`}>
                <li className="sidebar-nav-item">
                  <Link to="/safety-compliance" className={`sidebar-link sidebar-sublink ${isActive('/safety-compliance') ? 'active' : ''}`}>
                    <div className="sidebar-icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                      </svg>
                    </div>
                    <span>Safety Compliance</span>
                  </Link>
                </li>
                <li className="sidebar-nav-item">
                  <Link to="/face-clustering" className={`sidebar-link sidebar-sublink ${isActive('/face-clustering') ? 'active' : ''}`}>
                    <div className="sidebar-icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect>
                        <rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
                        <line x1="6" y1="6" x2="6.01" y2="6"></line>
                        <line x1="6" y1="18" x2="6.01" y2="18"></line>
                      </svg>
                    </div>
                    <span>Face Clustering</span>
                  </Link>
                </li>
                <li className="sidebar-nav-item">
                  <Link to="/face-recognition" className={`sidebar-link sidebar-sublink ${isActive('/face-recognition') ? 'active' : ''}`}>
                    <div className="sidebar-icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="8" r="7"></circle>
                        <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>
                      </svg>
                    </div>
                    <span>Face Recognition</span>
                  </Link>
                </li>
              </ul>
            </li>
          </ul>
        </nav>
        
        <div className="sidebar-footer">
          <p>Zummit DNA Group</p>
          <p className="version">v1.0</p>
        </div>
      </aside>
      
      {/* Backdrop for mobile */}
      {isOpen && (
        <div className="sidebar-backdrop" onClick={toggleSidebar}></div>
      )}
    </>
  );
};

export default Sidebar;