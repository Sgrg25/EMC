import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import '../landing.css';
import heroImage from '../assets/hero-abstract.jpg';
import HeroBackground from '../components/landing/HeroBackground';
import TypingText from '../components/TypingText';
import ScrambleText from '../components/ScrambleText';
import FocusText from '../components/FocusText';

// ScrollReveal component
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

// Features data
const features = [
    { number: "01", title: "Language Models", description: "State-of-the-art LLM integrations with OpenAI, Anthropic, and open-source alternatives. Fine-tuning pipelines included." },
    { number: "02", title: "Computer Vision", description: "Object detection, image segmentation, and video analysis. Pre-trained models ready for production deployment." },
    { number: "03", title: "Multimodal AI", description: "Combine text, image, audio, and video processing in unified pipelines. Cross-modal reasoning out of the box." },
    { number: "04", title: "Edge Deployment", description: "Optimized inference for edge devices. Quantization, pruning, and ONNX export with a single command." },
];

// Frameworks data
// Supported Models data
const frameworks = [
    { name: "Face Recognition", category: "Biometrics" },
    { name: "Face Clustering", category: "Unsupervised" },
    { name: "Object Detection", category: "Computer Vision" },
    { name: "Terrorism Detection", category: "Security" },
    { name: "Exam Cheating", category: "Education" },
    { name: "Emotion Recognition", category: "Behavioral" },
    { name: "Weapon Detection", category: "Safety" },
    { name: "Crowd Analytics", category: "Surveillance" },
];

// Neural Particle Effect Component
function NeuralParticles() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        let animationFrameId;
        let particles = [];
        const particleCount = 40;
        const connectionDistance = 100;

        // Resize canvas
        const resize = () => {
            const parent = canvas.parentElement;
            if (parent) {
                canvas.width = parent.clientWidth;
                canvas.height = parent.clientHeight;
            }
        };

        window.addEventListener('resize', resize);
        resize();

        // Particle class
        class Particle {
            constructor() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.vx = (Math.random() - 0.5) * 0.5;
                this.vy = (Math.random() - 0.5) * 0.5;
                this.size = Math.random() * 2 + 1;
            }

            update() {
                this.x += this.vx;
                this.y += this.vy;

                // Bounce off edges
                if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
                if (this.y < 0 || this.y > canvas.height) this.vy *= -1;
            }

            draw() {
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'; // Dark particles
                ctx.fill();
            }
        }

        // Initialize particles
        for (let i = 0; i < particleCount; i++) {
            particles.push(new Particle());
        }

        // Animation loop
        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Draw connections
            ctx.strokeStyle = 'rgba(54, 212, 6, 0.91)'; // Cyan connections
            ctx.lineWidth = 1;

            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < connectionDistance) {
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.stroke();
                    }
                }
            }

            // Update and draw particles
            particles.forEach(p => {
                p.update();
                p.draw();

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(0, 158, 197, 1)'; // Cyan particles
                ctx.fill();
            });

            animationFrameId = requestAnimationFrame(animate);
        };

        animate();

        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="neural-particles"
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 10
            }}
        />
    );
}

function LandingPage() {
    const navigate = useNavigate();
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 50);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <div className="landing-page">
            {/* Neural Background - Fixed */}
            <div className="neural-background">
                <div className="scan-line-container">
                    <div className="scan-line" />
                </div>
                <svg className="grid-pattern">
                    <defs>
                        <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="currentColor" strokeWidth="0.5" />
                        </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#grid)" />
                </svg>
                <div className="glow-orb glow-orb-1" />
                <div className="glow-orb glow-orb-2" />
            </div>

            {/* Header */}
            <header className={`landing-header ${scrolled ? 'scrolled' : ''}`}>
                <div className="header-container">
                    <div className="header-brand">
                        <span className="brand-dot" />
                        <span>AI_FRAMEWORKS</span>
                    </div>
                    <nav className="header-nav">
                        <a href="#" onClick={(e) => { e.preventDefault(); navigate('/events'); }}>Events</a>
                        <a href="#features">Features</a>
                        <a href="#frameworks">Frameworks</a>
                        <a href="#docs">Docs</a>
                        <button onClick={() => navigate('/event-registration')} className="btn-primary-sm">
                            Get Started
                        </button>
                    </nav>
                </div>
            </header>

            {/* Hero Section */}
            <section className="hero-section" style={{ position: 'relative', overflow: 'hidden' }}>
                <HeroBackground />
                <div className="container" style={{ position: 'relative', zIndex: 1 }}>
                    <div className="hero-grid">
                        {/* Left Content */}
                        <div className="hero-content">
                            {/* 1. Badge: Subtle entrance after background settles slightly (0.5s) */}
                            <div className="hero-badge animate-fade-in" style={{ animationDelay: '0.5s' }}>
                                <TypingText text="v2.0 — Now with multimodal support" delay={600} speed={40} />
                            </div>

                            {/* 2. Main Title: Starts focusing (0.8s) */}
                            <h1 className="hero-title">
                                <TypingText text="Build AI." delay={800} speed={120} />
                                <br />
                                <div className="hero-title-italic" style={{ display: 'inline-block' }}>
                                    {/* 3. Sub Title: Hits right after Image appears (1.8s) */}
                                    <TypingText text="Faster." delay={1800} speed={120} />
                                </div>
                            </h1>

                            {/* 5. Description: Ease in after titles are done (2.4s) */}
                            <p className="hero-description animate-fade-in" style={{ animationDelay: '2.4s' }}>
                                A unified collection of production-ready AI frameworks.
                                <br />
                                From LLMs to computer vision, deploy intelligent systems with minimal friction.
                            </p>

                            {/* 6. Buttons: The call to action (2.6s) */}
                            <div className="hero-buttons animate-fade-in" style={{ animationDelay: '2.6s' }}>
                                <button onClick={() => navigate('/models')} className="btn-primary">
                                    Explore Frameworks
                                </button>
                                <button onClick={() => navigate('/dashboard')} className="btn-secondary">
                                    View Dashboard
                                </button>
                            </div>

                            {/* 7. Stats: Validation (2.8s) */}
                            <div className="hero-stats animate-fade-in" style={{ animationDelay: '2.8s' }}>
                                <div className="stat-item">
                                    <span className="stat-value">50+</span>
                                    <span className="stat-label">frameworks</span>
                                </div>
                                <div className="stat-divider" />
                                <div className="stat-item">
                                    <span className="stat-value">10M+</span>
                                    <span className="stat-label">downloads</span>
                                </div>
                                <div className="stat-divider" />
                                <div className="stat-item">
                                    <span className="stat-value">99.9%</span>
                                    <span className="stat-label">uptime</span>
                                </div>
                            </div>
                        </div>

                        {/* 4. Hero Visual: Slides in while "Faster" is typing (1.4s) */}
                        {/* Giving space for the text to grab attention first */}
                        <div className="hero-image-container animate-fade-in" style={{ animationDelay: '1.4s' }}>
                            <div className="hero-image-box">
                                <div className="hero-image-content">
                                    <img
                                        src={heroImage}
                                        alt="AI Neural Network Visualization"
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                    <NeuralParticles />
                                    <div className="scan-line-overlay" />
                                </div>
                            </div>

                            {/* Floating Card: Final detail (3.0s) */}
                            <div className="floating-card" style={{ animation: 'float 3s ease-in-out infinite, fadeInUp 1.2s cubic-bezier(0.25, 0.46, 0.45, 0.94) 3.0s forwards', opacity: 0 }}>
                                <div className="floating-card-icon">↗</div>
                                <div><TypingText text="AI Systems" delay={3200} speed={80} /></div>
                            </div>

                            {/* Decorative nodes */}
                            <div className="node node-1" />
                            <div className="node node-2" />
                            <div className="node node-3" />
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section id="features" className="features-section">
                <div className="section-grid-bg" />
                <div className="container">
                    <ScrollReveal>
                        <div className="section-header-row">
                            <div className="section-header">
                                <h2 className="section-title">
                                    <TypingText text="What's" delay={200} speed={80} /> <span className="italic-text"><TypingText text="inside" delay={800} speed={80} /></span>
                                </h2>
                                <p className="section-subtitle">
                                    Everything you need to build, train, and deploy AI systems at scale.
                                </p>
                            </div>
                            <div className="section-badge">
                                <span className="badge-dot" />
                                Production Ready
                            </div>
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

            {/* Frameworks Section */}
            <section id="frameworks" className="frameworks-section">
                <div className="container">
                    <ScrollReveal>
                        <div className="section-header-row">
                            <div className="section-header">
                                <h2 className="section-title">
                                    <TypingText text="Supported" delay={200} speed={80} /> <span className="italic-text"><TypingText text="Models" delay={1000} speed={80} /></span>
                                </h2>
                                <p className="section-subtitle">
                                    Seamless integration with the tools you already use.
                                </p>
                            </div>
                            <div className="section-badge">
                                <span className="badge-dot" />
                                50+ integrations available
                            </div>
                        </div>
                    </ScrollReveal>

                    <div className="frameworks-grid">
                        {frameworks.map((framework, index) => (
                            <ScrollReveal key={framework.name} delay={index * 50}>
                                <div className="framework-card">
                                    <div className="framework-header">
                                        <span className="framework-number">{String(index + 1).padStart(2, "0")}</span>
                                        <span className="framework-tag">
                                            {framework.category}
                                        </span>
                                    </div>
                                    <h3 className="framework-name">
                                        <FocusText text={framework.name} delay={200} />
                                    </h3>
                                </div>
                            </ScrollReveal>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer id="docs" className="landing-footer">
                <div className="container">
                    <div className="footer-grid">
                        <div className="footer-brand-section">
                            <div className="footer-brand">AI_FRAMEWORKS</div>
                            <p className="footer-description">
                                AI infrastructure for the next generation of intelligent applications.
                            </p>
                            <div className="footer-socials">
                                <a href="#">GitHub</a>
                                <a href="#">Discord</a>
                                <a href="#">Twitter</a>
                            </div>
                        </div>
                        <div className="footer-links">
                            <h4>Resources</h4>
                            <ul>
                                <li><a href="#">Documentation</a></li>
                                <li><a href="#">API Reference</a></li>
                                <li><a href="#">Examples</a></li>
                                <li><a href="#">Changelog</a></li>
                            </ul>
                        </div>
                        <div className="footer-links">
                            <h4>Company</h4>
                            <ul>
                                <li><a href="#">About</a></li>
                                <li><a href="#">Blog</a></li>
                                <li><a href="#">Careers</a></li>
                                <li><a href="#">Contact</a></li>
                            </ul>
                        </div>
                    </div>
                    <div className="footer-bottom">
                        <div>© 2025 AI Frameworks. All rights reserved.</div>
                        <div className="footer-tagline">Built with precision.</div>
                    </div>
                </div>
            </footer>
        </div>
    );
}

export default LandingPage;
