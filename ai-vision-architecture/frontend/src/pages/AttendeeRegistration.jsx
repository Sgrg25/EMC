import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Camera, User, Mail, Shield, CheckCircle, ArrowRight, Aperture, ArrowLeft, Loader2, ShieldAlert, Glasses, Home } from 'lucide-react';
import '../landing.css';
import { useToast } from '../context/ToastContext';
import { authAPI, eventAPI } from '../services/api';
import { validateEmail } from '../utils/validation';


// --- Shared Components (Mature SaaS) ---

const StandardCard = ({ children, style = {} }) => (
    <div style={{
        background: 'white',
        border: '1px solid #FED7AA',
        borderRadius: '24px',
        boxShadow: '0 10px 25px -5px rgba(249, 115, 22, 0.05)',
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
        if (!formData.email || !validateEmail(formData.email)) {
            addToast('Please enter a complete and valid email address.', 'error');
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
            <div style={{ minHeight: '100vh', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: '"Inter", sans-serif', position: 'relative' }}>
                <div style={{
                    position: 'absolute',
                    top: '5%', bottom: '5%', left: '5%', right: '5%',
                    border: '1px solid #FED7AA', borderRadius: '24px', pointerEvents: 'none'
                }} />

                <StandardCard style={{ maxWidth: '540px', width: '90%', padding: '3.5rem', textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', padding: '1.25rem', borderRadius: '50%', background: '#FFF7ED', color: '#F97316', marginBottom: '2rem' }}>
                        <CheckCircle size={56} />
                    </div>

                    <h2 style={{ fontSize: '2.25rem', fontWeight: '800', color: '#000000', marginBottom: '1rem' }}>
                        Registration Complete
                    </h2>

                    <p style={{ color: '#64748B', fontSize: '1.1rem', fontWeight: '500', lineHeight: 1.6, marginBottom: '2.5rem' }}>
                        You're all set! Our AI system is now processing your biometric profile. You will be able to access your photos shortly.
                    </p>

                    <div style={{ background: '#FFF7ED', padding: '1.5rem', borderRadius: '16px', border: '1px solid #FED7AA', marginBottom: '2.5rem', textAlign: 'left' }}>
                        <h3 style={{ fontSize: '1rem', fontWeight: '700', color: '#9A3412', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <Shield size={20} /> Privacy Secured
                        </h3>
                        <p style={{ fontSize: '0.9rem', color: '#9A3412', opacity: 0.8, margin: 0, fontWeight: '500' }}>
                            Your data is encrypted. You can log in securely using your face scan once the event is live.
                        </p>
                    </div>

                    <button
                        onClick={() => navigate('/attendee/login')}
                        style={{ width: '100%', background: '#F97316', color: 'white', border: 'none', padding: '1.1rem', borderRadius: '100px', fontSize: '1.1rem', fontWeight: '700', cursor: 'pointer', boxShadow: '0 4px 12px rgba(249, 115, 22, 0.2)' }}
                    >
                        Go to Attendee Login
                    </button>
                </StandardCard>
            </div>
        );
    }

    return (
        <div style={{ minHeight: '100dvh', background: '#F8FAFC', position: 'relative', overflow: 'hidden', fontFamily: '"Inter", sans-serif' }}>

            {/* Background Decoration */}
            <div style={{ position: 'absolute', inset: 0, zIndex: 0, backgroundColor: '#FFFFFF' }}>
                <div style={{
                    position: 'absolute',
                    top: '5%', bottom: '5%', left: '5%', right: '5%',
                    border: '1px solid #FED7AA', // Light orange border
                    borderRadius: '24px',
                    pointerEvents: 'none'
                }} />
            </div>

            {/* Top Header */}
            <header style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1.5rem 2.5rem',
                zIndex: 100,
                background: 'transparent'
            }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <img
                        src="/images/logo.png"
                        alt="Logo"
                        style={{ height: '45px', width: 'auto', objectFit: 'contain' }}
                    />
                </div>
                <button
                    onClick={() => navigate('/')}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        backgroundColor: '#F97316',
                        color: 'white',
                        padding: '0.6rem 1.25rem',
                        borderRadius: '10px',
                        border: 'none',
                        fontWeight: '700',
                        fontSize: '0.9rem',
                        cursor: 'pointer',
                        boxShadow: '0 4px 6px -1px rgba(249, 115, 22, 0.2)'
                    }}
                >
                    <Home size={18} /> Home
                </button>
            </header>

            <div className="container" style={{ position: 'relative', zIndex: 10, minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1rem', overflowY: 'auto' }}>

                {/* Return Button */}
                <div style={{ width: '100%', maxWidth: '500px', padding: '1rem 0 2rem 0', flexShrink: 0 }}>
                    <button
                        onClick={() => navigate(eventIdParam ? `/event/${eventIdParam}` : '/demo')}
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
                                <StandardCard style={{ padding: '3rem', maxWidth: '580px', margin: '0 auto' }}>
                                    <div style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
                                        <h1 style={{ fontSize: '2.5rem', fontWeight: '800', color: '#000000', marginBottom: '0.5rem' }}>{eventName}</h1>
                                        <p style={{ color: '#64748B', fontSize: '1.1rem', fontWeight: '500' }}>{eventName === 'Attendee Access' ? 'Enter your details to create your memory profile.' : `Registration for ${eventName}`}</p>
                                    </div>

                                    <form onSubmit={handleNextStep}>
                                        <div style={{ marginBottom: '1.5rem' }}>
                                            <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Event ID</label>
                                            <input
                                                type="text"
                                                name="eventId"
                                                placeholder="30"
                                                value={formData.eventId}
                                                onChange={handleChange}
                                                readOnly={!!searchParams.get('eventId')}
                                                required
                                                style={{
                                                    width: '100%',
                                                    padding: '1rem 1.25rem',
                                                    borderRadius: '12px',
                                                    border: '1px solid #FED7AA',
                                                    fontSize: '1.1rem',
                                                    outline: 'none',
                                                    background: searchParams.get('eventId') ? '#F1F5F9' : '#F8FAFC',
                                                    cursor: searchParams.get('eventId') ? 'not-allowed' : 'text',
                                                    color: '#94A3B8'
                                                }}
                                            />
                                        </div>

                                        <div style={{ marginBottom: '1.5rem' }}>
                                            <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Name</label>
                                            <div style={{ position: 'relative' }}>
                                                <input
                                                    type="text"
                                                    name="fullName"
                                                    placeholder="Enter Full Name"
                                                    value={formData.fullName}
                                                    onChange={handleChange}
                                                    required
                                                    style={{ width: '100%', padding: '1rem 1.25rem 1rem 3.5rem', borderRadius: '12px', border: '1px solid #FED7AA', fontSize: '1.1rem', outline: 'none', background: '#FFFFFF' }}
                                                />
                                                <User size={20} style={{ position: 'absolute', left: '1.25rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                            </div>
                                        </div>

                                        <div style={{ marginBottom: '1.5rem' }}>
                                            <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Email Address</label>
                                            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                                                <div style={{ position: 'relative', flex: 1 }}>
                                                    <input
                                                        type="email"
                                                        name="email"
                                                        placeholder="example23@gmail.com"
                                                        value={formData.email}
                                                        onChange={handleChange}
                                                        required
                                                        style={{
                                                            width: '100%',
                                                            padding: '1rem 1.25rem 1rem 3.5rem',
                                                            borderRadius: '12px',
                                                            border: '1px solid #FED7AA',
                                                            fontSize: '1.1rem',
                                                            outline: 'none',
                                                            background: isEmailVerified ? '#F1F5F9' : '#F1F5F9',
                                                        }}
                                                    />
                                                    <Mail size={20} style={{ position: 'absolute', left: '1.25rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                                </div>
                                                {!isEmailVerified && (
                                                    <button
                                                        type="button"
                                                        onClick={handleSendOtp}
                                                        disabled={!formData.email || isOtpSending}
                                                        style={{
                                                            padding: '1rem 2rem',
                                                            borderRadius: '100px',
                                                            background: '#F97316',
                                                            color: 'white',
                                                            border: 'none',
                                                            fontWeight: '700',
                                                            fontSize: '1rem',
                                                            cursor: (!formData.email || isOtpSending) ? 'not-allowed' : 'pointer',
                                                            boxShadow: '0 4px 6px rgba(249, 115, 22, 0.2)',
                                                            whiteSpace: 'nowrap'
                                                        }}
                                                    >
                                                        {isOtpSending ? <Loader2 size={20} className="spin-slow" /> : (isOtpSent ? "Resend" : "Send OTP")}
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
                                            <div style={{ marginBottom: '1.5rem' }}>
                                                <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Enter OTP</label>
                                                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                                                    <div style={{ position: 'relative', flex: 1 }}>
                                                        <input
                                                            type="text"
                                                            value={otp}
                                                            onChange={(e) => setOtp(e.target.value)}
                                                            placeholder="123456"
                                                            maxLength={6}
                                                            style={{
                                                                width: '100%',
                                                                padding: '1rem 1.25rem 1rem 3.5rem',
                                                                borderRadius: '12px',
                                                                border: '1px solid #FED7AA',
                                                                fontSize: '1.1rem',
                                                                outline: 'none',
                                                                background: '#F8FAFC',
                                                                letterSpacing: '4px',
                                                                fontWeight: '700'
                                                            }}
                                                        />
                                                        <Shield size={20} style={{ position: 'absolute', left: '1.25rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={handleVerifyOtp}
                                                        disabled={!otp || otp.length < 6}
                                                        style={{
                                                            padding: '1rem 2rem',
                                                            borderRadius: '100px',
                                                            background: '#4F46E5', // Keeping Blue for Verify Button as per standard or should I change to orange? Mockup doesn't show OTP verify. I'll use orange for consistency.
                                                            backgroundColor: '#F97316',
                                                            color: 'white',
                                                            border: 'none',
                                                            fontWeight: '700',
                                                            fontSize: '1rem',
                                                            cursor: (!otp || otp.length < 6) ? 'not-allowed' : 'pointer',
                                                            boxShadow: '0 4px 6px rgba(249, 115, 22, 0.2)',
                                                            whiteSpace: 'nowrap'
                                                        }}
                                                    >
                                                        Verify
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {requireConsent && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2.5rem', marginTop: '1.5rem' }}>
                                                {[
                                                    { id: 'faceDistribution', label: 'I Consent To The Use Of Facial Recognition Technology To Identify Me In Event Photographs And Securely Distribute My Images.' },
                                                    { id: 'selfieRegistration', label: 'I Consent To The Collection And Processing Of My Selfie For Identity Verification And Accurate Photo Matching.' },
                                                ].map((item) => (
                                                    <div
                                                        key={item.id}
                                                        onClick={() => setFormData(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                                                        style={{
                                                            display: 'flex', alignItems: 'center', gap: '1.5rem',
                                                            padding: '1.5rem 2rem', borderRadius: '16px',
                                                            border: '1px solid #FED7AA',
                                                            backgroundColor: 'white',
                                                            cursor: 'pointer', transition: 'all 0.2s ease'
                                                        }}
                                                    >
                                                        <div style={{
                                                            minWidth: '24px', width: '24px', height: '24px',
                                                            border: '2px solid #000000',
                                                            backgroundColor: 'white',
                                                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                                                        }}>
                                                            {formData[item.id] && <div style={{ width: '14px', height: '14px', backgroundColor: '#000000' }} />}
                                                        </div>
                                                        <span style={{ fontWeight: '700', color: '#000000', fontSize: '1rem', lineHeight: 1.5, flex: 1 }}>{item.label}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <div style={{ textAlign: 'center' }}>
                                            <button
                                                type="submit"
                                                disabled={!isEmailVerified || (requireConsent && (!formData.faceDistribution || !formData.selfieRegistration))}
                                                style={{
                                                    background: 'white',
                                                    color: '#F97316',
                                                    border: '1.5px solid #F97316',
                                                    padding: '1rem 3.5rem',
                                                    borderRadius: '100px',
                                                    fontSize: '1.25rem',
                                                    fontWeight: '700',
                                                    cursor: (isEmailVerified && (!requireConsent || (formData.faceDistribution && formData.selfieRegistration))) ? 'pointer' : 'not-allowed',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '0.5rem',
                                                    boxShadow: '0 4px 15px -3px rgba(249, 115, 22, 0.1)',
                                                    opacity: (isEmailVerified && (!requireConsent || (formData.faceDistribution && formData.selfieRegistration))) ? 1 : 0.6
                                                }}
                                            >
                                                Continue To Biometrics
                                            </button>
                                        </div>

                                        <div style={{ textAlign: 'center', marginTop: '2.5rem' }}>
                                            <p style={{ color: '#000000', fontSize: '0.85rem', fontWeight: '700', margin: 0 }}>
                                                By Providing, I Agree To The Privacy Policy And Terms Of Service.
                                            </p>
                                        </div>

                                        <div style={{ textAlign: 'center', marginTop: '2rem' }}>
                                            <span style={{ color: '#64748B', fontSize: '0.95rem', fontWeight: '600' }}>
                                                Already registered?{' '}
                                                <span onClick={() => navigate('/attendee/login')} style={{ color: '#F97316', fontWeight: '800', cursor: 'pointer', textDecoration: 'underline' }}>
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
                                style={{ width: '100%', maxWidth: '800px', margin: '0 auto' }}
                            >
                                <StandardCard style={{ padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'white' }}>

                                    {/* Header Section */}
                                    <div style={{ textAlign: 'center', marginBottom: '2.5rem', width: '100%', position: 'relative' }}>
                                        <button
                                            onClick={handleBackStep}
                                            style={{ position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#F97316', display: 'flex', alignItems: 'center' }}
                                        >
                                            <ArrowLeft size={28} strokeWidth={2.5} />
                                        </button>
                                        <h2 style={{ fontSize: '2.25rem', fontWeight: '800', color: '#000000', margin: '0 0 0.5rem 0' }}>Click a Selfie</h2>
                                        <p style={{ fontSize: '1.1rem', color: '#64748B', margin: 0, fontWeight: '500' }}>Please take a clear selfie for best results</p>
                                    </div>

                                    {/* Main Content Area: 3 Columns (Icons - Camera - Icons) */}
                                    <div style={{
                                        display: 'flex',
                                        flexDirection: window.innerWidth > 768 ? 'row' : 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '3rem',
                                        width: '100%'
                                    }}>

                                        {/* Left Icons */}
                                        <div style={{ display: 'flex', flexDirection: window.innerWidth > 768 ? 'column' : 'row', gap: '2.5rem', alignItems: 'center', justifyContent: 'center' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                                                <div style={{ width: '80px', height: '80px', borderRadius: '50%', border: '2px solid #F97316', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F97316', background: '#FFF7ED' }}>
                                                    <User size={36} strokeWidth={1.5} />
                                                </div>
                                                <span style={{ color: '#F97316', fontSize: '1rem', fontWeight: '700' }}>Only 1 face</span>
                                            </div>
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                                                <div style={{ width: '80px', height: '80px', borderRadius: '50%', border: '2px solid #F97316', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F97316', background: '#FFF7ED' }}>
                                                    <Aperture size={36} strokeWidth={1.5} />
                                                </div>
                                                <span style={{ color: '#F97316', fontSize: '1rem', fontWeight: '700' }}>No blur</span>
                                            </div>
                                        </div>

                                        {/* Center Camera Panel */}
                                        <div style={{
                                            position: 'relative',
                                            width: '100%',
                                            maxWidth: '380px',
                                            aspectRatio: '3/4',
                                            background: '#F1F5F9',
                                            borderRadius: '20px',
                                            overflow: 'hidden',
                                            border: '3px solid #FED7AA',
                                            boxShadow: '0 20px 25px -5px rgba(249, 115, 22, 0.1)'
                                        }}>
                                            {cameraActive ? (
                                                <video
                                                    ref={videoRef}
                                                    autoPlay
                                                    playsInline
                                                    muted
                                                    onLoadedMetadata={handleVideoLoaded}
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)', display: 'block' }}
                                                />
                                            ) : selfie ? (
                                                <img
                                                    src={selfie}
                                                    alt="Scan"
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)', display: 'block' }}
                                                />
                                            ) : (
                                                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FFF7ED' }}>
                                                    <button onClick={startCamera} style={{ background: '#F97316', color: 'white', padding: '1rem 2rem', borderRadius: '100px', border: 'none', cursor: 'pointer', fontWeight: '700', fontSize: '1.1rem', boxShadow: '0 4px 12px rgba(249, 115, 22, 0.2)' }}>
                                                        Enable Camera
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        {/* Right Icons */}
                                        <div style={{ display: 'flex', flexDirection: window.innerWidth > 768 ? 'column' : 'row', gap: '2.5rem', alignItems: 'center', justifyContent: 'center' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                                                <div style={{ width: '80px', height: '80px', borderRadius: '50%', border: '2px solid #F97316', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F97316', background: '#FFF7ED' }}>
                                                    <ShieldAlert size={36} strokeWidth={1.5} />
                                                </div>
                                                <span style={{ color: '#F97316', fontSize: '1rem', fontWeight: '700' }}>No Mask</span>
                                            </div>
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                                                <div style={{ width: '80px', height: '80px', borderRadius: '50%', border: '2px solid #F97316', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F97316', background: '#FFF7ED' }}>
                                                    <Glasses size={36} strokeWidth={1.5} />
                                                </div>
                                                <span style={{ color: '#F97316', fontSize: '1rem', fontWeight: '700' }}>No spectacles</span>
                                            </div>
                                        </div>

                                    </div>

                                    {/* Footer Button Section */}
                                    <div style={{ marginTop: '3.5rem', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
                                        {!selfie ? (
                                            <button
                                                type="button"
                                                onClick={captureSelfie}
                                                disabled={!videoReady}
                                                style={{
                                                    background: '#F97316', color: 'white', border: 'none',
                                                    padding: '1.1rem 5rem', borderRadius: '100px',
                                                    fontSize: '1.25rem', fontWeight: '700', cursor: videoReady ? 'pointer' : 'not-allowed',
                                                    boxShadow: '0 10px 15px -3px rgba(249, 115, 22, 0.3)',
                                                    opacity: videoReady ? 1 : 0.7,
                                                }}
                                            >
                                                Click
                                            </button>
                                        ) : (
                                            <div style={{ display: 'flex', gap: '1.5rem' }}>
                                                <button
                                                    onClick={retakeSelfie}
                                                    style={{
                                                        background: 'white', color: '#64748B', border: '2px solid #FED7AA',
                                                        padding: '1rem 3rem', borderRadius: '100px',
                                                        fontSize: '1.1rem', fontWeight: '700', cursor: 'pointer'
                                                    }}
                                                >
                                                    Retake
                                                </button>
                                                <button
                                                    onClick={handleSubmit}
                                                    disabled={isSubmitting}
                                                    style={{
                                                        background: '#F97316', color: 'white', border: 'none',
                                                        padding: '1rem 3rem', borderRadius: '100px',
                                                        fontSize: '1.1rem', fontWeight: '700', cursor: 'pointer',
                                                        display: 'flex', alignItems: 'center', gap: '0.75rem',
                                                        boxShadow: '0 10px 15px -3px rgba(249, 115, 22, 0.3)'
                                                    }}
                                                >
                                                    {isSubmitting ? <><Loader2 size={24} className="spin-slow" /> Processing...</> : 'Submit Photo'}
                                                </button>
                                            </div>
                                        )}
                                    </div>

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
            <canvas ref={canvasRef} style={{ display: 'none' }} />
        </div>
    );
}

export default AttendeeRegistration;
