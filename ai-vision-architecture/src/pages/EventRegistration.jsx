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

    const tabs = ["Basic Info", "Configuration", "Final Details"];

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: '#F8FAFC', /* Base Slate 50 */
            /* STRONGER Dot Grid: Slate-300 dots */
            backgroundImage: 'radial-gradient(#CBD5E1 1.5px, transparent 1.5px)',
            backgroundSize: '24px 24px', /* Tighter grid */
            color: '#1E293B',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: '"Inter", -apple-system, sans-serif',
            position: 'relative',
            overflow: 'hidden'
        }}>

            {/* Primary Top-Center Glow (Indigo) */}
            <div style={{
                position: 'absolute',
                top: '-10%',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '120%',
                height: '600px',
                background: 'radial-gradient(50% 50% at 50% 50%, rgba(99, 102, 241, 0.15) 0%, transparent 100%)', /* 15% Opacity */
                pointerEvents: 'none',
                zIndex: 0
            }} />

            {/* Secondary Bottom-Right Glow (Soft Violet) */}
            <div style={{
                position: 'absolute',
                bottom: '-10%',
                right: '-10%',
                width: '800px',
                height: '800px',
                background: 'radial-gradient(50% 50% at 50% 50%, rgba(139, 92, 246, 0.1) 0%, transparent 100%)',
                pointerEvents: 'none',
                zIndex: 0
            }} />

            <header style={{
                padding: '1.5rem 2rem',
                display: 'flex',
                alignItems: 'center',
                borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
                backgroundColor: 'rgba(255, 255, 255, 0.7)', /* More transparent */
                backdropFilter: 'blur(16px)',
                position: 'relative',
                zIndex: 10
            }}>
                <Link
                    to="/organizer/events"
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        color: '#64748B',
                        textDecoration: 'none',
                        fontSize: '0.9rem',
                        fontWeight: '500',
                        transition: 'color 0.2s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.color = '#334155'}
                    onMouseOut={(e) => e.currentTarget.style.color = '#64748B'}
                >
                    <ArrowLeft size={18} />
                    <span>Back to Events</span>
                </Link>
            </header>

            <div style={{
                flex: 1,
                display: 'flex',
                justifyContent: 'center',
                padding: '3rem 1rem',
                position: 'relative',
                zIndex: 1
            }}>
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                        width: '100%',
                        maxWidth: '720px',
                        backgroundColor: 'white',
                        borderRadius: '16px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
                        border: '1px solid #E2E8F0',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden'
                    }}
                >
                    <div style={{ padding: '2.5rem 2.5rem 0' }}>
                        <h1 style={{
                            fontSize: '1.75rem',
                            fontWeight: '700',
                            color: '#1E293B',
                            margin: '0 0 0.5rem 0',
                            letterSpacing: '-0.02em'
                        }}>
                            New Event
                        </h1>
                        <p style={{ color: '#64748B', margin: 0 }}>Configure the details for your upcoming event.</p>
                    </div>

                    {/* Clean Tabs */}
                    <div style={{
                        display: 'flex',
                        gap: '2rem',
                        padding: '0 2.5rem',
                        marginTop: '2rem',
                        borderBottom: '1px solid #F1F5F9'
                    }}>
                        {tabs.map((tab, idx) => (
                            <button
                                key={idx}
                                onClick={() => setActiveTab(idx)}
                                style={{
                                    padding: '1rem 0',
                                    background: 'none',
                                    border: 'none',
                                    borderBottom: activeTab === idx ? '2px solid #6366F1' : '2px solid transparent',
                                    color: activeTab === idx ? '#4F46E5' : '#64748B',
                                    fontWeight: activeTab === idx ? '600' : '500',
                                    fontSize: '0.9rem',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    <div style={{ padding: '2.5rem' }}>
                        <form onSubmit={handleSubmit}>
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={activeTab}
                                    initial={{ opacity: 0, x: 5 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -5 }}
                                    transition={{ duration: 0.2 }}
                                >
                                    {activeTab === 0 && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                            <div>
                                                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>
                                                    Event Name
                                                </label>
                                                <input
                                                    type="text"
                                                    name="eventName"
                                                    placeholder="e.g., Summer Gala 2024"
                                                    value={formData.eventName}
                                                    onChange={handleChange}
                                                    required
                                                    style={{
                                                        width: '100%',
                                                        padding: '0.75rem 1rem',
                                                        borderRadius: '8px',
                                                        border: '1px solid #E2E8F0',
                                                        fontSize: '0.95rem',
                                                        color: '#1E293B',
                                                        backgroundColor: '#F8FAFC',
                                                        outline: 'none',
                                                        transition: 'border-color 0.2s'
                                                    }}
                                                    onFocus={(e) => { e.target.style.borderColor = '#6366F1'; e.target.style.backgroundColor = 'white'; }}
                                                    onBlur={(e) => { e.target.style.borderColor = '#E2E8F0'; e.target.style.backgroundColor = '#F8FAFC'; }}
                                                />
                                            </div>

                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>
                                                        Date
                                                    </label>
                                                    <input
                                                        type="date"
                                                        name="eventDate"
                                                        value={formData.eventDate}
                                                        onChange={handleChange}
                                                        required
                                                        style={{
                                                            width: '100%',
                                                            padding: '0.75rem 1rem',
                                                            borderRadius: '8px',
                                                            border: '1px solid #E2E8F0',
                                                            fontSize: '0.95rem',
                                                            color: '#1E293B',
                                                            backgroundColor: '#F8FAFC',
                                                            outline: 'none'
                                                        }}
                                                        onFocus={(e) => { e.target.style.borderColor = '#6366F1'; e.target.style.backgroundColor = 'white'; }}
                                                        onBlur={(e) => { e.target.style.borderColor = '#E2E8F0'; e.target.style.backgroundColor = '#F8FAFC'; }}
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>
                                                        Time
                                                    </label>
                                                    <input
                                                        type="time"
                                                        name="eventTime"
                                                        value={formData.eventTime}
                                                        onChange={handleChange}
                                                        style={{
                                                            width: '100%',
                                                            padding: '0.75rem 1rem',
                                                            borderRadius: '8px',
                                                            border: '1px solid #E2E8F0',
                                                            fontSize: '0.95rem',
                                                            color: '#1E293B',
                                                            backgroundColor: '#F8FAFC',
                                                            outline: 'none'
                                                        }}
                                                        onFocus={(e) => { e.target.style.borderColor = '#6366F1'; e.target.style.backgroundColor = 'white'; }}
                                                        onBlur={(e) => { e.target.style.borderColor = '#E2E8F0'; e.target.style.backgroundColor = '#F8FAFC'; }}
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>
                                                    Venue / Location
                                                </label>
                                                <div style={{ position: 'relative' }}>
                                                    <MapPin size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                                    <input
                                                        type="text"
                                                        name="facility"
                                                        placeholder="e.g., Grand Hyatt Ballroom"
                                                        value={formData.facility}
                                                        onChange={handleChange}
                                                        required
                                                        style={{
                                                            width: '100%',
                                                            padding: '0.75rem 1rem 0.75rem 2.5rem',
                                                            borderRadius: '8px',
                                                            border: '1px solid #E2E8F0',
                                                            fontSize: '0.95rem',
                                                            color: '#1E293B',
                                                            backgroundColor: '#F8FAFC',
                                                            outline: 'none'
                                                        }}
                                                        onFocus={(e) => { e.target.style.borderColor = '#6366F1'; e.target.style.backgroundColor = 'white'; }}
                                                        onBlur={(e) => { e.target.style.borderColor = '#E2E8F0'; e.target.style.backgroundColor = '#F8FAFC'; }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {activeTab === 1 && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                            <div style={{ backgroundColor: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: '8px', padding: '1rem', display: 'flex', gap: '0.75rem' }}>
                                                <Settings size={20} color="#0284C7" style={{ marginTop: '2px' }} />
                                                <div>
                                                    <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.95rem', color: '#0369A1' }}>AI Configuration</h4>
                                                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#0C4A6E' }}>These settings control how photos are processed and distributed.</p>
                                                </div>
                                            </div>

                                            <div>
                                                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>
                                                    Primary Photographer
                                                </label>
                                                <select
                                                    name="photographerId"
                                                    value={formData.photographerId}
                                                    onChange={handleChange}
                                                    style={{
                                                        width: '100%',
                                                        padding: '0.75rem 1rem',
                                                        borderRadius: '8px',
                                                        border: '1px solid #E2E8F0',
                                                        fontSize: '0.95rem',
                                                        color: '#1E293B',
                                                        backgroundColor: 'white',
                                                        outline: 'none'
                                                    }}
                                                >
                                                    <option value="">Select a photographer...</option>
                                                    {photographers.map(p => (
                                                        <option key={p.id} value={p.id}>{p.name || p.full_name || p.username} ({p.email})</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                {[
                                                    { id: 'enableFaceDistribution', label: 'Face Recognition Distribution', desc: 'Automatically sort and distribute photos to attendees.' },
                                                    { id: 'enableSelfieRegistration', label: 'Selfie Registration', desc: 'Allow attendees to upload a selfie to find their photos.' }
                                                ].map((item) => (
                                                    <div
                                                        key={item.id}
                                                        onClick={() => setFormData(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                                                        style={{
                                                            display: 'flex',
                                                            alignItems: 'flex-start',
                                                            gap: '1rem',
                                                            padding: '1rem',
                                                            borderRadius: '8px',
                                                            border: formData[item.id] ? '1px solid #6366F1' : '1px solid #E2E8F0',
                                                            backgroundColor: formData[item.id] ? '#EEF2FF' : 'white',
                                                            cursor: 'pointer',
                                                            transition: 'all 0.2s'
                                                        }}
                                                    >
                                                        <div style={{
                                                            width: '20px', height: '20px',
                                                            borderRadius: '4px',
                                                            border: '2px solid',
                                                            borderColor: formData[item.id] ? '#6366F1' : '#CBD5E1',
                                                            backgroundColor: formData[item.id] ? '#6366F1' : 'white',
                                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                            marginTop: '2px'
                                                        }}>
                                                            {formData[item.id] && <CheckCircle size={14} color="white" />}
                                                        </div>
                                                        <div>
                                                            <div style={{ fontWeight: '600', color: '#1E293B', fontSize: '0.95rem' }}>{item.label}</div>
                                                            <div style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '0.25rem' }}>{item.desc}</div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {activeTab === 2 && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                            <div>
                                                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>
                                                    Occasion Type
                                                </label>
                                                <select
                                                    name="eventType"
                                                    value={formData.eventType}
                                                    onChange={handleChange}
                                                    style={{
                                                        width: '100%',
                                                        padding: '0.75rem 1rem',
                                                        borderRadius: '8px',
                                                        border: '1px solid #E2E8F0',
                                                        fontSize: '0.95rem',
                                                        backgroundColor: 'white'
                                                    }}
                                                >
                                                    <option value="wedding">Wedding</option>
                                                    <option value="birthday">Birthday</option>
                                                    <option value="corporate">Corporate</option>
                                                    <option value="conference">Conference</option>
                                                </select>
                                            </div>

                                            <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '1.5rem' }}>
                                                <h3 style={{ fontSize: '1rem', fontWeight: '700', color: '#1E293B', marginBottom: '1rem' }}>Contact Details (Optional)</h3>
                                                <div style={{ display: 'grid', gap: '1rem' }}>
                                                    <input
                                                        className="form-input"
                                                        placeholder="Organizer Name"
                                                        style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                                                        name="ownerName"
                                                        value={formData.ownerName}
                                                        onChange={handleChange}
                                                    />
                                                    <input
                                                        className="form-input"
                                                        placeholder="Email Address"
                                                        style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                                                        name="ownerEmail"
                                                        value={formData.ownerEmail}
                                                        onChange={handleChange}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            </AnimatePresence>

                            <div style={{
                                display: 'flex',
                                gap: '1rem',
                                marginTop: '3rem',
                                paddingTop: '1.5rem',
                                borderTop: '1px solid #F1F5F9'
                            }}>
                                {activeTab > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab(activeTab - 1)}
                                        style={{
                                            padding: '0.75rem 1.5rem',
                                            borderRadius: '8px',
                                            fontWeight: '600',
                                            fontSize: '0.9rem',
                                            backgroundColor: 'white',
                                            border: '1px solid #E2E8F0',
                                            color: '#64748B',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s'
                                        }}
                                        onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#F8FAFC'; e.currentTarget.style.color = '#334155'; }}
                                        onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'white'; e.currentTarget.style.color = '#64748B'; }}
                                    >
                                        Back
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    style={{
                                        flex: 1,
                                        padding: '0.75rem 1.5rem',
                                        borderRadius: '8px',
                                        fontWeight: '600',
                                        fontSize: '0.9rem',
                                        /* Indigo Gradient Primary Action */
                                        background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
                                        border: 'none',
                                        color: 'white',
                                        cursor: 'pointer',
                                        boxShadow: '0 4px 6px -1px rgba(99, 102, 241, 0.25)',
                                        transition: 'all 0.3s'
                                    }}
                                    onMouseOver={(e) => {
                                        e.currentTarget.style.transform = 'translateY(-1px)';
                                        e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(99, 102, 241, 0.3)';
                                        e.currentTarget.style.filter = 'brightness(1.05)';
                                    }}
                                    onMouseOut={(e) => {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(99, 102, 241, 0.25)';
                                        e.currentTarget.style.filter = 'brightness(1)';
                                    }}
                                >
                                    {isSubmitting ? 'Creating...' : (activeTab === tabs.length - 1 ? 'Create Event' : 'Continue')}
                                </button>
                            </div>
                        </form>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}

export default EventRegistration;

