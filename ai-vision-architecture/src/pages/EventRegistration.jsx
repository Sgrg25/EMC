import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, MapPin, Mail, Phone, Camera, CheckCircle, Download, QrCode, Shield, ArrowLeft, Settings, Share2, X } from 'lucide-react';
import QRCode from 'qrcode';
import { Link, useNavigate } from 'react-router-dom';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import { getEventCover } from '../utils/eventConstants';
import { authAPI } from '../services/api.js';



function EventRegistration() {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState(0);
    const [photographers, setPhotographers] = useState([]);
    const [formData, setFormData] = useState({
        eventName: '',
        eventDate: '',
        eventTime: '',
        eventType: 'wedding',
        facility: '',
        ownerName: '',
        ownerEmail: '',
        ownerPhone: '',
        photographyService: true,
        dataRetention: '3',
        enableFaceDistribution: true,
        enableSelfieRegistration: true,
        photographerId: ''
    });

    const [submitted, setSubmitted] = useState(false);
    const [eventId, setEventId] = useState(null);
    const [qrCodeUrl, setQrCodeUrl] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [inviteEmails, setInviteEmails] = useState('');
    const [isSendingInvites, setIsSendingInvites] = useState(false);
    const [showPayment, setShowPayment] = useState(false);

    useEffect(() => {
        const fetchPhotographers = async () => {
            try {
                const { organizerAPI } = await import('../services/api.js');
                const result = await organizerAPI.getPhotographers();
                if (result?.status === 'success') {
                    console.log("Fetched photographers:", result.photographers);
                    setPhotographers(result.photographers);
                }
            } catch (err) {
                console.error('Failed to fetch photographers:', err);
            }
        };
        fetchPhotographers();
    }, []);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const generateQRCode = async (eventId) => {
        try {
            const registrationUrl = `${window.location.origin}/attendee-registration?eventId=${eventId}`;
            const qrDataUrl = await QRCode.toDataURL(registrationUrl, {
                width: 400,
                margin: 2,
                color: {
                    dark: '#000000',
                    light: '#FFFFFF'
                },
                errorCorrectionLevel: 'H'
            });
            setQrCodeUrl(qrDataUrl);
        } catch (err) {
            console.error('QR Code generation error:', err);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // If not on the last tab, move to the next one instead of submitting
        if (activeTab < 2) {
            setActiveTab(activeTab + 1);
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            const { eventAPI } = await import('../services/api.js');

            const result = await eventAPI.create({
                name: formData.eventName,
                date: formData.eventDate,
                time: formData.eventTime,
                type: formData.eventType,
                facility: formData.facility,
                owner_name: formData.ownerName,
                owner_email: formData.ownerEmail,
                owner_phone: formData.ownerPhone,
                photography_service: formData.photographyService,
                data_retention: formData.dataRetention,
                photographer_id: formData.photographerId
            });

            const newEventId = result?.event_id || result?.id || 'EVT-' + Date.now().toString(36).toUpperCase();
            setEventId(newEventId);

            if (result?.qr_code_path) {
                const apiUrl = 'http://localhost:8000';
                setQrCodeUrl(`${apiUrl}${result.qr_code_path}`);
            } else {
                await generateQRCode(newEventId);
            }

            setShowPayment(true);
        } catch (err) {
            console.error('Event creation error:', err);
            const newEventId = 'EVT-' + Date.now().toString(36).toUpperCase();
            setEventId(newEventId);
            await generateQRCode(newEventId);
            setShowPayment(true);
        } finally {
            setIsSubmitting(false);
        }
    };

    const downloadQRCode = async () => {
        if (qrCodeUrl) {
            try {
                const response = await fetch(qrCodeUrl);
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.download = `event-qr-${eventId}.png`;
                link.href = url;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
            } catch (e) {
                console.error("Download failed", e);
                const link = document.createElement('a');
                link.download = `event-qr-${eventId}.png`;
                link.href = qrCodeUrl;
                link.click();
            }
        }
    };

    const handleShare = async () => {
        const registrationUrl = `${window.location.origin}/attendee-registration?eventId=${eventId}`;
        if (navigator.share) {
            try {
                await navigator.share({
                    title: formData.eventName || 'Event Registration',
                    text: `Register for ${formData.eventName || 'the event'} here:`,
                    url: registrationUrl,
                });
            } catch (error) {
                if (error.name !== 'AbortError') {
                    console.error('Error sharing:', error);
                }
            }
        } else {
            try {
                await navigator.clipboard.writeText(registrationUrl);
                alert('Event link copied to clipboard!');
            } catch (err) {
                console.error('Failed to copy:', err);
            }
        }
    };

    if (showPayment) {
        return (
            <div className="landing-page">
                <HeroBackground />
                <div className="container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 10 }}>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="registration-card"
                        style={{ maxWidth: '1000px', width: '100%', padding: '2.5rem', display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 1.5fr', gap: '3rem' }}
                    >
                        {/* Left Side: Plan Summary */}
                        <div style={{ borderRight: '1px solid rgba(255,255,255,0.1)', paddingRight: '2rem' }}>
                            <div style={{
                                background: 'rgba(255,255,255,0.03)',
                                borderRadius: '16px',
                                padding: '1.5rem',
                                border: '1px solid rgba(255,255,255,0.1)',
                                marginBottom: '2rem'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                                    <div style={{ backgroundColor: '#a3e635', padding: '0.75rem', borderRadius: '12px' }}>
                                        <QrCode color="black" size={24} />
                                    </div>
                                    <div>
                                        <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'white' }}>Event Management Premium Plan</h3>
                                        <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.9rem' }}>₹846.62/month</p>
                                    </div>
                                </div>
                            </div>

                            <div style={{ display: 'grid', gap: '0.75rem', fontSize: '0.9rem', color: 'rgba(255,255,255,0.7)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span>Subtotal (Plan Price):</span>
                                    <span>₹846.60</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span>GST @ 18%:</span>
                                    <span>₹152.40</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span>CGST (9%):</span>
                                    <span>₹76.20</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span>IGST (9%):</span>
                                    <span>₹76.20</span>
                                </div>

                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    paddingTop: '1.5rem',
                                    marginTop: '0.5rem',
                                    borderTop: '1px solid rgba(255,255,255,0.1)',
                                    color: 'white',
                                    fontWeight: 'bold',
                                    fontSize: '1.2rem'
                                }}>
                                    <span>Total Payment</span>
                                    <span style={{ color: '#a3e635' }}>₹999</span>
                                </div>
                            </div>
                        </div>

                        {/* Right Side: Billing Form */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                            <div>
                                <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'white', marginBottom: '1rem' }}>Contact Information</h3>
                                <div style={{ display: 'grid', gap: '1rem' }}>
                                    <input className="form-input" placeholder="Your Name *" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }} />
                                    <input className="form-input" placeholder="Email Address *" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }} />
                                    <input className="form-input" placeholder="Company Name (Optional)" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }} />
                                </div>
                            </div>

                            <div>
                                <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'white', marginBottom: '1rem' }}>Billing Information</h3>
                                <div style={{ display: 'grid', gap: '1rem' }}>
                                    <select className="form-input" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }}>
                                        <option>India</option>
                                    </select>
                                    <input className="form-input" placeholder="Address line 1 *" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }} />
                                    <input className="form-input" placeholder="Address line 2 *" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }} />
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                                        <input className="form-input" placeholder="PIN *" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }} />
                                        <input className="form-input" placeholder="State *" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }} />
                                        <select className="form-input" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }}>
                                            <option>Select s...</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: 'rgba(255,255,255,0.6)' }}>
                                <input type="checkbox" id="terms" />
                                <label htmlFor="terms">I agree to the Terms of Service and Privacy Policy. *</label>
                            </div>

                            <button
                                className="btn-primary"
                                onClick={() => {
                                    setShowPayment(false);
                                    setSubmitted(true);
                                }}
                                style={{
                                    width: '100%',
                                    background: '#a3e635',
                                    color: 'black',
                                    fontWeight: 'bold',
                                    padding: '1rem',
                                    borderRadius: '12px',
                                    fontSize: '1.1rem',
                                    marginTop: '1rem',
                                    boxShadow: '0 4px 20px rgba(163, 230, 53, 0.4)'
                                }}
                            >
                                Save Details & Pay
                            </button>
                            <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem' }}>
                                Powered by <span style={{ fontWeight: 'bold', color: 'rgba(255,255,255,0.6)' }}>Razorpay</span>
                            </p>
                        </div>
                    </motion.div>
                </div>
            </div>
        );
    }

    if (submitted) {
        return (
            <div className="landing-page">
                <HeroBackground />
                <div className="container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 10 }}>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="registration-card"
                        style={{ maxWidth: '600px', width: '100%', textAlign: 'center' }}
                    >
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 200, damping: 15 }}
                            style={{
                                display: 'inline-flex',
                                padding: '1rem',
                                borderRadius: '50%',
                                background: 'hsla(var(--primary) / 0.1)',
                                marginBottom: '1.5rem',
                                border: '1px solid hsl(var(--primary))'
                            }}
                        >
                            <CheckCircle size={48} className="text-primary" />
                        </motion.div>

                        <h2 className="section-title" style={{ fontSize: '2rem', marginBottom: '1rem', color: '#ffffff' }}>
                            Event Created
                        </h2>
                        <p className="hero-description" style={{ marginBottom: '2rem', color: '#ffffff' }}>
                            Your secure event container is ready. Distribute this QR code to attendees.
                        </p>

                        <div style={{
                            width: '100%',
                            height: '160px',
                            borderRadius: '16px',
                            overflow: 'hidden',
                            marginBottom: '2rem',
                            border: '1px solid rgba(255,255,255,0.1)',
                            position: 'relative'
                        }}>
                            <img
                                src={getEventCover(eventId)}
                                alt="Event Cover"
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            <div style={{
                                position: 'absolute', inset: 0,
                                background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
                                display: 'flex', alignItems: 'flex-end', padding: '1rem'
                            }}>
                                <span style={{ color: '#fff', fontWeight: 'bold' }}>{formData.name}</span>
                            </div>
                        </div>

                        <div style={{
                            background: 'white',
                            padding: '1.5rem',
                            borderRadius: '16px',
                            display: 'inline-block',
                            margin: '0 auto 2rem',
                            boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
                        }}>
                            {qrCodeUrl && (
                                <img
                                    src={qrCodeUrl}
                                    alt="Event QR Code"
                                    style={{ display: 'block', width: '250px', height: '250px', borderRadius: '8px' }}
                                />
                            )}
                            <div style={{
                                marginTop: '1rem',
                                fontFamily: 'Space Mono, monospace',
                                color: 'black',
                                fontWeight: 'bold',
                                fontSize: '1rem',
                                letterSpacing: '0.05em'
                            }}>
                                ID: {eventId}
                            </div>
                        </div>


                        <div style={{ display: 'grid', gap: '1rem' }}>
                            <button className="btn-primary" onClick={handleShare} style={{ justifyContent: 'center', width: '100%', background: 'linear-gradient(135deg, #8b5cf6, #d946ef)' }}>
                                <Share2 size={20} style={{ marginRight: '0.5rem' }} />
                                Share Event Access
                            </button>

                            <button className="btn-primary" onClick={() => setShowInviteModal(true)} style={{ justifyContent: 'center', width: '100%', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.2)', color: 'white' }}>
                                <Mail size={20} style={{ marginRight: '0.5rem' }} />
                                Invite via Email
                            </button>

                            <button className="btn-primary" onClick={downloadQRCode} style={{ justifyContent: 'center', width: '100%' }}>
                                <Download size={20} style={{ marginRight: '0.5rem' }} />
                                Download QR Access Code
                            </button>

                            <button
                                className="btn-secondary"
                                onClick={() => {
                                    setSubmitted(false);
                                    setActiveTab(0);
                                    setFormData({ ...formData, eventName: '' });
                                }}
                                style={{
                                    justifyContent: 'center', width: '100%',
                                    background: 'transparent',
                                    border: '1px solid hsl(var(--border))',
                                    color: 'hsl(var(--foreground))'
                                }}
                            >
                                <Camera size={20} style={{ marginRight: '0.5rem' }} />
                                Initialize Another Event
                            </button>

                            <Link to="/organizer/dashboard" style={{ marginTop: '1rem', color: 'hsl(var(--muted-foreground))', textDecoration: 'none', fontSize: '0.9rem' }}>
                                Return to Dashboard
                            </Link>
                        </div>
                    </motion.div>
                </div>

                {/* Email Invitation Modal */}
                <AnimatePresence>
                    {showInviteModal && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            style={{
                                position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                                background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
                                zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                padding: '1rem'
                            }}
                        >
                            <motion.div
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.9, opacity: 0 }}
                                className="registration-card"
                                style={{ width: '100%', maxWidth: '450px', position: 'relative' }}
                            >
                                <button
                                    onClick={() => setShowInviteModal(false)}
                                    style={{
                                        position: 'absolute', top: '1rem', right: '1rem',
                                        background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <X size={24} />
                                </button>

                                <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
                                    <div style={{
                                        display: 'inline-flex', padding: '0.75rem', borderRadius: '50%',
                                        background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.3)',
                                        marginBottom: '1rem'
                                    }}>
                                        <Mail size={24} className="text-primary" />
                                    </div>
                                    <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'white' }}>Invite Attendees</h3>
                                    <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem' }}>
                                        Send registration links to guests instantly.
                                    </p>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Email Addresses</label>
                                    <textarea
                                        className="form-input"
                                        style={{ height: '120px', resize: 'none', fontSize: '0.9rem' }}
                                        placeholder="Enter emails (comma separated)..."
                                        value={inviteEmails}
                                        onChange={(e) => setInviteEmails(e.target.value)}
                                    />
                                    <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', marginTop: '0.5rem' }}>
                                        Separate multiple emails with commas.
                                    </p>
                                </div>

                                <button
                                    className="btn-primary"
                                    style={{ width: '100%', justifyContent: 'center', marginTop: '1.5rem', opacity: isSendingInvites ? 0.7 : 1 }}
                                    onClick={async () => {
                                        if (!inviteEmails.trim() || !eventId) return;

                                        setIsSendingInvites(true);
                                        try {
                                            await authAPI.sendInvitations(inviteEmails, eventId);
                                            console.log("Invites sent successfully");
                                            setShowInviteModal(false);
                                            setInviteEmails('');
                                        } catch (err) {
                                            console.error("Failed to send invites:", err);
                                        } finally {
                                            setIsSendingInvites(false);
                                        }
                                    }}
                                    disabled={isSendingInvites || !inviteEmails.trim()}
                                >
                                    {isSendingInvites ? "Sending..." : "Send Invitations"}
                                </button>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        );
    }

    const tabs = ["Basic Info", "Config", "Details"];

    return (
        <div className="landing-page">
            <HeroBackground />
            <div className="container" style={{ padding: '2rem 1rem', position: 'relative', zIndex: 10 }}>

                <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
                    <Link to="/organizer/dashboard" style={{ display: 'inline-flex', alignItems: 'center', color: 'hsl(var(--muted-foreground))', marginBottom: '1rem', textDecoration: 'none' }}>
                        <ArrowLeft size={16} style={{ marginRight: '0.5rem' }} /> Back to Dashboard
                    </Link>
                    <h1 className="hero-title" style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>
                        Create <span className="hero-title-italic">Event</span>
                    </h1>
                </header>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                        width: '800px',
                        maxWidth: '100%',
                        minHeight: '750px',
                        margin: '0 auto',
                        background: 'rgba(30, 41, 59, 0.7)', // Slate 800 with transparency
                        border: '1px solid var(--color-border)',
                        boxShadow: 'var(--shadow-lg)',
                        padding: '2rem',
                        display: 'flex',
                        flexDirection: 'column',
                        backdropFilter: 'blur(12px)',
                        borderRadius: '16px'
                    }}
                >
                    {/* Tab Headers */}
                    <div style={{
                        display: 'flex',
                        gap: '0.5rem',
                        marginBottom: '2rem',
                        borderBottom: '1px solid var(--color-border)',
                        paddingBottom: '1rem'
                    }}>
                        {tabs.map((tab, idx) => (
                            <button
                                key={idx}
                                onClick={() => setActiveTab(idx)}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    fontFamily: 'Space Mono, monospace',
                                    fontWeight: 'bold',
                                    textTransform: 'uppercase',
                                    fontSize: '0.8rem',
                                    cursor: 'pointer',
                                    border: activeTab === idx ? '1px solid var(--color-primary)' : '1px solid var(--color-border)',
                                    background: activeTab === idx ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                                    color: activeTab === idx ? 'var(--color-primary)' : 'var(--color-text-dim)',
                                    borderRadius: '8px',
                                    transition: 'all 0.2s'
                                }}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    <form className="form" onSubmit={handleSubmit}>
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activeTab}
                                initial={{ opacity: 0, x: 10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -10 }}
                                transition={{ duration: 0.2 }}
                            >
                                {activeTab === 0 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                        <div className="form-group">
                                            <label className="form-label">Event Name</label>
                                            <input
                                                type="text"
                                                name="eventName"
                                                className="form-input"
                                                placeholder="e.g., Sarah & John's Wedding"
                                                value={formData.eventName}
                                                onChange={handleChange}
                                                required
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">Event Date</label>
                                            <input
                                                type="date"
                                                name="eventDate"
                                                className="form-input"
                                                value={formData.eventDate}
                                                onChange={handleChange}
                                                required
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">Venue Location</label>
                                            <input
                                                type="text"
                                                name="facility"
                                                className="form-input"
                                                placeholder="e.g., Grand Ballroom"
                                                value={formData.facility}
                                                onChange={handleChange}
                                                required
                                            />
                                        </div>
                                    </div>
                                )}

                                {activeTab === 1 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                        <div className="form-group">
                                            <label className="form-label">Assign Photographer</label>
                                            <select
                                                name="photographerId"
                                                className="form-input"
                                                value={formData.photographerId || ''}
                                                onChange={handleChange}
                                            >
                                                <option value="">Select a photographer</option>
                                                {photographers.map(p => (
                                                    <option key={p.id} value={p.id}>
                                                        {p.name || p.full_name || p.username} ({p.email})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">Retention Policy</label>
                                            <select
                                                name="dataRetention"
                                                className="form-input"
                                                value={formData.dataRetention}
                                                onChange={handleChange}
                                            >
                                                <option value="2">2 days (Quick cleanup)</option>
                                                <option value="3">3 days (Standard)</option>
                                                <option value="7">7 days (Extended)</option>
                                            </select>
                                        </div>

                                        <div style={{ display: 'grid', gap: '1.25rem' }}>
                                            <div className="form-checkbox-group" onClick={() => setFormData(prev => ({ ...prev, enableFaceDistribution: !prev.enableFaceDistribution }))}>
                                                <input
                                                    type="checkbox"
                                                    id="enableFaceDistribution"
                                                    name="enableFaceDistribution"
                                                    className="form-checkbox"
                                                    checked={formData.enableFaceDistribution}
                                                    onChange={handleChange}
                                                />
                                                <div className="checkbox-label">
                                                    <span className="checkbox-title">Enable face-based photo distribution</span>
                                                    <span className="checkbox-description">
                                                        Automatically sort and distribute photos to attendees based on facial recognition.
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="form-checkbox-group" onClick={() => setFormData(prev => ({ ...prev, enableSelfieRegistration: !prev.enableSelfieRegistration }))}>
                                                <input
                                                    type="checkbox"
                                                    id="enableSelfieRegistration"
                                                    name="enableSelfieRegistration"
                                                    className="form-checkbox"
                                                    checked={formData.enableSelfieRegistration}
                                                    onChange={handleChange}
                                                />
                                                <div className="checkbox-label">
                                                    <span className="checkbox-title">Enable attendee selfie-registration</span>
                                                    <span className="checkbox-description">
                                                        Allow attendees to register their face via selfie for automatic photo matching.
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {activeTab === 2 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                            <div className="form-group">
                                                <label className="form-label">Event Start Time</label>
                                                <input
                                                    type="time"
                                                    name="eventTime"
                                                    className="form-input"
                                                    value={formData.eventTime}
                                                    onChange={handleChange}
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Event Type</label>
                                                <select
                                                    name="eventType"
                                                    className="form-input"
                                                    value={formData.eventType}
                                                    onChange={handleChange}
                                                >
                                                    <option value="wedding">Wedding</option>
                                                    <option value="birthday">Birthday Party</option>
                                                    <option value="corporate">Corporate Event</option>
                                                    <option value="conference">Conference</option>
                                                    <option value="graduation">Graduation</option>
                                                    <option value="other">Other</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">Contact Name (Optional)</label>
                                            <input
                                                type="text"
                                                name="ownerName"
                                                className="form-input"
                                                placeholder="Organizer Name"
                                                value={formData.ownerName}
                                                onChange={handleChange}
                                            />
                                        </div>

                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                            <div className="form-group">
                                                <label className="form-label">Contact Email (Optional)</label>
                                                <input
                                                    type="email"
                                                    name="ownerEmail"
                                                    className="form-input"
                                                    placeholder="contact@example.com"
                                                    value={formData.ownerEmail}
                                                    onChange={handleChange}
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Contact Phone (Optional)</label>
                                                <input
                                                    type="tel"
                                                    name="ownerPhone"
                                                    className="form-input"
                                                    placeholder="+1 (555) 000-0000"
                                                    value={formData.ownerPhone}
                                                    onChange={handleChange}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>

                        <div style={{ display: 'flex', gap: '1rem', marginTop: 'auto', paddingTop: '3rem' }}>
                            {activeTab > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setActiveTab(activeTab - 1)}
                                    className="btn-secondary"
                                    style={{ flex: 1, justifyContent: 'center' }}
                                >
                                    BACK
                                </button>
                            )}
                            <button
                                type="submit"
                                className="btn-primary"
                                style={{ flex: 2, justifyContent: 'center' }}
                                disabled={isSubmitting}
                            >
                                {isSubmitting
                                    ? 'INITIALIZING...'
                                    : activeTab < 2 ? 'NEXT STEP' : 'Create Event'
                                }
                            </button>
                        </div>
                    </form>
                </motion.div>
            </div>
        </div>
    );
}

export default EventRegistration;

