import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Camera, Calendar } from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import TypingText from '../components/TypingText';
import ScrambleText from '../components/ScrambleText';
import heroImage from '../assets/hero-camera-3d.png'; // 3D Camera Model

// ScrollReveal component (Reused from LandingPage)
function ScrollReveal({ children, className = "", delay = 0 }) {
    const ref = useRef(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setTimeout(() => setIsVisible(true), delay);
                    observer.unobserve(entry.target);
                }
            },
            { threshold: 0.1, rootMargin: "0px 0px -50px 0px" }
        );

        if (ref.current) observer.observe(ref.current);
        return () => observer.disconnect();
    }, [delay]);

    return (
        <div
            ref={ref}
            style={{
                transition: 'all 0.7s ease',
                opacity: isVisible ? 1 : 0,
                transform: isVisible ? 'translateY(0)' : 'translateY(2rem)'
            }}
            className={className}
        >
            {children}
        </div>
    );
}

const features = [
    { number: "01", title: "Facial Intelligence", description: "Instantly identifies guests in thousands of photos. 99.8% accuracy even in low light." },
    { number: "02", title: "Privacy Core", description: "Your data lives only as long as the event. Auto-deletion protocols are hard-coded." },
    { number: "03", title: "Zero Friction", description: "No apps to install. No accounts to create. Guests just snap a selfie." },
    { number: "04", title: "Auto-Distribution", description: "Photos are sent directly to guests via WhatsApp or Email within seconds." }
];

function EventLandingPage() {
    const navigate = useNavigate();

    return (
        <div className="landing-page">
            <HeroBackground />

            {/* Header Navigation (Simpler version) */}
            <header className="landing-header">
                <div className="header-container">
                    <div className="header-brand" onClick={() => navigate('/')}>
                        AI_VISION<div className="brand-dot" />events
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section className="hero-section">
                <div className="container">
                    {/* Persona Navigation */}
                    <div style={{
                        display: 'flex',
                        gap: '5.2rem',
                        marginBottom: '2rem',
                        marginTop: '-6rem', // Moved up significantly
                        justifyContent: 'center', // Centered above grid
                        flexWrap: 'wrap',
                        zIndex: 10,
                        position: 'relative'
                    }}>
                        <button
                            onClick={() => navigate('/organizer/events')}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '8px',
                                padding: '0.6rem 1.2rem',
                                background: 'rgba(0, 0, 0, 0.7)', // Dark background for contrast
                                border: '1px solid rgba(0, 0, 0, 0.1)',
                                borderRadius: '50px',
                                color: '#fff',
                                fontFamily: 'Space Mono, monospace',
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                backdropFilter: 'blur(5px)',
                                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#00ff88';
                                e.currentTarget.style.color = '#000';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'rgba(0, 0, 0, 0.7)';
                                e.currentTarget.style.color = '#fff';
                            }}
                        >
                            <Calendar size={14} /> View as Organizer
                        </button>

                        <button
                            onClick={() => navigate('/photographer/login')}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '8px',
                                padding: '0.6rem 1.2rem',
                                background: 'rgba(0, 0, 0, 0.7)', // Dark background for contrast
                                border: '1px solid rgba(0, 0, 0, 0.1)',
                                borderRadius: '50px',
                                color: '#fff',
                                fontFamily: 'Space Mono, monospace',
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                backdropFilter: 'blur(5px)',
                                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#bd00ff';
                                e.currentTarget.style.color = '#fff';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'rgba(0, 0, 0, 0.7)';
                                e.currentTarget.style.color = '#fff';
                            }}
                        >
                            <Camera size={14} /> View as Photographer
                        </button>

                        <button
                            onClick={() => navigate('/attendee/login')}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '8px',
                                padding: '0.6rem 1.2rem',
                                background: 'rgba(0, 0, 0, 0.7)', // Dark background for contrast
                                border: '1px solid rgba(0, 0, 0, 0.1)',
                                borderRadius: '50px',
                                color: '#fff',
                                fontFamily: 'Space Mono, monospace',
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                backdropFilter: 'blur(5px)',
                                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#ffd700';
                                e.currentTarget.style.color = '#000';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'rgba(0, 0, 0, 0.7)';
                                e.currentTarget.style.color = '#fff';
                            }}
                        >
                            <User size={14} /> View as Attendee
                        </button>
                    </div>

                    <div className="hero-grid">
                        <div className="hero-content">
                            <div className="hero-badge">
                                Event Photography System
                            </div>
                            <h1 className="hero-title">
                                The Future of <br />
                                <span className="hero-title-italic"><TypingText text="Memories" delay={500} speed={100} /></span>
                            </h1>
                            <p className="hero-description">
                                Automate photo collection, facial recognition, and instant distribution.
                                No more manual sorting. Just pure, AI-driven magic.
                            </p>
                            <div className="hero-buttons">
                                <button className="btn-primary" onClick={() => navigate('/event-registration')}>
                                    Start Registration
                                </button>
                                <button className="btn-secondary" onClick={() => document.getElementById('showcase').scrollIntoView({ behavior: 'smooth' })}>
                                    Explore Engine
                                </button>
                            </div>
                        </div>

                        {/* Visual Helper (Reusing Hero Logic) */}
                        <div className="hero-image-container hero-element-entrance">
                            <div className="hero-image-box dark-mode">
                                <div className="scan-line-overlay" />
                                <img
                                    src={heroImage}
                                    alt="AI Vision Camera"
                                    className="hero-image-content hero-image-animate"
                                    style={{ objectFit: 'cover', padding: '0', background: 'transparent' }}
                                />
                            </div>
                            {/* Decorative Elements */}
                            <div className="floating-card">
                                <div className="floating-card-icon">📸</div>
                                <div style={{ marginTop: '0.5rem' }}><TypingText text="Capturing..." delay={2000} /></div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Feature Showcase Section */}
            <section id="showcase" className="features-section">
                <div className="section-grid-bg" />
                <div className="container">
                    <ScrollReveal>
                        <div className="section-header">
                            <div className="section-title-row">
                                <h2 className="section-title">
                                    <TypingText text="Core" delay={200} speed={80} /> <span className="italic-text"><TypingText text="Capabilities" delay={800} speed={80} /></span>
                                </h2>
                                <div className="section-badge">
                                    <span className="badge-dot" />
                                    Production Ready
                                </div>
                            </div>
                            <p className="section-subtitle">
                                Built for scale. Designed for privacy. Engineered for speed.
                            </p>
                        </div>
                    </ScrollReveal>

                    <div className="features-grid">
                        {features.map((feature, index) => (
                            <ScrollReveal key={feature.number} delay={index * 100}>
                                <div className="feature-card">
                                    <div className="feature-header">
                                        <span className="feature-number">{feature.number}</span>
                                        <div className="feature-arrow">→</div>
                                    </div>
                                    <h3 className="feature-title">
                                        <ScrambleText text={feature.title} delay={200} />
                                    </h3>
                                    <p className="feature-description">{feature.description}</p>
                                </div>
                            </ScrollReveal>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="landing-footer">
                <div className="container">
                    <div className="footer-bottom">
                        <div className="footer-tagline">
                            <TypingText text="Designed by DNA" delay={100} speed={50} />
                        </div>
                        <div className="footer-socials">
                            <span>&copy; 2026 AI Vision. Experimental Build.</span>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}

export default EventLandingPage;
