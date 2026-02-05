import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const Hero = () => {
  // Particle animation effect
  useEffect(() => {
    const handleMouseMove = (event) => {
      const particles = document.querySelectorAll('.particle');
      const x = event.clientX;
      const y = event.clientY;
      
      particles.forEach((particle, index) => {
        // Calculate distance and apply subtle movement
        const speed = (index % 3) + 1;
        const offsetX = (x - window.innerWidth / 2) / (30 * speed);
        const offsetY = (y - window.innerHeight / 2) / (30 * speed);
        
        particle.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
      });
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <section className="hero">
      {/* Animated particles background */}
      <div className="particles">
        {[...Array(15)].map((_, index) => (
          <div 
            key={index} 
            className={`particle particle-${index}`}
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              width: `${Math.random() * 40 + 5}px`,
              height: `${Math.random() * 40 + 5}px`,
              animationDelay: `${Math.random() * 5}s`
            }}
          ></div>
        ))}
      </div>
      
      <div className="container">
        <div className="hero-content">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            Zummit AI Framework
          </motion.h1>
          
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
            className="gradient-text"
          >
            Secure, privacy-aware computer vision systems for real-world applications
          </motion.h2>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }}
          >
            This page explains how modern AI vision systems are architected using modular inference pipelines, 
            secure processing boundaries, and privacy-first data handling.
          </motion.p>
          
          {/* Interactive elements */}
          <motion.div 
            className="hero-buttons"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.9, ease: "easeOut" }}
          >
            <Link to="/safety-compliance" className="hero-button primary">
              <span className="button-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                  <line x1="12" y1="22.08" x2="12" y2="12"></line>
                </svg>
              </span>
              Explore Systems
            </Link>
            <a href="#features" className="hero-button secondary">
              <span className="button-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="16"></line>
                  <line x1="8" y1="12" x2="16" y2="12"></line>
                </svg>
              </span>
              Learn More
            </a>
          </motion.div>
          
          {/* Abstract decorative elements */}
          <motion.div 
            className="hero-graphic"
            animate={{ 
              rotate: [0, 360],
            }}
            transition={{ 
              duration: 30, 
              repeat: Infinity, 
              ease: "linear" 
            }}
          >
            <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="hero-icon">
              <circle cx="60" cy="60" r="50" stroke="currentColor" strokeWidth="2" strokeDasharray="6 4" />
              <circle cx="60" cy="60" r="35" stroke="currentColor" strokeWidth="2" strokeOpacity="0.7" />
              <motion.circle 
                cx="60" 
                cy="60" 
                r={20} 
                stroke="currentColor" 
                strokeWidth="3" 
                strokeOpacity="0.9"
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.circle 
                cx="60" 
                cy="60" 
                r={5} 
                fill="currentColor"
                animate={{ scale: [1, 1.4, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              />
            </svg>
          </motion.div>
          
          {/* Tech dots decoration */}
          <div className="tech-dots">
            <div className="dot dot1"></div>
            <div className="dot dot2"></div>
            <div className="dot dot3"></div>
            <div className="dot dot4"></div>
            <div className="dot dot5"></div>
          </div>
        </div>
      </div>
      
      {/* Bottom wave with animation */}
      <div className="wave-container">
        <motion.svg 
          className="wave" 
          viewBox="0 0 1440 120" 
          preserveAspectRatio="none"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2 }}
        >
          <motion.path 
            d="M0,96L60,80C120,64,240,32,360,26.7C480,21,600,43,720,53.3C840,64,960,64,1080,58.7C1200,53,1320,43,1380,37.3L1440,32L1440,120L1380,120C1320,120,1200,120,1080,120C960,120,840,120,720,120C600,120,480,120,360,120C240,120,120,120,60,120L0,120Z" 
            fill="var(--color-background)"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2, ease: "easeInOut" }}
          />
        </motion.svg>
      </div>
    </section>
  );
};

export default Hero;