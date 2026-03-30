import React from 'react';
import { useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
const HeaderPicture = '/images/LP_1.jpeg';
const EventPhotographers = '/images/women-wearing-hijab-having-good-time.jpeg';
const ContactUsPhoto = '/images/contact_us.jpeg';
const SharukhanPhoto = '/images/sharukh.jpeg';
const AdrianPhoto = '/images/adrian.png';
const MithulPhoto = '/images/mithul.png';
const Logo = '/images/logo.png';

import './landing-photo.css';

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
    'How accurate is the face recognition?',
    'Can I see my photos instantly?',
    'How does it find my photos?',
    'Does it work without internet?',
    'How many people can use it at once?',
    'Can I sell photos through the app?',
];

function LandingPage() {
    const navigate = useNavigate();

    return (
        /**  Initial commit*/
        <div className="photo-landing">
            <section className="landing-hero" id="top" style={{ backgroundImage: `url(${HeaderPicture})` }}>
                <div className="landing-hero-overlay" />
                <header className="landing-hero-header">
                    <div className="brand-wrap">
                        <img src={Logo} alt="Logo" className="brand-logo-img" />
                    </div>
                    <nav className="landing-hero-nav">
                        <a href="#top">Key</a>
                        <a href="#how-it-works">How it works</a>
                        <a href="#features">Features</a>
                        <a href="#testimonials">Testimonials</a>
                        <a href="#faq">FAQs</a>
                        <a href="#contact">Contact Us</a>
                    </nav>
                </header>

                <div className="landing-hero-content">
                    <h1>One upload transforms every moment into lasting memories.</h1>
                    <p>
                        Our AI-powered solution lets organizers share photos effortlessly {<br />} while attendees discover their best moments in seconds.
                    </p>
                    <div className="landing-hero-bottom-row">
                        <button className="cta-primary" onClick={() => navigate('/event-registration')}>Organize Event</button>
                        <div className="landing-hero-socials">
                            <Facebook size={16} />
                            <Linkedin size={16} />
                            <Youtube size={16} />
                            <Instagram size={16} />
                        </div>
                    </div>
                </div>
            </section>

            <section className="section section-light" id="features">
                <h2 className="section-title">Made for Every Scale of Celebration</h2>
                <div className="scale-grid">
                    {scaleCards.map(({ icon: Icon, title, desc }) => (
                        <article className="scale-card" key={title}>
                            <Icon className="scale-icon" size={20} />
                            <h3>{title}</h3>
                            <p>{desc}</p>
                        </article>
                    ))}
                </div>

                <div className="action-row">
                    <button className="action-btn action-btn-create"><Plus size={18} /> Create</button>
                    <button className="action-btn"><Link2 size={18} /> Generate Access &amp; Share</button>
                    <button className="action-btn"><Upload size={18} /> Upload</button>
                    <button className="action-btn"><Image size={18} /> View Gallery</button>
                </div>

                <div className="setup-grid">
                    <div className="setup-image-box">
                        <img
                            src={EventPhotographers}
                            alt="Event photographers"
                        />
                        <h3>Set up your Event in minutes.</h3>
                        <p>Set-up your Event page in minutes, no tech skills required.</p>
                    </div>
                    <form className="event-form" onSubmit={(e) => e.preventDefault()}>
                        <label>Event Name<input type="text" placeholder="" /></label>
                        <label>Date<input type="date" /></label>
                        <label>Time<input type="time" /></label>
                        <label>Venue / Location<select><option> </option></select></label>
                        <label>Occasion Type<select><option> </option></select></label>
                    </form>
                </div>
            </section>

            <section className="section section-orange">                
                <h2 className="section-title white">The Ultimate Event Photo {<br />} Sharing Experience</h2>
                <div className="orange-grid">
                    {orangeCards.map(({ icon: Icon, title, desc }) => (
                        <article className="orange-card" key={title}>
                            <Icon size={20} />
                            <h3>{title}</h3>
                            <p>{desc}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section className="section section-light" id="how-it-works">
                <h2 className="section-title">How Guests Get Their Photos ?</h2>
                <div className="flow-grid">
                    {guestFlow.map(({ icon: Icon, title, desc }) => (
                        <article className="flow-card" key={title}>
                            <Icon size={20} />
                            <h3>{title}</h3>
                            <p>{desc}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section className="section section-light" id="testimonials">
                <h2 className="section-title">Hear from our Users</h2>
                <div className="testimonial-grid">
                    {testimonials.map((item) => (
                        <article className="testimonial" key={item.name}>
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
                        </article>
                    ))}
                </div>
            </section>

            <section className="section section-orange" id="faq">
                <h2 className="section-title white">Frequently Asked Questions</h2>
                <div className="faq-grid">
                    {faqs.map((question) => (
                        <details key={question} className="faq-item">
                            <summary>
                                <span>{question}</span>
                                <ChevronDown size={16} />
                            </summary>
                            <p>
                                We tune the workflow for high accuracy and fast delivery. You can configure event-level rules from the organizer panel.
                            </p>
                        </details>
                    ))}
                </div>
            </section>

            <section className="section section-light" id="contact">
                <h2 className="section-title">Contact Us</h2>
                <div className="contact-grid">
                    <img
                        className="contact-image"
                        src={ContactUsPhoto}
                        alt="Contact representative"
                    />
                    <form className="contact-form" onSubmit={(e) => e.preventDefault()}>
                        <h3>Get in touch</h3>
                        <p>We'd love to hear from you!</p>
                        <label>Name<input type="text" placeholder="Your full name" /></label>
                        <label>Your email<input type="email" placeholder="Your email address" /></label>
                        <label>Your message<textarea rows="5" placeholder="Your message here" /></label>
                        <button type="submit" className="cta-primary">Submit</button>
                    </form>
                </div>
            </section>

            <footer className="landing-footer">
                <div className="footer-grid">
                    <div>
                        <img src={Logo} alt="Logo" className="footer-logo-img" style={{ width: '120px', marginBottom: '1rem' }} />
                        <p>Smart AI photo sharing for events, with secure attendee access and fast delivery.</p>
                        <div className="footer-socials">
                            <Facebook size={15} />
                            <Linkedin size={15} />
                            <Youtube size={15} />
                            <Instagram size={15} />
                        </div>
                    </div>
                    <div>
                        <h4>FOR ORGANIZERS</h4>
                        <a href="#">Birthdays</a>
                        <a href="#">Weddings</a>
                        <a href="#">Corporate Events</a>
                        <a href="#">Convocations</a>
                        <a href="#">Award Ceremonies</a>
                    </div>
                    <div>
                        <h4>QUICK LINKS</h4>
                        <a href="#">Create Event</a>
                        <a href="#">How It Works</a>
                        <a href="#">Contact Us</a>
                    </div>
                    <div>
                        <h4>SUPPORT</h4>
                        <a href="#">Help Center</a>
                        <a href="#">FAQ</a>
                        <a href="#">Terms &amp; Condition</a>
                        <a href="#">Privacy Policy</a>
                    </div>
                </div>
            </footer>
            <div className="copyright">© 2026 Global PVT Ltd. All rights reserved worldwide.</div>
        </div>
    );
}

export default LandingPage;
