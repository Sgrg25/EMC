import React from 'react';

const SystemCard = ({ title, children, icon }) => (
  <div className="card">
    <h3 className="card-title">
      {icon && <span className="card-icon">{icon}</span>}
      {title}
    </h3>
    {children}
  </div>
);

const SafetyCompliance = () => {
  return (
    <section id="safety-compliance">
      <div className="container">
        <h2 className="section-title">
          System 1 – Safety Compliance & PPE Detection
        </h2>
        
        <SystemCard 
          title="Use Case" 
          icon={
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
              <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
              <line x1="12" y1="22.08" x2="12" y2="12"></line>
            </svg>
          }
        >
          <div className="use-case-content">
            <p className="text-lg">
              Monitor industrial environments to ensure workers follow safety rules 
              like wearing helmets, masks, gloves, and safety vests.
            </p>
            
            <div className="use-case-image">
              <div className="image-placeholder">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                  <circle cx="12" cy="8" r="2" stroke="var(--color-accent)" fill="var(--color-accent)" strokeWidth="0"></circle>
                  <path d="M8 14h8v4H8z" stroke="var(--color-accent)" strokeWidth="1"></path>
                </svg>
              </div>
            </div>
          </div>
        </SystemCard>
        
        <SystemCard 
          title="Core AI Components"
          icon={
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
              <polyline points="2 17 12 22 22 17"></polyline>
              <polyline points="2 12 12 17 22 12"></polyline>
            </svg>
          }
        >
          <div className="ai-components">
            <div className="component-item">
              <div className="component-header">
                <div className="component-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                  </svg>
                </div>
                <h4 className="component-title">Person Detection</h4>
              </div>
              <p className="component-description">Detects human presence in video frames</p>
              <div className="component-details">
                <p className="text-sm font-medium">Common models:</p>
                <ul className="model-list">
                  <li>YOLOv8</li>
                  <li>EfficientDet</li>
                  <li>Faster R-CNN</li>
                </ul>
              </div>
            </div>
            
            <div className="component-item">
              <div className="component-header">
                <div className="component-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path>
                  </svg>
                </div>
                <h4 className="component-title">PPE Object Detection</h4>
              </div>
              <p className="component-description">
                Detects safety gear such as helmets, masks, gloves, and safety vests
              </p>
            </div>
            
            <div className="component-item">
              <div className="component-header">
                <div className="component-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
                  </svg>
                </div>
                <h4 className="component-title">Rule Inference Engine</h4>
              </div>
              <p className="component-description">
                Applies business logic (person + missing PPE → violation)
              </p>
            </div>
            
            <div className="component-item">
              <div className="component-header">
                <div className="component-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect>
                    <rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
                    <line x1="6" y1="6" x2="6.01" y2="6"></line>
                    <line x1="6" y1="18" x2="6.01" y2="18"></line>
                  </svg>
                </div>
                <h4 className="component-title">Inference Service</h4>
              </div>
              <p className="component-description">
                Orchestrates model execution
              </p>
            </div>
          </div>
        </SystemCard>
        
        <SystemCard 
          title="Data & Privacy"
          icon={
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
          }
        >
          <div className="privacy-content">
            <ul className="privacy-list">
              <li>
                <span className="privacy-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                  </svg>
                </span>
                Only detection metadata is stored
              </li>
              <li>
                <span className="privacy-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </span>
                No raw images retained
              </li>
            </ul>
          </div>
        </SystemCard>
        
        {/* Architecture Diagram */}
        <div className="architecture-diagram">
          <h3 className="card-title">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
              <polyline points="2 17 12 22 22 17"></polyline>
              <polyline points="2 12 12 17 22 12"></polyline>
            </svg>
            System Architecture
          </h3>
          <div className="diagram-container">
            <div className="diagram-box">
              <svg className="diagram-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="23 7 16 12 23 17 23 7"></polygon>
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
              </svg>
              Video Input
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="diagram-box">
                <svg className="diagram-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                </svg>
                Person Detection
              </div>
              <div className="diagram-box">
                <svg className="diagram-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path>
                </svg>
                PPE Detection
              </div>
            </div>
            <div className="diagram-box accent">
              <svg className="diagram-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
              Rule Inference Engine
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="diagram-box gray">
                <svg className="diagram-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 3v4a1 1 0 0 0 1 1h4"></path>
                  <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z"></path>
                  <line x1="9" y1="9" x2="10" y2="9"></line>
                  <line x1="9" y1="13" x2="15" y2="13"></line>
                  <line x1="9" y1="17" x2="15" y2="17"></line>
                </svg>
                Event Logger
              </div>
              <div className="diagram-box gray">
                <svg className="diagram-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 17H2a3 3 0 0 0 3-3V9a7 7 0 0 1 14 0v5a3 3 0 0 0 3 3zm-8.27 4a2 2 0 0 1-3.46 0"></path>
                </svg>
                Notification Service
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SafetyCompliance;