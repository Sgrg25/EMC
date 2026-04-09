import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Users,
    Download,
    Cake,
    HandHeart,
    Building2,
    Heart,
    GraduationCap,
    Award,
    Plus,
    Link2,
    Upload,
    Image,
    ScanFace,
    Link as LinkIcon,
    Facebook,
    Instagram,
    Linkedin,
    Youtube,
    ChevronDown,
    Menu,
    X,
} from 'lucide-react';

const HeaderPicture = '/images/LP_1.jpeg';
const EventPhotographers = '/images/women-wearing-hijab-having-good-time.jpeg';
const ContactUsPhoto = '/images/contact_us.jpeg';
const SharukhanPhoto = '/images/sharukh.jpeg';
const AdrianPhoto = '/images/adrian.png';
const MithulPhoto = '/images/mithul.png';
const Logo = '/images/logo.png';

import './landing-photo.css';
import GenerateAccessAndShare from './landing-tabs/GenerateAccessAndShare';
import UploadTab from './landing-tabs/UploadTab';
import ViewGallery from './landing-tabs/ViewGallery';

const scaleCards = [
    { icon: Cake, title: 'Birthdays', desc: 'From party to perfect memories in minutes.' },
    { icon: HandHeart, title: 'Social Circle', desc: 'Bring your entire group into one seamless photo flow.' },
    { icon: Building2, title: 'Corporate Events', desc: 'Deliver organized albums with smart attendee access.' },
    { icon: Heart, title: 'Wedding', desc: 'Relive your big day effortlessly with private sharing.' },
    { icon: GraduationCap, title: 'Convocations', desc: 'Honor milestones with easy access to unforgettable moments.' },
    { icon: Award, title: 'Award Ceremonies', desc: 'Capture every winner with instant, secure delivery.' },
];

const orangeCards = [
    { icon: Image, title: 'Turn Moments into Memories', desc: 'Capture today. Cherish forever. Discover every photo in seconds.' },
    { icon: ScanFace, title: 'AI Face Verification', desc: 'Secure, fast, and accurate face ID matching in seconds.' },
    { icon: Users, title: 'Made for Every Event', desc: 'Works perfectly for birthdays, social events, and everything in between.' },
];

const guestFlow = [
    { icon: LinkIcon, title: 'Open Event Link', desc: 'A quick link is shared via WhatsApp, SMS, or email.' },
    { icon: ScanFace, title: 'One Selfie, Instant Photo Match', desc: 'Upload a selfie and see your photos instantly.' },
    { icon: Users, title: 'Photos, Instantly Matched', desc: 'AI gives you only the photos that include your face.' },
    { icon: Download, title: 'Download in Seconds', desc: 'Quick zip download so your event shots are always close.' },
];

const testimonials = [
    {
        name: 'Sharukhan',
        role: 'Event Organizer, Hyderabad',
        quote: 'Managing event photos was effortless and organized. Our guests found their pictures instantly.',
        img: SharukhanPhoto,
        rating: 4,
    },
    {
        name: 'Adrian',
        role: 'Staff Organizer, Bengaluru',
        quote: 'Event photos were shared smoothly and securely. Employees accessed their memories in seconds.',
        img: AdrianPhoto,
        rating: 4,
    },
    {
        name: 'Mithul',
        role: 'Wedding Organizer, TamilNadu',
        quote: 'Photo sharing during the wedding was stress-free. Families easily discovered and cherished their special moments.',
        img: MithulPhoto,
        rating: 4,
    },
];

const faqs = [
    {
        question: 'How accurate is the face recognition?',
        answer: 'Our advanced AI model uses deep learning to identify faces with over 99% accuracy, even in challenging lighting conditions or different angles.'
    },
    {
        question: 'Can I see my photos instantly?',
        answer: 'Yes! As soon as the organizer uploads the photos, our AI processes them in real-time, allowing you to find yours within seconds.'
    },
    {
        question: 'How does it find my photos?',
        answer: 'Simply upload a selfie when you access the event link. Our system matches your face against all event photos and creates a personalized gallery just for you.'
    },
    {
        question: 'Does it work without internet?',
        answer: 'The platform requires an internet connection to upload, process, and download photos. Organizers can batch upload once they are back online if needed.'
    },
    {
        question: 'How many people can use it at once?',
        answer: 'Our cloud-based architecture is designed to handle thousands of simultaneous users, making it perfect for large-scale events, weddings, and corporate gatherings.'
    },
    {
        question: 'Can I sell photos through the app?',
        answer: 'Currently, the platform focuses on seamless sharing and instant delivery. Please contact our team for specialized photography business solutions.'
    },
];

// Animation Variants
const fadeInUp = {
    initial: { opacity: 0, y: 30 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.6, ease: 'easeOut' },
};

const staggerContainer = {
    initial: {},
    whileInView: {
        transition: {
            staggerChildren: 0.15,
        },
    },
    viewport: { once: true },
};

const slideInLeft = {
    initial: { opacity: 0, x: -50 },
    whileInView: { opacity: 1, x: 0 },
    viewport: { once: true },
    transition: { duration: 0.7, ease: 'easeOut' },
};

const slideInRight = {
    initial: { opacity: 0, x: 50 },
    whileInView: { opacity: 1, x: 0 },
    viewport: { once: true },
    transition: { duration: 0.7, ease: 'easeOut' },
};

function LandingPage() {
    const navigate = useNavigate();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [showLoginHint, setShowLoginHint] = useState(false);

    const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
    const closeMenu = () => setIsMenuOpen(false);

    // ── Carousel state ──────────────────────────────────────────────────────
    const [activeTabIdx, setActiveTabIdx] = useState(0);
    const [prevTabIdx,   setPrevTabIdx]   = useState(null);
    const [direction,    setDirection]    = useState('left');
    const [animating,    setAnimating]    = useState(false);

    // Refs keep the latest values accessible inside the setInterval closure
    const activeTabIdxRef = useRef(0);
    const animatingRef    = useRef(false);
    const intervalRef     = useRef(null);

    const goToTab = useCallback((nextIdx, dir) => {
        if (animatingRef.current || nextIdx === activeTabIdxRef.current) return;
        setPrevTabIdx(activeTabIdxRef.current);
        setDirection(dir);
        setAnimating(true);
        setActiveTabIdx(nextIdx);
        animatingRef.current    = true;
        activeTabIdxRef.current = nextIdx;
        setTimeout(() => {
            animatingRef.current = false;
            setAnimating(false);
        }, 350);
    }, []);

    const startAutoPlay = useCallback(() => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        intervalRef.current = setInterval(() => {
            if (animatingRef.current) return;
            goToTab((activeTabIdxRef.current + 1) % 4, 'left');
        }, 15000);
    }, [goToTab]);

    const handleTabClick = useCallback((idx) => {
        if (animatingRef.current || idx === activeTabIdxRef.current) return;
        goToTab(idx, idx > activeTabIdxRef.current ? 'left' : 'right');
        startAutoPlay(); // reset the 3-second timer
    }, [goToTab, startAutoPlay]);
    // ────────────────────────────────────────────────────────────────────────

    const [contactData, setContactData] = useState({
        name: '',
        email: '',
        message: ''
    });
    const [contactStatus, setContactStatus] = useState(null); // 'sending', 'success', 'error'

    const handleContactChange = (e) => {
        setContactData({ ...contactData, [e.target.name]: e.target.value });
    };

    const handleContactSubmit = async (e) => {
        e.preventDefault();
        setContactStatus('sending');
        try {
            const response = await fetch('http://localhost:3001/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(contactData)
            });
            if (response.ok) {
                setContactStatus('success');
                setContactData({ name: '', email: '', message: '' });
                setTimeout(() => setContactStatus(null), 5000);
            } else {
                setContactStatus('error');
                setTimeout(() => setContactStatus(null), 5000);
            }
        } catch (err) {
            setContactStatus('error');
            setTimeout(() => setContactStatus(null), 5000);
        }
    };

    const handleInteraction = () => {
        setShowLoginHint(true);
        // Popup will auto-hide via useEffect or manual timer
    };

    useEffect(() => {
        if (showLoginHint) {
            const timer = setTimeout(() => setShowLoginHint(false), 5000);
            return () => clearTimeout(timer);
        }
    }, [showLoginHint]);

    // Auto-play: start on mount, clean up on unmount
    useEffect(() => {
        startAutoPlay();
        return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    }, [startAutoPlay]);

    const renderTabContent = (idx) => {
        if (idx === 0) return (
            <div className="setup-grid">
                <motion.div className="setup-image-box" {...slideInLeft}>
                    <img src={EventPhotographers} alt="Event photographers" />
                    <h3>Set up your Event in minutes.</h3>
                    <p>Set-up your Event page in minutes, no tech skills required.</p>
                </motion.div>
                <motion.form
                    className="event-form"
                    onSubmit={(e) => e.preventDefault()}
                    onClick={handleInteraction}
                    {...slideInRight}
                >
                    <div className="event-form-inner">
                        <label>Event Name<input type="text" readOnly placeholder="" onClick={handleInteraction} onFocus={handleInteraction} /></label>
                        <label>Date<input type="date" readOnly onClick={handleInteraction} onFocus={handleInteraction} /></label>
                        <label>Time<input type="time" readOnly onClick={handleInteraction} onFocus={handleInteraction} /></label>
                        <label>Venue / Location<select disabled onClick={handleInteraction} onFocus={handleInteraction}><option> </option></select></label>
                        <label>Occasion Type<select disabled onClick={handleInteraction} onFocus={handleInteraction}><option> </option></select></label>
                        <AnimatePresence>
                            {showLoginHint && (
                                <motion.div
                                    className="form-login-hint"
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                >
                                    Please login as a Organizer or contact the team from the form below!
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </motion.form>
            </div>
        );
        if (idx === 1) return <GenerateAccessAndShare isAnimating={animating} handleInteraction={handleInteraction} showLoginHint={showLoginHint} />;
        if (idx === 2) return <UploadTab isAnimating={animating} handleInteraction={handleInteraction} showLoginHint={showLoginHint} />;
        if (idx === 3) return <ViewGallery isAnimating={animating} handleInteraction={handleInteraction} showLoginHint={showLoginHint} />;
        return null;
    };

    return (
        <div className="photo-landing">
            <section className="landing-hero" id="top" style={{ backgroundImage: `url(${HeaderPicture})` }}>
                <div className="landing-hero-overlay" />
                <header className="landing-hero-header">
                    <motion.div
                        className="brand-wrap"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5 }}
                        style={{
                            background: 'rgba(255, 255, 255, 0.1)',
                            backdropFilter: 'blur(10px)',
                            WebkitBackdropFilter: 'blur(10px)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            borderRadius: '16px',
                            padding: '8px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 4px 30px rgba(0, 0, 0, 0.1)'
                        }}
                    >
                        <img src={Logo} alt="Logo" className="brand-logo-img" style={{ height: '40px', objectFit: 'contain' }} />
                    </motion.div>

                    <button
                        className="mobile-nav-toggle"
                        onClick={toggleMenu}
                        aria-label="Toggle navigation menu"
                    >
                        {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
                    </button>

                    <motion.nav
                        className={`landing-hero-nav ${isMenuOpen ? 'active' : ''}`}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                    >
                        <a href="#top" onClick={closeMenu}>Key</a>
                        <a href="#how-it-works" onClick={closeMenu}>How it works</a>
                        <a href="#features" onClick={closeMenu}>Features</a>
                        <a href="#testimonials" onClick={closeMenu}>Testimonials</a>
                        <a href="#faq" onClick={closeMenu}>FAQs</a>
                        <a href="#contact" onClick={closeMenu}>Contact Us</a>
                    </motion.nav>
                </header>

                <div className="landing-hero-content">
                    <motion.h1
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                    >
                        One upload transforms every moment into lasting memories.
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
                    >
                        Our AI-powered solution lets organizers share photos effortlessly {<br />} while attendees discover their best moments in seconds.
                    </motion.p>
                    <motion.div
                        className="landing-hero-bottom-row"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
                    >
                        <button className="cta-primary" onClick={() => navigate('/organizer/login')}>Organize Event</button>
                        <div className="landing-hero-socials">
                            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer"><Facebook size={16} /></a>
                            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer"><Linkedin size={16} /></a>
                            <a href="https://youtube.com" target="_blank" rel="noopener noreferrer"><Youtube size={16} /></a>
                            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer"><Instagram size={16} /></a>
                        </div>
                    </motion.div>
                </div>
            </section>

            <section className="section section-light" id="features">
                <motion.h2 className="section-title" {...fadeInUp}>Made for Every Scale of Celebration</motion.h2>
                <motion.div
                    className="scale-grid"
                    variants={staggerContainer}
                    initial="initial"
                    whileInView="whileInView"
                    viewport={{ once: true }}
                >
                    {scaleCards.map(({ icon: Icon, title, desc }) => (
                        <motion.article className="scale-card" key={title} variants={fadeInUp}>
                            <Icon className="scale-icon" size={20} />
                            <h3>{title}</h3>
                            <p>{desc}</p>
                        </motion.article>
                    ))}
                </motion.div>

                <motion.div
                    className="action-row"
                    {...fadeInUp}
                    transition={{ delay: 0.3 }}
                >
                    <button
                        className={`action-btn${activeTabIdx === 0 ? ' action-btn-create' : ''}`}
                        onClick={() => handleTabClick(0)}
                    ><Plus size={18} /> Create</button>
                    <button
                        className={`action-btn${activeTabIdx === 1 ? ' action-btn-create' : ''}`}
                        onClick={() => handleTabClick(1)}
                    ><Link2 size={18} /> Generate Access &amp; Share</button>
                    <button
                        className={`action-btn${activeTabIdx === 2 ? ' action-btn-create' : ''}`}
                        onClick={() => handleTabClick(2)}
                    ><Upload size={18} /> Upload</button>
                    <button
                        className={`action-btn${activeTabIdx === 3 ? ' action-btn-create' : ''}`}
                        onClick={() => handleTabClick(3)}
                    ><Image size={18} /> View Gallery</button>
                </motion.div>

                {/* ── Slide Carousel ── */}
                <div className="slide-carousel">
                    {/* Transparent click-blocker — active only during the 350ms transition */}
                    {animating && (
                        <div style={{
                            position: 'absolute',
                            top: 0, left: 0, right: 0, bottom: 0,
                            zIndex: 999,
                            background: 'transparent',
                            cursor: 'not-allowed',
                        }} />
                    )}
                    {animating && prevTabIdx !== null && (
                        <div className={`slide-layer-exit ${direction === 'left' ? 'slide-exit-to-left' : 'slide-exit-to-right'}`}>
                            {renderTabContent(prevTabIdx)}
                        </div>
                    )}
                    <div className={animating ? (direction === 'left' ? 'slide-enter-from-right' : 'slide-enter-from-left') : ''}>
                        {renderTabContent(activeTabIdx)}
                    </div>
                </div>
            </section>

            <section className="section section-orange">
                <motion.h2 className="section-title white" {...fadeInUp}>The Ultimate Event Photo {<br />} Sharing Experience</motion.h2>
                <motion.div
                    className="orange-grid"
                    variants={staggerContainer}
                    initial="initial"
                    whileInView="whileInView"
                    viewport={{ once: true }}
                >
                    {orangeCards.map(({ icon: Icon, title, desc }) => (
                        <motion.article className="orange-card" key={title} variants={fadeInUp}>
                            <Icon size={20} />
                            <h3>{title}</h3>
                            <p>{desc}</p>
                        </motion.article>
                    ))}
                </motion.div>
            </section>

            <section className="section section-light" id="how-it-works">
                <motion.h2 className="section-title" {...fadeInUp}>How Guests Get Their Photos ?</motion.h2>
                <motion.div
                    className="flow-grid"
                    variants={staggerContainer}
                    initial="initial"
                    whileInView="whileInView"
                    viewport={{ once: true }}
                >
                    {guestFlow.map(({ icon: Icon, title, desc }) => (
                        <motion.article className="flow-card" key={title} variants={fadeInUp}>
                            <Icon size={20} />
                            <h3>{title}</h3>
                            <p>{desc}</p>
                        </motion.article>
                    ))}
                </motion.div>
            </section>

            <section className="section section-light" id="testimonials">
                <motion.h2 className="section-title" {...fadeInUp}>Hear from our Users</motion.h2>
                <motion.div
                    className="testimonial-grid"
                    variants={staggerContainer}
                    initial="initial"
                    whileInView="whileInView"
                    viewport={{ once: true }}
                >
                    {testimonials.map((item) => (
                        <motion.article className="testimonial" key={item.name} variants={fadeInUp}>
                            <img src={item.img} alt={item.name} />
                            <h3>{item.name}</h3>
                            <p className="role">{item.role}</p>
                            <div className="testimonial-stars" aria-label={`${item.rating} out of 5 stars`}>
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <span key={star} className={`star ${star <= item.rating ? 'filled' : 'empty'}`}>
                                        {star <= item.rating ? '★' : '☆'}
                                    </span>
                                ))}
                            </div>
                            <p className="testimonial-quote">{item.quote}</p>
                        </motion.article>
                    ))}
                </motion.div>
            </section>

            <section className="section section-orange" id="faq">
                <motion.h2 className="section-title white" {...fadeInUp}>Frequently Asked Questions</motion.h2>
                <motion.div
                    className="faq-grid"
                    variants={staggerContainer}
                    initial="initial"
                    whileInView="whileInView"
                    viewport={{ once: true }}
                >
                    {faqs.map(({ question, answer }) => (
                        <motion.details key={question} className="faq-item" variants={fadeInUp}>
                            <summary>
                                <span>{question}</span>
                                <ChevronDown size={16} />
                            </summary>
                            <p>{answer}</p>
                        </motion.details>
                    ))}
                </motion.div>
            </section>

            <section className="section section-light" id="contact">
                <motion.h2 className="section-title" {...fadeInUp}>Contact Us</motion.h2>
                <div className="contact-grid">
                    <motion.img
                        className="contact-image"
                        src={ContactUsPhoto}
                        alt="Contact representative"
                        {...slideInLeft}
                    />
                    <motion.form
                        className="contact-form"
                        onSubmit={handleContactSubmit}
                        {...slideInRight}
                    >
                        <h3>Get in touch</h3>
                        <p>We'd love to hear from you!</p>
                        <label>Name<input type="text" name="name" value={contactData.name} onChange={handleContactChange} required placeholder="Your full name" /></label>
                        <label>Your email<input type="email" name="email" value={contactData.email} onChange={handleContactChange} required placeholder="Your email address" /></label>
                        <label>Your message<textarea name="message" value={contactData.message} onChange={handleContactChange} required rows="5" placeholder="Your message here" /></label>
                        <button type="submit" className="cta-primary" disabled={contactStatus === 'sending'}>
                            {contactStatus === 'sending' ? 'Sending...' : 'Submit'}
                        </button>
                        
                        <AnimatePresence>
                            {contactStatus === 'success' && (
                                <motion.p 
                                    className="contact-feedback success"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                >
                                    Message sent successfully!
                                </motion.p>
                            )}
                            {contactStatus === 'error' && (
                                <motion.p 
                                    className="contact-feedback error"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                >
                                    Failed to send message. Please try again.
                                </motion.p>
                            )}
                        </AnimatePresence>
                    </motion.form>
                </div>
            </section>

            <footer className="landing-footer">
                <div className="footer-grid">
                    <motion.div {...fadeInUp}>
                        <img src={Logo} alt="Logo" className="footer-logo-img" style={{ width: '120px', marginBottom: '1rem' }} />
                        <p>Smart AI photo sharing for events, with secure attendee access and fast delivery.</p>
                        <div className="footer-socials">
                            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer"><Facebook size={15} /></a>
                            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer"><Linkedin size={15} /></a>
                            <a href="https://youtube.com" target="_blank" rel="noopener noreferrer"><Youtube size={15} /></a>
                            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer"><Instagram size={15} /></a>
                        </div>
                    </motion.div>
                    <motion.div {...fadeInUp} transition={{ delay: 0.1 }}>
                        <h4>FOR ORGANIZERS</h4>
                        <a href="#features">Birthdays</a>
                        <a href="#features">Weddings</a>
                        <a href="#features">Corporate Events</a>
                        <a href="#features">Convocations</a>
                        <a href="#features">Award Ceremonies</a>
                    </motion.div>
                    <motion.div {...fadeInUp} transition={{ delay: 0.2 }}>
                        <h4>QUICK LINKS</h4>
                        <a href="/organizer/login">Create Event</a>
                        <a href="#how-it-works">How It Works</a>
                        <a href="#contact">Contact Us</a>
                    </motion.div>
                    <motion.div {...fadeInUp} transition={{ delay: 0.3 }}>
                        <h4>SUPPORT</h4>
                        <a href="#contact">Help Center</a>
                        <a href="#faq">FAQ</a>
                        <a href="#">Terms &amp; Condition</a>
                        <a href="#">Privacy Policy</a>
                    </motion.div>
                </div>
            </footer>
            {/* <div className="copyright">© 2026 Developed by Aiden</div> */}
            <div 
                onClick={() => navigate('/attendee-registration')}
                style={{ position: 'fixed', bottom: 0, left: 0, width: '20px', height: '20px', cursor: 'default', zIndex: 9999, background: 'transparent' }}
                title=" "
            />
            <div 
                onClick={() => navigate('/attendee/login')}
                style={{ position: 'fixed', bottom: 0, right: 0, width: '20px', height: '20px', cursor: 'default', zIndex: 9999, background: 'transparent' }}
                title=" "
            />
        </div >
    );
}

export default LandingPage;

