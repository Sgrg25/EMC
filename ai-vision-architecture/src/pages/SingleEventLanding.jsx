import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, MapPin, Mail, ArrowRight, Lock, CheckCircle, AlertCircle, QrCode, Download, Camera } from 'lucide-react';
import QRCode from 'qrcode';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import TypingText from '../components/TypingText';
import { getEventCover } from '../utils/eventConstants';
import { eventAPI, authAPI } from '../services/api';
import { useToast } from '../context/ToastContext';

function SingleEventLanding() {
    const { eventId } = useParams();
    const navigate = useNavigate();
    const { addToast } = useToast();

    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [authStep, setAuthStep] = useState('email'); // 'email' | 'otp'
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [qrCodeUrl, setQrCodeUrl] = useState(null);

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8001';

    // Generate QR code as fallback
    const generateQRCode = async (evtId) => {
        try {
            const registrationUrl = `${window.location.origin}/attendee-registration?eventId=${evtId}`;
            const qrDataUrl = await QRCode.toDataURL(registrationUrl, {
                width: 256,
                margin: 2,
                color: { dark: '#000000', light: '#ffffff' }
            });
            setQrCodeUrl(qrDataUrl);
        } catch (err) {
            console.error('Failed to generate QR code:', err);
        }
    };

    // Fetch Event Details
    useEffect(() => {
        const fetchEvent = async () => {
            try {
                const result = await eventAPI.getById(eventId);
                if (result.status === 'success') {
                    setEvent(result.event);
                    // Use stored QR code if available, otherwise generate
                    if (result.event.qr_code_path) {
                        setQrCodeUrl(`${apiUrl}${result.event.qr_code_path}`);
                    } else {
                        await generateQRCode(eventId);
                    }
                } else {
                    setError('Event not found.');
                }
            } catch (err) {
                console.error("Failed to load event", err);
                setError('Unable to load event details.');
            } finally {
                setLoading(false);
            }
        };

        if (eventId) {
            fetchEvent();
        }
    }, [eventId]);

    // Download QR Code
    const downloadQRCode = async () => {
        if (qrCodeUrl) {
            try {
                const response = await fetch(qrCodeUrl);
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `event-${eventId}-qr.png`;
                link.click();
                window.URL.revokeObjectURL(url);
                addToast('QR Code downloaded!', 'success');
            } catch (err) {
                // Fallback for cross-origin
                const link = document.createElement('a');
                link.href = qrCodeUrl;
                link.download = `event-${eventId}-qr.png`;
                link.click();
            }
        }
    };

    const handleSendOtp = async (e) => {
        e.preventDefault();
        if (!email) return;

        setIsSubmitting(true);
        setError(null);

        try {
            const result = await authAPI.sendOtp(email, eventId);
            if (result.status === 'success') {
                addToast(`OTP sent to ${email}`, 'success');
                // For demo/dev purposes, showing OTP in toast if returned
                if (result.debug_otp) {
                    console.log("DEBUG OTP:", result.debug_otp);
                    addToast(`Dev OTP: ${result.debug_otp}`, 'info');
                }
                setAuthStep('otp');
            } else {
                setError('Failed to send OTP. Please try again.');
            }
        } catch (err) {
            setError(err.message || 'Error sending OTP');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        if (!otp) return;

        setIsSubmitting(true);
        setError(null);

        try {
            const result = await authAPI.verifyOtp(email, otp);
            if (result.status === 'success') {
                addToast('Secure access verified', 'success');

                // If user is already registered, skip registration and go to dashboard
                if (result.attendee_id) {
                    setTimeout(() => {
                        navigate(`/attendee/dashboard/attendee-${result.attendee_id}?eventId=${eventId}`);
                    }, 500);
                } else {
                    // Otherwise go to registration - skip details form for faster flow
                    setTimeout(() => {
                        navigate(`/attendee-registration?eventId=${eventId}&email=${encodeURIComponent(email)}&directScan=true`);
                    }, 500);
                }
            } else {
                setError('Invalid OTP. Please check your code.');
                addToast("Invalid OTP", "error");
            }
        } catch (err) {
            setError('Verification failed.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const [showAuth, setShowAuth] = useState(false);

    if (loading) {
        return (
            <div style={{ minHeight: '100vh', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="loading-spinner" style={{ borderColor: '#eee', borderTopColor: '#000' }} />
            </div>
        );
    }

    if (error && !event) {
        return (
            <div style={{ minHeight: '100vh', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                <AlertCircle size={48} color="#ef4444" style={{ marginBottom: '1rem' }} />
                <h2 style={{ fontSize: '1.5rem', fontWeight: '800' }}>Event Unavailable</h2>
                <p style={{ color: '#666' }}>{error}</p>
            </div>
        );
    }

    return (
        <div className="landing-page" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <HeroBackground />

            <div className="container" style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                zIndex: 10,
                padding: '2rem 1rem'
            }}>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(300px, 1.2fr) minmax(300px, 1fr)',
                    gap: '4rem',
                    alignItems: 'center',
                    width: '100%',
                    maxWidth: '1200px'
                }}>
                    <motion.div
                        initial={{ opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.6 }}
                    >
                        <h1 style={{
                            fontSize: 'clamp(2.5rem, 5vw, 4rem)',
                            fontWeight: '800',
                            lineHeight: 1.1,
                            marginBottom: '1.5rem',
                            color: '#fff'
                        }}>
                            {event.name}
                        </h1>

                        <div style={{
                            display: 'flex',
                            gap: '1.5rem',
                            color: 'rgba(255,255,255,0.6)',
                            fontSize: '1rem',
                            marginBottom: '3rem',
                            fontFamily: 'Space Mono, monospace'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Calendar size={18} color="hsl(var(--primary))" />
                                {new Date(event.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <MapPin size={18} color="hsl(var(--primary))" />
                                {event.location}
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                            <button className="btn-primary" onClick={() => setShowAuth(true)} style={{ padding: '1rem 2.5rem', fontSize: '1.1rem' }}>
                                <Mail size={20} style={{ marginRight: '0.75rem' }} />
                                Continue with email
                            </button>
                            <button
                                className="btn-secondary"
                                onClick={() => navigate('/photo-upload')}
                                style={{
                                    padding: '0.875rem 2rem',
                                    background: 'rgba(255,255,255,0.05)',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    color: '#fff'
                                }}
                            >
                                <Download size={20} style={{ marginRight: '0.5rem', transform: 'rotate(180deg)' }} />
                                Upload Image
                            </button>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.6, delay: 0.2 }}
                        style={{ position: 'relative' }}
                    >
                        <div style={{
                            borderRadius: '32px',
                            overflow: 'hidden',
                            border: '1px solid rgba(255,255,255,0.1)',
                            boxShadow: '0 30px 60px -12px rgba(0,0,0,0.5)',
                            aspectRatio: '4/3'
                        }}>
                            <img
                                src={getEventCover(event.id)}
                                onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80' }}
                                alt={event.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                        </div>
                        {/* Red banner removed */}
                    </motion.div>
                </div>
            </div>

            <AnimatePresence>
                {showAuth && (
                    <div style={{
                        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100
                    }} onClick={() => setShowAuth(false)}>
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            style={{
                                background: 'linear-gradient(135deg, rgba(30,41,59,0.9), rgba(15,23,42,0.9))',
                                padding: '3rem', borderRadius: '32px', width: '100%', maxWidth: '450px',
                                border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)'
                            }}
                            onClick={e => e.stopPropagation()}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                                <h3 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#fff' }}>Attendee Access</h3>
                                <button onClick={() => setShowAuth(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.5)', fontSize: '1.5rem' }}>✕</button>
                            </div>

                            {authStep === 'email' ? (
                                <form onSubmit={handleSendOtp}>
                                    <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '2rem' }}>Verify your identity to locate your event photos.</p>
                                    <div style={{ marginBottom: '2rem' }}>
                                        <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.75rem', fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)' }}>Email Address</label>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                            placeholder="you@example.com"
                                            style={{
                                                width: '100%', padding: '1rem', borderRadius: '12px',
                                                background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)',
                                                color: '#fff', outline: 'none', fontSize: '1rem'
                                            }}
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        className="btn-primary"
                                        style={{ width: '100%', justifyContent: 'center', padding: '1rem' }}
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? 'Sending...' : 'Get Secure Code'}
                                    </button>
                                </form>
                            ) : (
                                <form onSubmit={handleVerifyOtp}>
                                    <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '2rem' }}>Enter the code sent to <strong>{email}</strong></p>
                                    <div style={{ marginBottom: '2rem' }}>
                                        <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.75rem', fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)' }}>6-Digit Code</label>
                                        <input
                                            type="text"
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                            required
                                            maxLength={6}
                                            style={{
                                                width: '100%', padding: '1rem', borderRadius: '12px',
                                                background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)',
                                                color: '#fff', outline: 'none', fontSize: '1.75rem',
                                                letterSpacing: '0.3em', textAlign: 'center', fontFamily: 'Space Mono, monospace'
                                            }}
                                        />
                                    </div>
                                    {error && <p style={{ color: '#ef4444', fontSize: '0.85rem', marginBottom: '1.5rem' }}>{error}</p>}
                                    <button
                                        type="submit"
                                        className="btn-primary"
                                        style={{ width: '100%', justifyContent: 'center', padding: '1rem' }}
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? 'Verifying...' : 'Confirm Access'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAuthStep('email')}
                                        style={{ width: '100%', marginTop: '1.5rem', background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', fontSize: '0.9rem', cursor: 'pointer', textDecoration: 'underline' }}
                                    >
                                        Change Email
                                    </button>
                                </form>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default SingleEventLanding;
