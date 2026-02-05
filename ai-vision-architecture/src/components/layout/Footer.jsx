import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const Footer = () => {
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
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <div className="footer-links">
            <ul>
              <li>
                <a href="#home" onClick={(e) => handleNavigation(e, 'home')} className="footer-link">Home</a>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="footer-bottom">
          <p className="copyright">AI Architecture • Advanced Computer Vision Systems</p>
          <p className="attribution">
            <span>© 2026 Zummit DNA Group</span>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;