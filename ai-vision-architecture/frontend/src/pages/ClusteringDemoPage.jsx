import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Facebook, Linkedin, Youtube, Instagram } from 'lucide-react';
import '../landing.css';

const ClusteringDemoPage = () => {
    const navigate = useNavigate();
    return (
        <div className="figma-hero-viewport">
            {/* Background Layers matching Figma precisely */}
            <div className="hero-background-composition">
                <img 
                    src="../../images/LP_1.jpeg" 
                    alt="Event background" 
                    className="hero-base-image"
                />
                {/* Layer 1: White to Orange Gradient Overlay (Fadeup design) */}
                <div className="hero-wash-overlay" />
                {/* Layer 2: Subtle Darkener Overlay */}
                <div className="hero-darken-overlay" />
            </div>

            <div className="hero-content-responsive">
                <div className="hero-text-block">
                    <motion.h1 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        className="hero-main-heading"
                    >
                        One upload transforms every moment <br />
                        into lasting memories.
                    </motion.h1>
                    
                    <motion.p 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="hero-sub-description"
                    >
                        Our AI-Powered solution lets organizers share photos effortlessly <br />
                        while attendees discover their best moments in seconds.
                    </motion.p>

                    <div className="hero-bottom-actions">
                        <motion.button 
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => navigate('/organizer/login')}
                            className="hero-cta-figma"
                        >
                            <span className="cta-label">Organize Event</span>
                        </motion.button>
                        
                        <div className="hero-social-group">
                            <a href="#" className="social-icon-btn"><Facebook size={48} strokeWidth={1} /></a>
                            <a href="#" className="social-icon-btn"><Linkedin size={48} strokeWidth={1} /></a>
                            <a href="#" className="social-icon-btn"><Youtube size={48} strokeWidth={1} /></a>
                            <a href="#" className="social-icon-btn"><Instagram size={48} strokeWidth={1} /></a>
                        </div>
                    </div>
                </div>
            </div>

            <style>
                {`
                .figma-hero-viewport {
                    position: relative;
                    width: 100%;
                    height: 100vh;
                    overflow: hidden;
                    background: #000;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                }

                .hero-background-composition {
                    position: absolute;
                    inset: 0;
                    top: 60px; /* Moves the background photo down */
                    z-index: 0;
                }

                .hero-base-image {
                    width: 100vw;
                    height: 100vh;
                    object-fit: cover;
                    object-position: center;
                }

                /* This matches the exact "Fadeup" / Wash effect from the Figma CSS */
                .hero-wash-overlay {
                    position: absolute;
                    inset: 0;
                    background: linear-gradient(
                        179.14deg, 
                        rgba(255, 255, 255, 0.7) 21.49%, 
                        rgba(248, 129, 30, 0.7) 96.81%
                    );
                }

                .hero-darken-overlay {
                    position: absolute;
                    inset: 0;
                    background: rgba(0, 0, 0, 0.2);
                }

                .hero-content-responsive {
                    position: relative;
                    z-index: 10;
                    max-width: 1400px;
                    margin: 0 auto;
                    width: 100%;
                    padding: 0 80px;
                    margin-top: 180px; /* Increased from 100px to move text down */
                }

                .hero-main-heading {
                    font-family: 'Archivo', sans-serif;
                    font-style: normal;
                    font-weight: 700;
                    font-size: clamp(2.5rem, 5vw, 64px);
                    line-height: 1.1;
                    color: #FFFFFF;
                    margin-bottom: 24px;
                    max-width: 1179px;
                }

                .hero-sub-description {
                    font-family: 'Reddit Sans', sans-serif;
                    font-style: normal;
                    font-weight: 700;
                    font-size: clamp(1.2rem, 2.5vw, 40px);
                    line-height: 1.3;
                    color: #FFFFFF;
                    margin-bottom: 3.5rem;
                    max-width: 1240px;
                }

                .hero-bottom-actions {
                    display: flex;
                    align-items: flex-end;
                    justify-content: space-between;
                    flex-wrap: wrap;
                    gap: 2rem;
                    max-width: 1240px;
                }

                .hero-cta-figma {
                    background: #F8811E;
                    border: 2px solid #FFFFFF;
                    box-shadow: -4px 4px 15px rgba(0, 0, 0, 0.4);
                    border-radius: 50px;
                    padding: 11px 46px;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.3s ease;
                }

                .cta-label {
                    font-family: 'Reddit Sans', sans-serif;
                    font-style: normal;
                    font-weight: 500;
                    font-size: 20px;
                    line-height: 25px;
                    text-transform: capitalize;
                    color: #FFFFFF;
                }

                .hero-social-group {
                    display: flex;
                    gap: 24px;
                    margin-bottom: -10px; /* Aligns visually with the CTA bottom */
                }

                .social-icon-btn {
                    color: #FFFFFF;
                    width: 48px;
                    height: 48px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: transform 0.2s ease;
                    text-shadow: 0 4px 8px rgba(0,0,0,0.3);
                }

                .social-icon-btn:hover {
                    transform: translateY(-4px);
                }

                @media (max-width: 1024px) {
                    .hero-content-responsive {
                        padding: 0 40px;
                        text-align: center;
                    }
                    .hero-bottom-actions {
                        justify-content: center;
                        flex-direction: column;
                        align-items: center;
                    }
                    .hero-main-heading, .hero-sub-description {
                        max-width: 100%;
                    }
                }
                `}
            </style>
        </div>
    );
};

export default ClusteringDemoPage;
