import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Calendar, MapPin, Mail, Phone, Camera, CheckCircle,
    Download, QrCode, Shield, ArrowLeft, Settings,
    Share2, X, CreditCard, Smartphone, Zap, Globe
} from 'lucide-react';
import QRCode from 'qrcode';
import { Link, useNavigate } from 'react-router-dom';
import '../landing.css';
import { getEventCover } from '../utils/eventConstants';
import { authAPI, eventAPI, organizerAPI } from '../services/api.js';
import { useToast } from '../context/ToastContext';

// --- Shared Components (Mature SaaS) ---

const StandardCard = ({ children, style = {} }) => (
    <div style={{
        background: 'white',
        border: '1px solid #E2E8F0',
        borderRadius: '16px',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
        overflow: 'hidden',
        ...style
    }}>
        {children}
    </div>
);

const BackgroundDecoration = () => (
    <div style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <div style={{
            position: 'absolute', width: '100%', height: '100%',
            backgroundImage: 'radial-gradient(#CBD5E1 1.5px, transparent 1.5px)',
            backgroundSize: '24px 24px', opacity: 0.4
        }} />
        <div style={{
            position: 'absolute', top: '-10%', left: '50%', transform: 'translateX(-50%)',
            width: '120%', height: '600px',
            background: 'radial-gradient(50% 50% at 50% 50%, rgba(99, 102, 241, 0.12) 0%, transparent 100%)',
            zIndex: 0
        }} />
        <div style={{
            position: 'absolute', bottom: '-10%', right: '-10%', width: '800px', height: '800px',
            background: 'radial-gradient(50% 50% at 50% 50%, rgba(139, 92, 246, 0.08) 0%, transparent 100%)',
            zIndex: 0
        }} />
    </div>
);

function EventRegistration() {
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [activeTab, setActiveTab] = useState(0);
    const [photographers, setPhotographers] = useState([]);
    const [formData, setFormData] = useState({
        eventName: '',
        eventDate: (() => {
            const d = new Date();
            d.setDate(d.getDate() + 1);
            return d.toISOString().split('T')[0];
        })(),
        eventTime: '18:00',
        eventType: 'wedding',
        facility: '',
        ownerName: '',
        ownerEmail: '',
        ownerPhone: '',
        dataRetention: '3',
        photographerId: '',
        photographerIds: []
    });

    const [submitted, setSubmitted] = useState(false);
    const [eventId, setEventId] = useState(null);
    const [eventDbId, setEventDbId] = useState(null); // Integer ID for API calls
    const [qrCodeUrl, setQrCodeUrl] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [inviteEmails, setInviteEmails] = useState('');
    const [isSendingInvites, setIsSendingInvites] = useState(false);
    const [showPayment, setShowPayment] = useState(false);
    const [bannerUrl, setBannerUrl] = useState(null);

    useEffect(() => {
        const fetchPhotographers = async () => {
            try {
                const { organizerAPI } = await import('../services/api.js');
                const result = await organizerAPI.getPhotographers();
                if (result?.status === 'success') {
                    setPhotographers(result.photographers || []);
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
        if (activeTab < 2) {
            setActiveTab(activeTab + 1);
            return;
        }
        // Show payment screen instead of creating event immediately
        setShowPayment(true);
    };

    const handlePaymentSuccess = async () => {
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
                data_retention: formData.dataRetention,
                photographer_id: formData.photographerIds[0] || '',
                photographer_ids: JSON.stringify(formData.photographerIds)
            });

            const newEventId = result?.event_uuid || result?.event_id || result?.id || 'EVT-' + Date.now().toString(36).toUpperCase();
            setEventId(newEventId);

            // Store integer DB ID if available (for API calls like sendInvitations)
            if (result?.id && typeof result.id === 'number') {
                setEventDbId(result.id);
            } else if (!isNaN(parseInt(result?.id))) {
                setEventDbId(parseInt(result.id));
            }

            if (result?.qr_code_path) {
                const apiUrl = 'http://localhost:8000';
                setQrCodeUrl(`${apiUrl}${result.qr_code_path}`);
            } else {
                await generateQRCode(newEventId);
            }

            if (result?.banner_path) {
                const apiUrl = 'http://localhost:8000';
                setBannerUrl(`${apiUrl}${result.banner_path}`);
            }

            addToast('Payment successful! Event created.', 'success');
            setShowPayment(false);
            setSubmitted(true);
        } catch (err) {
            console.error('Event creation error:', err);
            addToast(err.message || 'Failed to create event. Starting in offline mode.', 'error');
            const newEventId = 'EVT-' + Date.now().toString(36).toUpperCase();
            setEventId(newEventId);
            await generateQRCode(newEventId);
            setShowPayment(false);
            setSubmitted(true);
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
                const link = document.createElement('a');
                link.download = `event-qr-${eventId}.png`;
                link.href = qrCodeUrl;
                link.click();
            }
        }
    };

    const handleShare = async () => {
        const registrationUrl = `${window.location.origin}/attendee-registration?eventId=${eventId}`;

        // Format date and time for better readability
        const dateObj = formData.eventDate ? new Date(formData.eventDate) : null;
        const formattedDate = dateObj ? dateObj.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : '';

        // Format time (handle generic HH:MM)
        let formattedTime = formData.eventTime || '';
        try {
            if (formData.eventTime) {
                const [hours, minutes] = formData.eventTime.split(':');
                const timeDate = new Date();
                timeDate.setHours(parseInt(hours, 10));
                timeDate.setMinutes(parseInt(minutes, 10));
                formattedTime = timeDate.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
            }
        } catch (e) {
            // Keep original if formatting fails
        }

        const shareTitle = `Join us at ${formData.eventName}`;
        const shareText = `You are invited to ${formData.eventName}!

📅 Date: ${formattedDate}
⏰ Time: ${formattedTime}
📍 Location: ${formData.facility || 'TBD'}

Register to view and upload event photos here:
${registrationUrl}`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: shareTitle,
                    text: shareText, // URL is already appended here: ${shareText}\n${registrationUrl}
                });
            } catch (error) {
                if (error.name !== 'AbortError') console.error('Error sharing:', error);
            }
        } else {
            try {
                await navigator.clipboard.writeText(shareText);
                addToast('Event invitation copied to clipboard!', 'success');
            } catch (err) {
                console.error('Failed to copy:', err);
                try {
                    await navigator.clipboard.writeText(registrationUrl);
                    addToast('Event link copied to clipboard!', 'success');
                } catch (e) {
                    console.error(e);
                    addToast('Failed to copy to clipboard', 'error');
                }
            }
        }
    }

    // --- Payment UI ---
    if (showPayment) {
        return (
            <div style={{ minHeight: '100vh', backgroundColor: '#F8FAFC', position: 'relative', overflow: 'hidden', fontFamily: '"Inter", sans-serif' }}>
                <BackgroundDecoration />

                <div style={{ position: 'relative', zIndex: 10, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                        <StandardCard className="event-payment-grid" style={{ maxWidth: '1000px', width: '100%', overflow: 'hidden' }}>
                            {/* Left Side: Summary */}
                            <div style={{ background: '#F8FAFC', borderRight: '1px solid #E2E8F0', padding: '2.5rem' }}>
                                <div style={{ marginBottom: '2rem' }}>
                                    <div style={{ display: 'inline-flex', padding: '0.75rem', borderRadius: '12px', background: '#EEF2FF', color: '#6366F1', marginBottom: '1.25rem' }}>
                                        <Zap size={24} />
                                    </div>
                                    <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#1E293B', marginBottom: '0.5rem' }}>Premium Event Plan</h3>
                                    <p style={{ color: '#64748B', fontSize: '0.9rem' }}>One-time activation for your secure event memories.</p>
                                </div>

                                <div style={{ display: 'grid', gap: '1rem', padding: '1.5rem', background: 'white', borderRadius: '12px', border: '1px solid #E2E8F0', marginBottom: '2rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: '#64748B' }}>
                                        <span>Activation Fee</span>
                                        <span style={{ fontWeight: '600', color: '#1E293B' }}>$16.99</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: '#64748B' }}>
                                        <span>Processing Fee & Tax</span>
                                        <span style={{ fontWeight: '600', color: '#1E293B' }}>$3.00</span>
                                    </div>
                                    <div style={{ height: '1px', background: '#E2E8F0', margin: '0.5rem 0' }} />
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: '800', color: '#1E293B' }}>
                                        <span>Total</span>
                                        <span style={{ color: '#4F46E5' }}>$19.99</span>
                                    </div>
                                </div>

                                {/* <div style={{ display: 'grid', gap: '0.75rem' }}>
                                    {[
                                        { icon: Globe, text: "72h High-Speed CDN Access" },
                                        { icon: Shield, text: "Encrypted Biometric Security" },
                                        { icon: Smartphone, text: "Unlimited SMS Distribution" }
                                    ].map((item, id) => (
                                        <div key={id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#475569', fontSize: '0.85rem' }}>
                                            <item.icon size={16} style={{ color: '#6366F1' }} />
                                            <span>{item.text}</span>
                                        </div>
                                    ))}
                                </div> */}
                            </div>

                            {/* Right Side: Billing */}
                            <div style={{ padding: '2.5rem' }}>
                                <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <CreditCard size={18} /> Billing Information
                                </h3>

                                <div style={{ display: 'grid', gap: '1.25rem' }}>
                                    <div className="billing-name-grid">
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', color: '#64748B', marginBottom: '0.4rem' }}>Organizer Name</label>
                                            <input style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0', outline: 'none', background: '#F8FAFC' }} placeholder="John Doe" defaultValue={formData.ownerName} />
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', color: '#64748B', marginBottom: '0.4rem' }}>Email Address</label>
                                            <input style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0', outline: 'none', background: '#F8FAFC' }} placeholder="john@example.com" defaultValue={formData.ownerEmail} />
                                        </div>
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', color: '#64748B', marginBottom: '0.4rem' }}>Street Address</label>
                                        <input style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0', outline: 'none', background: '#F8FAFC' }} placeholder="e.g., 123 Business Way" />
                                    </div>

                                    <div className="billing-address-grid">
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', color: '#64748B', marginBottom: '0.4rem' }}>City</label>
                                            <input style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0', outline: 'none', background: '#F8FAFC' }} placeholder="Bangalore" />
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', color: '#64748B', marginBottom: '0.4rem' }}>Pincode</label>
                                            <input style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0', outline: 'none', background: '#F8FAFC' }} placeholder="560001" />
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', color: '#64748B', marginBottom: '0.4rem' }}>State</label>
                                            <select style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0', outline: 'none', background: '#F8FAFC' }}>
                                                <option>Karnataka</option>
                                                <option>Maharashtra</option>
                                                <option>Delhi</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', marginTop: '0.5rem' }}>
                                        <input type="checkbox" id="terms" style={{ marginTop: '0.2rem' }} />
                                        <label htmlFor="terms" style={{ fontSize: '0.8rem', color: '#64748B', lineHeight: '1.4' }}>
                                            I agree to the Terms of Service. Payment for event processing is non-refundable once the first photo is processed.
                                        </label>
                                    </div>

                                    <button
                                        onClick={handlePaymentSuccess}
                                        disabled={isSubmitting}
                                        style={{
                                            width: '100%', background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)', color: 'white', border: 'none',
                                            padding: '1rem', borderRadius: '10px', fontSize: '1rem', fontWeight: '700', cursor: 'pointer',
                                            boxShadow: '0 4px 12px rgba(79, 70, 229, 0.3)', marginTop: '0.5rem',
                                            opacity: isSubmitting ? 0.7 : 1
                                        }}
                                    >
                                        {isSubmitting ? 'Processing...' : 'Complete Payment & Save'}
                                    </button>

                                    <div style={{ textAlign: 'center' }}>
                                        <span style={{ fontSize: '0.75rem', color: '#94A3B8', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
                                            Secure Transaction powered by <span style={{ fontWeight: '700', color: '#64748B' }}>Razorpay</span>
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </StandardCard>
                    </motion.div>
                </div>
            </div>
        );
    }

    // --- Success UI ---
    if (submitted) {
        return (
            <div style={{ minHeight: '100vh', backgroundColor: '#F8FAFC', position: 'relative', overflow: 'hidden', fontFamily: '"Inter", sans-serif' }}>
                <BackgroundDecoration />
                <div style={{ position: 'relative', zIndex: 10, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                        <StandardCard style={{ maxWidth: '640px', width: '100%', padding: '3rem', textAlign: 'center' }}>
                            {bannerUrl ? (
                                <div style={{ marginBottom: '2rem', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}>
                                    <img src={bannerUrl} alt="Event Banner" style={{ width: '100%', height: 'auto', display: 'block' }} />
                                </div>
                            ) : (
                                <div style={{ display: 'inline-flex', padding: '1rem', borderRadius: '50%', background: '#ECFDF5', color: '#059669', marginBottom: '1.5rem', border: '1px solid #A7F3D0' }}>
                                    <CheckCircle size={48} />
                                </div>
                            )}

                            <h2 style={{ fontSize: '2rem', fontWeight: '800', color: '#1E293B', marginBottom: '1rem' }}>Event Initialized</h2>
                            <p style={{ color: '#64748B', marginBottom: '2.5rem', fontSize: '1.1rem' }}>
                                Your secure event hub is active. Share the access code below with your attendees.
                            </p>

                            <div style={{ marginBottom: '2rem' }}>
                                <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#1E293B', margin: '0 0 0.5rem 0' }}>
                                    {formData.eventName}
                                </h3>
                                {(formData.eventDate || formData.eventTime) && (
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: '#64748B', fontSize: '1rem' }}>
                                        <Calendar size={18} />
                                        <span>
                                            {formData.eventDate && new Date(formData.eventDate).toLocaleDateString()}
                                            {formData.eventDate && formData.eventTime && ' • '}
                                            {formData.eventTime}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div style={{ background: '#F8FAFC', padding: '2rem', borderRadius: '20px', border: '1px dotted #CBD5E1', marginBottom: '2.5rem', display: 'inline-block' }}>
                                {qrCodeUrl && (
                                    <img src={qrCodeUrl} alt="QR" style={{ width: '220px', height: '220px', borderRadius: '8px', border: '8px solid white', boxShadow: '0 10px 25px rgba(0,0,0,0.05)' }} />
                                )}
                                <div style={{ marginTop: '1.5rem', fontFamily: 'monospace', fontSize: '1.25rem', fontWeight: '700', color: '#1E293B', letterSpacing: '0.1em' }}>
                                    Event ID: {eventId}
                                </div>
                            </div>

                            <div style={{ display: 'grid', gap: '1rem' }}>
                                <button onClick={handleShare} style={{ background: '#4F46E5', color: 'white', border: 'none', padding: '1rem', borderRadius: '10px', fontSize: '1rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem' }}>
                                    <Share2 size={20} /> Share Event Access
                                </button>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <button onClick={() => setShowInviteModal(true)} style={{ background: 'white', color: '#1E293B', border: '1px solid #E2E8F0', padding: '0.75rem', borderRadius: '10px', fontSize: '0.95rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                                        <Mail size={18} /> Invite Guests
                                    </button>
                                    <button onClick={downloadQRCode} style={{ background: 'white', color: '#1E293B', border: '1px solid #E2E8F0', padding: '0.75rem', borderRadius: '10px', fontSize: '0.95rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                                        <Download size={18} /> Download QR
                                    </button>
                                </div>

                                <Link to="/organizer/dashboard" style={{ marginTop: '1rem', color: '#6366F1', fontWeight: '600', textDecoration: 'none', fontSize: '0.9rem' }}>
                                    Go to Dashboard
                                </Link>
                            </div>
                        </StandardCard>
                    </motion.div>
                </div>

                {/* Invite Modal Overlay */}
                <AnimatePresence>
                    {showInviteModal && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(8px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ width: '100%', maxWidth: '480px' }}>
                                <StandardCard style={{ padding: '2.5rem', position: 'relative' }}>
                                    <button onClick={() => setShowInviteModal(false)} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}>
                                        <X size={24} />
                                    </button>
                                    <h3 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1E293B', marginBottom: '0.5rem' }}>Invite Guests</h3>
                                    <p style={{ color: '#64748B', marginBottom: '2rem' }}>Send registration links directly to emails.</p>

                                    <textarea
                                        style={{ width: '100%', height: '120px', padding: '1rem', borderRadius: '12px', border: '1px solid #E2E8F0', background: '#F8FAFC', marginBottom: '1.5rem', outline: 'none', fontSize: '0.9rem' }}
                                        placeholder="Comma separated emails..."
                                        value={inviteEmails}
                                        onChange={(e) => setInviteEmails(e.target.value)}
                                    />

                                    <button
                                        disabled={isSendingInvites || !inviteEmails.trim()}
                                        onClick={async () => {
                                            if (!eventDbId) {
                                                addToast('Cannot send invites: API Event ID missing', 'error');
                                                return;
                                            }
                                            setIsSendingInvites(true);
                                            try {
                                                await authAPI.sendInvitations(inviteEmails, eventDbId);
                                                setShowInviteModal(false);
                                                setInviteEmails('');
                                                addToast('Invitations sent successfully!', 'success');
                                            }
                                            catch (err) {
                                                console.error(err);
                                                addToast(err.message || 'Failed to send invitations', 'error');
                                            } finally {
                                                setIsSendingInvites(false);
                                            }
                                        }}
                                        style={{ width: '100%', background: '#4F46E5', color: 'white', border: 'none', padding: '1rem', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}
                                    >
                                        {isSendingInvites ? "Sending..." : "Send Invitations"}
                                    </button>
                                </StandardCard>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div >
        );
    }

    const tabs = ["Basic Info", "Configuration", "Final Details"];

    return (
        <div style={{ minHeight: '100vh', backgroundColor: '#F8FAFC', color: '#1E293B', display: 'flex', flexDirection: 'column', fontFamily: '"Inter", sans-serif', position: 'relative', overflow: 'hidden' }}>
            <BackgroundDecoration />

            <header style={{ padding: '1.25rem 2rem', display: 'flex', alignItems: 'center', borderBottom: '1px solid #E2E8F0', backgroundColor: 'rgba(255, 255, 255, 0.8)', backdropFilter: 'blur(16px)', position: 'relative', zIndex: 10 }}>
                <Link to="/organizer/events" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: '#64748B', textDecoration: 'none', fontSize: '0.9rem', fontWeight: '500' }}>
                    <ArrowLeft size={18} /> <span>Back to Events</span>
                </Link>
            </header>

            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', padding: '3rem 1rem', position: 'relative', zIndex: 1 }}>
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ width: '100%', maxWidth: '720px' }}>
                    <StandardCard>
                        <div style={{ padding: '2.5rem 2.5rem 0' }}>
                            <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#1E293B', margin: '0 0 0.5rem 0' }}>New Event</h1>
                            <p style={{ color: '#64748B', margin: 0 }}>Configure the details for your upcoming event.</p>
                        </div>

                        <div style={{ display: 'flex', gap: '2rem', padding: '0 2.5rem', marginTop: '2rem', borderBottom: '1px solid #F1F5F9' }}>
                            {tabs.map((tab, idx) => (
                                <button key={idx} onClick={() => setActiveTab(idx)} style={{ padding: '1rem 0', background: 'none', border: 'none', borderBottom: activeTab === idx ? '2px solid #6366F1' : '2px solid transparent', color: activeTab === idx ? '#4F46E5' : '#64748B', fontWeight: '600', fontSize: '0.9rem', cursor: 'pointer' }}>
                                    {tab}
                                </button>
                            ))}
                        </div>

                        <div style={{ padding: '2.5rem' }}>
                            <form onSubmit={handleSubmit}>
                                <AnimatePresence mode="wait">
                                    <motion.div key={activeTab} initial={{ opacity: 0, x: 5 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -5 }} transition={{ duration: 0.2 }}>
                                        {activeTab === 0 && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Event Name</label>
                                                    <input type="text" name="eventName" placeholder="Summer Gala 2024" value={formData.eventName} onChange={handleChange} required style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '0.95rem', background: '#F8FAFC', outline: 'none' }} />
                                                </div>
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                                    <div>
                                                        <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Date</label>
                                                        <input type="date" name="eventDate" value={formData.eventDate} onChange={handleChange} required style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#F8FAFC', outline: 'none' }} />
                                                    </div>
                                                    <div>
                                                        <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Time</label>
                                                        <input type="time" name="eventTime" value={formData.eventTime} onChange={handleChange} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#F8FAFC', outline: 'none' }} />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Venue / Location</label>
                                                    <div style={{ position: 'relative' }}>
                                                        <MapPin size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                                        <input type="text" name="facility" placeholder="Grand Ballroom" value={formData.facility} onChange={handleChange} required style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#F8FAFC', outline: 'none' }} />
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {activeTab === 1 && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Photographers (Select all that apply)</label>
                                                <div style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                                                    gap: '0.75rem',
                                                    maxHeight: '300px',
                                                    overflowY: 'auto',
                                                    padding: '0.5rem',
                                                    border: '1px solid #E2E8F0',
                                                    borderRadius: '8px',
                                                    background: 'white'
                                                }}>
                                                    {photographers.map(p => (
                                                        <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem', borderRadius: '6px', backgroundColor: formData.photographerIds.includes(p.id) ? '#EEF2FF' : 'transparent' }}>
                                                            <input
                                                                type="checkbox"
                                                                id={`photographer-${p.id}`}
                                                                checked={formData.photographerIds.includes(p.id)}
                                                                onChange={(e) => {
                                                                    const isChecked = e.target.checked;
                                                                    setFormData(prev => {
                                                                        const currentIds = prev.photographerIds || [];
                                                                        let newIds;
                                                                        if (isChecked) {
                                                                            newIds = [...currentIds, p.id];
                                                                        } else {
                                                                            newIds = currentIds.filter(id => id !== p.id);
                                                                        }
                                                                        return { ...prev, photographerIds: newIds };
                                                                    });
                                                                }}
                                                                style={{ width: '16px', height: '16px', accentColor: '#4F46E5', cursor: 'pointer' }}
                                                            />
                                                            <label htmlFor={`photographer-${p.id}`} style={{ fontSize: '0.9rem', color: '#334155', cursor: 'pointer', flex: 1 }}>
                                                                <div style={{ fontWeight: '500' }}>{p.name || p.full_name}</div>
                                                                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{p.organization || 'Freelance'}</div>
                                                            </label>
                                                        </div>
                                                    ))}
                                                    {photographers.length === 0 && (
                                                        <div style={{ padding: '1rem', gridColumn: '1/-1', textAlign: 'center', color: '#64748B', fontSize: '0.9rem' }}>
                                                            No photographers found.
                                                        </div>
                                                    )}
                                                </div>
                                                {/* Consent section removed and moved to attendee login */}
                                            </div>
                                        )}

                                        {activeTab === 2 && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Occasion Type</label>
                                                    <select name="eventType" value={formData.eventType} onChange={handleChange} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #E2E8F0', background: 'white' }}>
                                                        <option value="wedding">Wedding</option>
                                                        <option value="birthday">Birthday</option>
                                                        <option value="corporate">Corporate</option>
                                                    </select>
                                                </div>
                                                <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '1.5rem' }}>
                                                    <h3 style={{ fontSize: '1rem', fontWeight: '800', color: '#1E293B', marginBottom: '1.25rem' }}>Contact Details</h3>
                                                    <div style={{ display: 'grid', gap: '1.25rem' }}>
                                                        <input className="form-input" placeholder="Organizer Name" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #ffffffff' }} name="ownerName" value={formData.ownerName} onChange={handleChange} />
                                                        <input className="form-input" placeholder="Email Address" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #ffffffff' }} name="ownerEmail" value={formData.ownerEmail} onChange={handleChange} />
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
                                    borderTop: '1px solid #F1F5F9',
                                    flexWrap: 'wrap' // Allow wrapping on small screens
                                }}>
                                    {activeTab > 0 && (
                                        <button type="button" onClick={() => setActiveTab(activeTab - 1)} style={{ padding: '0.75rem 1.5rem', borderRadius: '10px', fontWeight: '600', border: '1px solid #E2E8F0', background: 'white', color: '#64748B', cursor: 'pointer', flex: '1 1 auto' }}>Back</button>
                                    )}
                                    <button type="submit" disabled={isSubmitting} style={{ flex: '2 1 200px', padding: '0.75rem 1.5rem', borderRadius: '10px', fontWeight: '700', background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)', border: 'none', color: 'white', cursor: 'pointer', boxShadow: '0 4px 12px rgba(99, 102, 241, 0.2)' }}>
                                        {isSubmitting ? 'Creating...' : (activeTab === tabs.length - 1 ? 'Create Event' : 'Continue')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </StandardCard>
                </motion.div>
            </div>
        </div>
    );
}


export default EventRegistration;
