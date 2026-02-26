import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Camera, User, Mail, Shield, CheckCircle, ArrowRight, Aperture, ArrowLeft, Loader2 } from 'lucide-react';
import '../landing.css';
import { useToast } from '../context/ToastContext';
import { authAPI, eventAPI } from '../services/api';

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

function AttendeeRegistration() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const eventIdParam = searchParams.get('eventId') || '';
    const storageKey = `attendee_registration_${eventIdParam || 'generic'}`;

    // Read the dummy configuration toggle set during Event Registration
    const consentSetting = localStorage.getItem(`requireConsent_${eventIdParam}`);
    const [requireConsent] = useState(consentSetting !== 'false');

    // Helper to initialize state from localStorage
    const getInitialState = () => {
        try {
            const savedState = localStorage.getItem(storageKey);
            if (savedState) {
                return JSON.parse(savedState);
            }
        } catch (e) {
            console.error('Failed to load saved registration state', e);
        }
        return null;
    };

    const savedState = getInitialState();

    const urlEmail = searchParams.get('email') || '';

    const [formData, setFormData] = useState(() => {
        const initial = savedState?.formData || {
            eventId: eventIdParam,
            fullName: '',
            email: urlEmail,
            phone: '',
            faceDistribution: false,
            selfieRegistration: false,
            photographyService: false
        };
        // Always prioritize email from URL if present
        if (urlEmail) initial.email = urlEmail;
        return initial;
    });
    const [eventName, setEventName] = useState('Attendee Access');

    const [step, setStep] = useState(savedState?.step || 1); // 1: Details, 2: Camera
    const [selfie, setSelfie] = useState(null);
    const [submitted, setSubmitted] = useState(false);
    const [cameraActive, setCameraActive] = useState(false);
    const [videoReady, setVideoReady] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);

    // OTP State
    const [otp, setOtp] = useState('');
    const [isOtpSent, setIsOtpSent] = useState(savedState?.isOtpSent || false);
    const [isOtpSending, setIsOtpSending] = useState(false);
    const [isEmailVerified, setIsEmailVerified] = useState(false);

    // Save state to localStorage whenever it changes
    useEffect(() => {
        try {
            const stateToSave = {
                formData,
                step,
                isOtpSent,
                timestamp: new Date().getTime()
            };
            localStorage.setItem(storageKey, JSON.stringify(stateToSave));
        } catch (e) {
            console.error('Failed to save registration state', e);
        }
    }, [formData, step, isOtpSent, storageKey]);

    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);

    const { addToast } = useToast();

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
        if (name === 'email') {
            setIsEmailVerified(false);
            setIsOtpSent(false);
        }
    };

    const handleSendOtp = async () => {
        if (!formData.email || !formData.email.includes('@')) {
            addToast('Please enter a valid email address.', 'error');
            return;
        }

        setIsOtpSending(true);
        try {
            // We use '0' as eventId for generic OTP if the backend supports it, 
            // or we use the actual eventId if available. 
            // authAPI.sendOtp expects email and eventId
            await authAPI.sendOtp(formData.email, formData.eventId || '0');
            setIsOtpSent(true);
            addToast('OTP sent to your email.', 'success');
        } catch (error) {
            console.error(error);
            addToast(error.message || 'Failed to send OTP.', 'error');
        } finally {
            setIsOtpSending(false);
        }
    };

    const handleVerifyOtp = async () => {
        if (!otp || otp.length < 6) {
            addToast('Please enter a valid 6-digit OTP.', 'error');
            return;
        }

        try {
            const response = await authAPI.verifyOtp(formData.email, otp);
            if (response.verified) {
                setIsEmailVerified(true);
                addToast('Email verified successfully!', 'success');
            } else {
                addToast('Invalid OTP. Please try again.', 'error');
            }
        } catch (error) {
            console.error(error);
            addToast('OTP verification failed.', 'error');
        }
    };



    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'user',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                }
            });

            streamRef.current = stream;
            setCameraActive(true);
            setVideoReady(false);

            setTimeout(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play().catch(e => console.log('Video play error:', e));
                }
            }, 100);
        } catch (err) {
            addToast('Unable to access camera. Please check permissions.', 'error');
            console.error('Camera error:', err);
        }
    };

    const handleVideoLoaded = () => {
        setVideoReady(true);
    };

    const captureSelfie = () => {
        if (videoRef.current && canvasRef.current && videoReady) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const context = canvas.getContext('2d');
            context.translate(canvas.width, 0);
            context.scale(-1, 1);
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            context.setTransform(1, 0, 0, 1, 0, 0);
            const imageData = canvas.toDataURL('image/jpeg', 0.9);
            setSelfie(imageData);
            stopCamera();
            addToast("Face scan captured successfully.", "info");
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
        setVideoReady(false);
    };

    const retakeSelfie = () => {
        setSelfie(null);
        startCamera();
    };

    const handleNextStep = (e) => {
        e.preventDefault();

        if (!isEmailVerified) {
            addToast("Please verify your email to continue.", "error");
            return;
        }

        if (!formData.eventId || !formData.fullName || !formData.email || (requireConsent && (!formData.faceDistribution || !formData.selfieRegistration))) {
            addToast("Please fill in all required fields and provide consent.", "error");
            return;
        }
        setStep(2);
    };

    const handleBackStep = () => {
        stopCamera();
        setStep(1);
    };

    const handleSubmit = async () => {
        if (!selfie) {
            addToast('Please capture your biometric scan before submitting.', 'error');
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            const response = await fetch(selfie);
            const blob = await response.blob();
            const { attendeeAPI } = await import('../services/api.js');
            const result = await attendeeAPI.register(formData, blob);

            if (result.status === 'success' && result.id) {
                // Clear local storage upon success so the next registration is clean
                localStorage.removeItem(storageKey);

                addToast("Registration complete. Welcome!", "success");
                setTimeout(() => {
                    navigate(`/attendee/welcome/${result.id}`);
                }, 800);
            } else {
                throw new Error(result.message || 'Registration failed');
            }

        } catch (err) {
            console.error('Registration error:', err);
            setError('Registration failed. Please try again.');
            addToast("Registration failed. Please try again.", "error");
        } finally {
            setIsSubmitting(false);
        }
    };

    // Fetch Event Name
    useEffect(() => {
        const fetchEventDetails = async () => {
            if (!eventIdParam) return;
            try {
                const response = await eventAPI.getById(eventIdParam);
                if (response.status === 'success' && response.event) {
                    setEventName(response.event.name);
                }
            } catch (err) {
                console.error("Failed to fetch event details:", err);
            }
        };

        fetchEventDetails();
    }, [eventIdParam]);

    useEffect(() => {
        if (searchParams.get('directScan') === 'true' && step === 1) {
            setFormData(prev => ({
                ...prev,
                consent: true,
                fullName: prev.email ? prev.email.split('@')[0] : 'Guest'
            }));
            setStep(2);
        }

        if (step === 2 && !selfie) {
            startCamera();
        } else {
            stopCamera();
        }

        return () => {
            stopCamera();
        };
    }, [step, searchParams]);

    if (submitted) {
        return (
            <div style={{ minHeight: '100vh', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: '"Inter", sans-serif' }}>
                <StandardCard style={{ maxWidth: '480px', width: '90%', padding: '2.5rem', textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', padding: '1rem', borderRadius: '50%', background: '#ECFDF5', color: '#059669', marginBottom: '1.5rem' }}>
                        <CheckCircle size={48} />
                    </div>

                    <h2 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#1E293B', marginBottom: '1rem' }}>
                        Registration Complete
                    </h2>

                    <p style={{ color: '#64748B', lineHeight: 1.6, marginBottom: '2rem' }}>
                        You're all set! Our AI system is now processing your biometric profile. You will be able to access your photos shortly by logging in.
                    </p>

                    <div style={{ background: '#F1F5F9', padding: '1rem', borderRadius: '12px', border: '1px solid #E2E8F0', marginBottom: '2rem', textAlign: 'left' }}>
                        <h3 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#334155', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Shield size={16} /> Privacy Secured
                        </h3>
                        <p style={{ fontSize: '0.85rem', color: '#64748B', margin: 0 }}>
                            Your data is encrypted. You can log in securely using your email or face scan once the event is live.
                        </p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <button
                            onClick={() => navigate('/attendee/login')}
                            style={{ width: '100%', background: '#4F46E5', color: 'white', border: 'none', padding: '1rem', borderRadius: '10px', fontSize: '1rem', fontWeight: '600', cursor: 'pointer' }}
                        >
                            Go to Attendee Login
                        </button>
                    </div>
                </StandardCard>
            </div>
        );
    }

    return (
        <div style={{ minHeight: '100dvh', background: '#F8FAFC', position: 'relative', overflow: 'hidden', fontFamily: '"Inter", sans-serif' }}>

            {/* Background Decoration */}
            <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
                <div style={{ position: 'absolute', width: '100%', height: '100%', backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '32px 32px', opacity: 0.4 }} />
                <div style={{
                    position: 'absolute', top: '-10%', left: '-5%', width: '500px', height: '500px',
                    background: 'radial-gradient(circle, rgba(99, 102, 241, 0.05) 0%, transparent 70%)',
                    filter: 'blur(60px)', borderRadius: '50%'
                }} />
                <div style={{
                    position: 'absolute', bottom: '-5%', right: '-5%', width: '600px', height: '600px',
                    background: 'radial-gradient(circle, rgba(59, 130, 246, 0.05) 0%, transparent 70%)',
                    filter: 'blur(80px)', borderRadius: '50%'
                }} />
            </div>

            <div className="container" style={{ position: 'relative', zIndex: 10, minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1rem', overflowY: 'auto' }}>

                {/* Return Button */}
                <div style={{ width: '100%', maxWidth: '500px', padding: '1rem 0 2rem 0', flexShrink: 0 }}>
                    <button
                        onClick={() => navigate(eventIdParam ? `/ZAF/event/${eventIdParam}` : '/ZAF/demo')}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            color: '#64748B',
                            background: 'transparent',
                            border: 'none',
                            fontWeight: '600',
                            cursor: 'pointer',
                            zIndex: 50,
                            transition: 'color 0.2s',
                            fontSize: '0.95rem',
                            padding: 0
                        }}
                        onMouseOver={(e) => e.currentTarget.style.color = '#1E293B'}
                        onMouseOut={(e) => e.currentTarget.style.color = '#64748B'}
                    >
                        <ArrowLeft size={18} />
                        {eventIdParam ? 'Back to Event Details' : 'Back to Demo'}
                    </button>
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', width: '100%', maxWidth: '500px', paddingBottom: '2rem' }}>
                    <AnimatePresence mode="wait">
                        {step === 1 ? (
                            <motion.div
                                key="step1"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{ duration: 0.3 }}
                                style={{ width: '100%', maxWidth: '480px' }}
                            >
                                <StandardCard style={{ padding: '2.5rem' }}>
                                    <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
                                        <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#1E293B', marginBottom: '0.5rem' }}>{eventName}</h1>
                                        <p style={{ color: '#64748B' }}>{eventName === 'Attendee Access' ? 'Enter your details to create your memory profile.' : `Registration for ${eventName}`}</p>
                                    </div>

                                    <form onSubmit={handleNextStep}>
                                        <div style={{ marginBottom: '1.25rem' }}>
                                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Event ID</label>
                                            <input
                                                type="text"
                                                name="eventId"
                                                placeholder="EVT-XXXXXX"
                                                value={formData.eventId}
                                                onChange={handleChange}
                                                readOnly={!!searchParams.get('eventId')}
                                                required
                                                style={{
                                                    width: '100%',
                                                    padding: '0.75rem 1rem',
                                                    borderRadius: '8px',
                                                    border: '1px solid #E2E8F0',
                                                    fontSize: '1rem',
                                                    outline: 'none',
                                                    background: searchParams.get('eventId') ? '#F1F5F9' : '#F8FAFC',
                                                    cursor: searchParams.get('eventId') ? 'not-allowed' : 'text',
                                                    color: searchParams.get('eventId') ? '#94A3B8' : '#1E293B'
                                                }}
                                            />
                                        </div>

                                        <div style={{ marginBottom: '1.25rem' }}>
                                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Full Name</label>
                                            <div style={{ position: 'relative' }}>
                                                <input
                                                    type="text"
                                                    name="fullName"
                                                    placeholder="Jane Doe"
                                                    value={formData.fullName}
                                                    onChange={handleChange}
                                                    required
                                                    style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '1rem', outline: 'none', background: '#F8FAFC' }}
                                                />
                                                <User size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                            </div>
                                        </div>

                                        <div style={{ marginBottom: '1.25rem' }}>
                                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Email</label>
                                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                <div style={{ position: 'relative', flex: '1 1 200px' }}>
                                                    <input
                                                        type="email"
                                                        name="email"
                                                        placeholder="jane@example.com"
                                                        value={formData.email}
                                                        onChange={handleChange}
                                                        required
                                                        style={{
                                                            width: '100%',
                                                            padding: '0.75rem 1rem 0.75rem 2.5rem',
                                                            borderRadius: '8px',
                                                            border: '1px solid #E2E8F0',
                                                            fontSize: '1rem',
                                                            outline: 'none',
                                                            background: isEmailVerified ? '#F1F5F9' : '#F8FAFC',
                                                        }}
                                                    />
                                                    <Mail size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                                </div>
                                                {!isEmailVerified && (
                                                    <button
                                                        type="button"
                                                        onClick={handleSendOtp}
                                                        disabled={!formData.email || isOtpSending}
                                                        style={{
                                                            flex: '1 1 auto',
                                                            padding: '0.75rem 1.25rem',
                                                            borderRadius: '8px',
                                                            background: '#1E293B',
                                                            color: 'white',
                                                            border: 'none',
                                                            fontWeight: '600',
                                                            cursor: (!formData.email || isOtpSending) ? 'not-allowed' : 'pointer',
                                                            whiteSpace: 'nowrap'
                                                        }}
                                                    >
                                                        {isOtpSending ? <Loader2 size={16} className="spin-slow" /> : (isOtpSent ? "Resend" : "Send OTP")}
                                                    </button>
                                                )}
                                            </div>
                                            {isEmailVerified && (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem', color: '#059669', fontSize: '0.875rem', fontWeight: '500' }}>
                                                    <CheckCircle size={14} /> Email Verified
                                                </div>
                                            )}
                                        </div>

                                        {isOtpSent && !isEmailVerified && (
                                            <div style={{ marginBottom: '1.25rem' }}>
                                                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Enter OTP</label>
                                                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                    <div style={{ position: 'relative', flex: '1 1 200px' }}>
                                                        <input
                                                            type="text"
                                                            value={otp}
                                                            onChange={(e) => setOtp(e.target.value)}
                                                            placeholder="123456"
                                                            maxLength={6}
                                                            style={{
                                                                width: '100%',
                                                                padding: '0.75rem 1rem 0.75rem 2.5rem',
                                                                borderRadius: '8px',
                                                                border: '1px solid #E2E8F0',
                                                                fontSize: '1rem',
                                                                outline: 'none',
                                                                background: '#F8FAFC',
                                                                letterSpacing: '4px',
                                                                fontWeight: '700'
                                                            }}
                                                        />
                                                        <Shield size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={handleVerifyOtp}
                                                        disabled={!otp || otp.length < 6}
                                                        style={{
                                                            flex: '1 1 auto',
                                                            padding: '0.75rem 1.25rem',
                                                            borderRadius: '8px',
                                                            background: '#4F46E5',
                                                            color: 'white',
                                                            border: 'none',
                                                            fontWeight: '600',
                                                            cursor: (!otp || otp.length < 6) ? 'not-allowed' : 'pointer',
                                                            whiteSpace: 'nowrap'
                                                        }}
                                                    >
                                                        Verify
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {requireConsent && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                                                {[
                                                    { id: 'faceDistribution', label: 'I consent to the use of facial recognition technology to identify me in event photographs and securely distribute my images.' },
                                                    { id: 'selfieRegistration', label: 'I consent to the collection and processing of my selfie for identity verification and accurate photo matching.' },
                                                    // { id: 'photographyService', label: 'I consent to being photographed during the event, with the images processed and shared in accordance with the applicable privacy policy.' }
                                                ].map((item) => (
                                                    <div
                                                        key={item.id}
                                                        onClick={() => setFormData(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                                                        style={{
                                                            display: 'flex', alignItems: 'center', gap: '1rem',
                                                            padding: '0.75rem 1rem', borderRadius: '12px',
                                                            border: formData[item.id] ? '1px solid #6366F1' : '1px solid #E2E8F0',
                                                            backgroundColor: formData[item.id] ? '#F5F7FF' : 'white',
                                                            cursor: 'pointer', transition: 'all 0.2s ease'
                                                        }}
                                                    >
                                                        <div style={{
                                                            minWidth: '20px', width: '20px', height: '20px', borderRadius: '6px',
                                                            border: '2px solid', borderColor: formData[item.id] ? '#6366F1' : '#CBD5E1',
                                                            backgroundColor: formData[item.id] ? '#6366F1' : 'white',
                                                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                                                        }}>
                                                            {formData[item.id] && <CheckCircle size={14} color="white" />}
                                                        </div>
                                                        <span style={{ fontWeight: '500', color: '#1E293B', fontSize: '0.85rem', lineHeight: 1.4 }}>{item.label}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <button
                                            type="submit"
                                            disabled={!isEmailVerified || (requireConsent && (!formData.faceDistribution || !formData.selfieRegistration))}
                                            style={{ width: '100%', background: (isEmailVerified && (!requireConsent || (formData.faceDistribution && formData.selfieRegistration))) ? '#4F46E5' : '#94A3B8', color: 'white', border: 'none', padding: '1rem', borderRadius: '10px', fontSize: '1rem', fontWeight: '600', cursor: (isEmailVerified && (!requireConsent || (formData.faceDistribution && formData.selfieRegistration))) ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                                        >
                                            Continue to Biometrics <ArrowRight size={18} />
                                        </button>

                                        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
                                            <span style={{ color: '#64748B', fontSize: '0.875rem' }}>
                                                Already registered?{' '}
                                                <span onClick={() => navigate('/attendee/login')} style={{ color: '#4F46E5', fontWeight: '600', cursor: 'pointer', textDecoration: 'underline' }}>
                                                    Login here
                                                </span>
                                            </span>
                                        </div>
                                    </form>
                                </StandardCard>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="step2"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={{ duration: 0.3 }}
                                style={{ width: '100%', maxWidth: '500px' }}
                            >
                                <StandardCard style={{ padding: 0, overflow: 'hidden' }}>
                                    <div style={{ padding: '1.5rem', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', background: 'white' }}>
                                        <button onClick={handleBackStep} style={{ background: 'none', border: 'none', cursor: 'pointer', marginRight: '1rem', color: '#64748B', display: 'flex', alignItems: 'center' }}>
                                            <ArrowLeft size={20} />
                                        </button>
                                        <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', margin: 0 }}>Biometric Scan</h2>
                                    </div>

                                    <div style={{ position: 'relative', width: '100%', height: 'auto', aspectRatio: '3/4', maxHeight: '60vh', background: '#0F172A', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                                        {cameraActive ? (
                                            <>
                                                <video
                                                    ref={videoRef}
                                                    autoPlay
                                                    playsInline
                                                    muted
                                                    onLoadedMetadata={handleVideoLoaded}
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)', display: 'block' }}
                                                />

                                                {/* Minimalist Face Overlay */}
                                                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                                                    <div style={{
                                                        width: '240px', height: '300px',
                                                        border: '2px solid rgba(255, 255, 255, 0.3)',
                                                        borderRadius: '40%',
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                                                    }}>
                                                        <div style={{ width: '100%', height: '2px', background: 'rgba(56, 189, 248, 0.6)', boxShadow: '0 0 10px rgba(56, 189, 248, 0.5)' }} />
                                                    </div>
                                                </div>

                                                <div style={{ position: 'absolute', bottom: 'calc(2rem + var(--safe-bottom))', zIndex: 20 }}>
                                                    <button
                                                        type="button"
                                                        onClick={captureSelfie}
                                                        disabled={!videoReady}
                                                        style={{
                                                            background: 'white', color: '#0F172A', border: 'none',
                                                            padding: '1rem 2rem', borderRadius: '100px',
                                                            fontSize: '1rem', fontWeight: '600', cursor: 'pointer',
                                                            display: 'flex', alignItems: 'center', gap: '0.5rem',
                                                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
                                                        }}
                                                    >
                                                        <Aperture size={20} /> Capture Face
                                                    </button>
                                                </div>
                                            </>
                                        ) : selfie ? (
                                            <>
                                                <img
                                                    src={selfie}
                                                    alt="Scan"
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)', display: 'block' }}
                                                />
                                                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent 30%)', pointerEvents: 'none' }} />
                                                <div style={{ position: 'absolute', bottom: 'calc(2rem + var(--safe-bottom))', display: 'flex', gap: '1rem', zIndex: 20 }}>
                                                    <button
                                                        onClick={retakeSelfie}
                                                        style={{
                                                            background: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.4)',
                                                            padding: '0.75rem 1.5rem', borderRadius: '100px',
                                                            fontSize: '0.9rem', fontWeight: '600', cursor: 'pointer', backdropFilter: 'blur(4px)'
                                                        }}
                                                    >
                                                        Retake
                                                    </button>
                                                </div>
                                            </>
                                        ) : (
                                            <button onClick={startCamera} style={{ color: 'white' }}>Enable Camera</button>
                                        )}
                                        <canvas ref={canvasRef} style={{ display: 'none' }} />
                                    </div>

                                    {selfie && (
                                        <div style={{ padding: '1.5rem', background: 'white', borderTop: '1px solid #E2E8F0' }}>
                                            <button
                                                onClick={handleSubmit}
                                                disabled={isSubmitting}
                                                style={{
                                                    width: '100%', background: '#4F46E5', color: 'white', border: 'none',
                                                    padding: '1rem', borderRadius: '10px', fontSize: '1rem', fontWeight: '600',
                                                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
                                                }}
                                            >
                                                {isSubmitting ? (
                                                    <><Loader2 size={20} className="spin-slow" /> Processing...</>
                                                ) : (
                                                    <>Complete Registration <CheckCircle size={18} /></>
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </StandardCard>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            <style>{`
                @keyframes spin-slow {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .spin-slow {
                    animation: spin-slow 2s linear infinite;
                }
            `}</style>
        </div>
    );
}

export default AttendeeRegistration;
