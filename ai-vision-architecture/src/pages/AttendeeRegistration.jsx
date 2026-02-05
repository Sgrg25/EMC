import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Camera, User, Mail, Phone, Shield, CheckCircle, ArrowRight, Aperture, ArrowLeft } from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import TypingText from '../components/TypingText';
import { useToast } from '../context/ToastContext';

function AttendeeRegistration() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [formData, setFormData] = useState({
        eventId: searchParams.get('eventId') || '',
        fullName: '',
        email: searchParams.get('email') || '',
        phone: '',
        consent: false
    });

    const [step, setStep] = useState(1); // 1: Details, 2: Camera
    const [selfie, setSelfie] = useState(null);
    const [submitted, setSubmitted] = useState(false);
    const [cameraActive, setCameraActive] = useState(false);
    const [videoReady, setVideoReady] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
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
            // Set camera active first so the video element renders
            setCameraActive(true);
            setVideoReady(false);

            // Use setTimeout to ensure video element is in DOM before assigning stream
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

            // Note: We don't stop the camera immediately so users can "Recalibrate" instantly without re-requesting permission delay
            // But we can pause it or just leave it running in background until submit/unmount. 
            // For performance, let's stop it properly if they are happy, but here we just keep the frame visible.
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
        if (!formData.eventId || !formData.fullName || !formData.email || !formData.consent) {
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
        addToast("Registering biometric identity...", "processing");

        try {
            const response = await fetch(selfie);
            const blob = await response.blob();
            const { attendeeAPI } = await import('../services/api.js');
            const result = await attendeeAPI.register(formData, blob);
            console.log('Registration successful:', result);
            setSubmitted(true);
            addToast("Registration complete. Welcome.", "success");

            // Redirect to their personal dashboard
            // Pass eventId in query params so dashboard can fetch specific event photos
            setTimeout(() => {
                navigate(`/attendee/dashboard/attendee-${result.attendee_id}?eventId=${formData.eventId}`);
            }, 1000);

        } catch (err) {
            console.error('Registration error:', err);
            setError('Registration failed. Please try again.');
            addToast("Registration failed. Please try again.", "error");
            // setSubmitted(true); // removed fallback for now
        } finally {
            setIsSubmitting(false);
        }
    };

    // Manage camera lifecycle and direct scan mode
    useEffect(() => {
        // Skip Step 1 if directScan is provided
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
    }, [step, searchParams]); // Re-run when step or params change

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
                            style={{ display: 'inline-flex', padding: '1.5rem', borderRadius: '50%', background: 'hsl(var(--secondary))', marginBottom: '2rem' }}
                        >
                            <CheckCircle size={48} />
                        </motion.div>

                        <h2 className="section-title" style={{ fontSize: '2rem', marginBottom: '1rem' }}>
                            <TypingText text="Registration Complete" speed={50} />
                        </h2>

                        <p className="hero-description" style={{ margin: '0 auto 2rem' }}>
                            You're all set! Our AI system is now calibrating to identifying you in the event stream.
                        </p>

                        <div style={{ background: 'hsl(var(--secondary))', padding: '1.5rem', border: '1px solid hsl(var(--border))', marginBottom: '2rem', textAlign: 'left' }}>
                            <h3 style={{ fontFamily: 'Space Mono, monospace', fontWeight: 'bold', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Shield size={16} /> Privacy Secured
                            </h3>
                            <p style={{ fontSize: '0.875rem', color: 'hsl(var(--muted-foreground))' }}>
                                Your biometric data is encrypted and will be automatically purged after the 72-hour event retention window.
                            </p>
                        </div>

                        <button
                            className="btn-primary"
                            onClick={() => {
                                setSubmitted(false);
                                setSelfie(null);
                                setStep(1);
                                setFormData({ eventId: '', fullName: '', email: '', phone: '', consent: false });
                            }}
                        >
                            Register Another Guest
                        </button>
                    </motion.div>
                </div>
            </div>
        );
    }

    return (
        <div className="landing-page">
            <HeroBackground />

            <div className="container" style={{ padding: '4rem 2rem', position: 'relative', zIndex: 10, minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                {/* Header */}
                <header className="section-header" style={{ marginBottom: '2rem', textAlign: 'center' }}>

                    <h1 className="hero-title" style={{ fontSize: 'clamp(2rem, 4vw, 3rem)' }}>
                        Attendee <span className="hero-title-italic">Access</span>
                    </h1>

                    {/* Step Indicator */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginTop: '1.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{
                                width: '24px', height: '24px', borderRadius: '50%',
                                background: step >= 1 ? 'hsl(var(--primary))' : 'hsl(var(--muted))',
                                color: 'black', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '0.75rem', fontWeight: 'bold'
                            }}>1</div>
                            <span style={{ fontSize: '0.875rem', color: step >= 1 ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))' }}>Details</span>
                        </div>
                        <div style={{ width: '40px', height: '1px', background: 'hsl(var(--border))' }} />
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{
                                width: '24px', height: '24px', borderRadius: '50%',
                                background: step >= 2 ? 'hsl(var(--primary))' : 'hsl(var(--muted))',
                                color: step >= 2 ? 'black' : 'hsl(var(--muted-foreground))', // Fixed text color logic
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '0.75rem', fontWeight: 'bold'
                            }}>2</div>
                            <span style={{ fontSize: '0.875rem', color: step >= 2 ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))' }}>Biometrics</span>
                        </div>
                    </div>
                </header>

                <div style={{ width: '100%', maxWidth: '500px' }}>
                    <AnimatePresence mode="wait">
                        {step === 1 ? (
                            <motion.div
                                key="step1"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.3 }}
                                className="registration-card"
                            >
                                <form className="form" onSubmit={handleNextStep}>
                                    <h2 className="section-title" style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Register Information</h2>

                                    <div className="form-group">
                                        <label className="form-label">Event ID</label>
                                        <input
                                            type="text"
                                            name="eventId"
                                            className="form-input"
                                            placeholder="EVT-XXXXXX"
                                            value={formData.eventId}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">Full Name</label>
                                        <div style={{ position: 'relative' }}>
                                            <input
                                                type="text"
                                                name="fullName"
                                                className="form-input"
                                                placeholder="Jane Doe"
                                                value={formData.fullName}
                                                onChange={handleChange}
                                                required
                                                style={{ paddingLeft: '2.5rem' }}
                                            />
                                            <User size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">Email</label>
                                        <div style={{ position: 'relative' }}>
                                            <input
                                                type="email"
                                                name="email"
                                                className="form-input"
                                                placeholder="jane@example.com"
                                                value={formData.email}
                                                onChange={handleChange}
                                                required
                                                style={{ paddingLeft: '2.5rem' }}
                                            />
                                            <Mail size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">Phone</label>
                                        <div style={{ position: 'relative' }}>
                                            <input
                                                type="tel"
                                                name="phone"
                                                className="form-input"
                                                placeholder="+1 (555) 000-0000"
                                                value={formData.phone}
                                                onChange={handleChange}
                                                required
                                                style={{ paddingLeft: '2.5rem' }}
                                            />
                                            <Phone size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                        </div>
                                    </div>

                                    <div className="form-checkbox-group" style={{ marginTop: '1.5rem', background: 'hsla(var(--primary) / 0.05)', padding: '1rem', borderRadius: '8px', border: '1px solid hsla(var(--primary) / 0.2)' }}>
                                        <input
                                            type="checkbox"
                                            id="consent"
                                            name="consent"
                                            className="form-checkbox"
                                            checked={formData.consent}
                                            onChange={handleChange}
                                            required
                                        />
                                        <label htmlFor="consent" style={{ fontSize: '0.875rem', lineHeight: '1.4' }}>
                                            <strong>I consent to AI biometric processing.</strong>
                                            <div style={{ color: 'hsl(var(--muted-foreground))', marginTop: '0.25rem' }}>
                                                My facial data will be used solely for photo distribution and deleted post-event.
                                            </div>
                                        </label>
                                    </div>

                                    <button
                                        type="submit"
                                        className="btn-primary"
                                        style={{ width: '100%', marginTop: '2rem', justifyContent: 'center' }}
                                    >
                                        Continue to Biometrics <ArrowRight size={18} style={{ marginLeft: '0.5rem' }} />
                                    </button>

                                    <div style={{ textAlign: 'center', marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid hsl(var(--border))' }}>
                                        <span style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.875rem' }}>
                                            Already registered?{' '}
                                            <a
                                                href="/attendee/login"
                                                onClick={(e) => { e.preventDefault(); navigate('/attendee/login'); }}
                                                style={{
                                                    color: 'hsl(var(--primary))',
                                                    textDecoration: 'underline',
                                                    textUnderlineOffset: '4px',
                                                    fontWeight: '600',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                Login here
                                            </a>
                                        </span>
                                    </div>
                                </form>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="step2"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={{ duration: 0.3 }}
                                className="registration-card"
                                style={{ padding: '0', overflow: 'hidden' }}
                            >
                                <div style={{ padding: '1.5rem', borderBottom: '1px solid hsl(var(--border))', display: 'flex', alignItems: 'center' }}>
                                    <button
                                        onClick={handleBackStep}
                                        className="btn-icon"
                                        style={{ marginRight: '1rem', width: '32px', height: '32px' }}
                                    >
                                        <ArrowLeft size={16} />
                                    </button>
                                    <h2 className="section-title" style={{ fontSize: '1.25rem', margin: 0 }}>Biometric Scan</h2>
                                </div>
                                <div style={{ padding: '1rem 1.5rem', background: 'hsla(var(--primary) / 0.05)', borderBottom: '1px solid hsl(var(--border))' }}>
                                    <div style={{ position: 'relative' }}>
                                        <input
                                            type="text"
                                            name="eventId"
                                            className="form-input"
                                            placeholder="Event ID (e.g. EVT-XXXXXX)"
                                            value={formData.eventId}
                                            onChange={handleChange}
                                            required
                                            style={{ paddingLeft: '2.5rem', fontSize: '0.9rem' }}
                                        />
                                        <Aperture size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                    </div>
                                    <p style={{ fontSize: '0.7rem', color: 'hsl(var(--muted-foreground))', marginTop: '0.4rem' }}>
                                        Registering for this specific event
                                    </p>
                                </div>
                                <div className="camera-container hero-image-box dark-mode" style={{ minHeight: '400px', display: 'flex', flexDirection: 'column', justifyContent: 'center', border: 'none', borderRadius: '0' }}>

                                    <div className="camera-overlay" />

                                    {cameraActive && (
                                        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000', zIndex: 10 }}>
                                            <video
                                                ref={videoRef}
                                                autoPlay
                                                playsInline
                                                muted
                                                onLoadedMetadata={handleVideoLoaded}
                                                style={{
                                                    width: '100%',
                                                    height: '100%',
                                                    objectFit: 'cover',
                                                    transform: 'scaleX(-1)',
                                                }}
                                            />
                                            <div style={{ position: 'absolute', bottom: '2rem', left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: '1rem', zIndex: 20 }}>
                                                <button type="button" className="btn-primary" onClick={captureSelfie} disabled={!videoReady}>
                                                    <Aperture size={20} style={{ marginRight: '0.5rem' }} /> Capture Face
                                                </button>
                                            </div>

                                            {/* Face Guide Overlay */}
                                            <div style={{
                                                position: 'absolute',
                                                inset: 0,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                pointerEvents: 'none',
                                                zIndex: 15
                                            }}>
                                                {/* Animated Face Oval */}
                                                <div style={{
                                                    width: '200px',
                                                    height: '260px',
                                                    border: '3px solid rgba(0, 255, 136, 0.8)',
                                                    borderRadius: '50%',
                                                    boxShadow: '0 0 30px rgba(0, 255, 136, 0.4), inset 0 0 30px rgba(0, 255, 136, 0.1)',
                                                    animation: 'facePulse 2s ease-in-out infinite',
                                                    position: 'relative'
                                                }}>
                                                    {/* Corner Brackets */}
                                                    <div style={{ position: 'absolute', top: '-10px', left: '-10px', width: '30px', height: '30px', borderTop: '3px solid #00ff88', borderLeft: '3px solid #00ff88' }} />
                                                    <div style={{ position: 'absolute', top: '-10px', right: '-10px', width: '30px', height: '30px', borderTop: '3px solid #00ff88', borderRight: '3px solid #00ff88' }} />
                                                    <div style={{ position: 'absolute', bottom: '-10px', left: '-10px', width: '30px', height: '30px', borderBottom: '3px solid #00ff88', borderLeft: '3px solid #00ff88' }} />
                                                    <div style={{ position: 'absolute', bottom: '-10px', right: '-10px', width: '30px', height: '30px', borderBottom: '3px solid #00ff88', borderRight: '3px solid #00ff88' }} />
                                                </div>

                                                {/* Scanning Line */}
                                                <div style={{
                                                    position: 'absolute',
                                                    left: '50%',
                                                    transform: 'translateX(-50%)',
                                                    width: '220px',
                                                    height: '2px',
                                                    background: 'linear-gradient(90deg, transparent, rgba(0, 255, 136, 0.8), transparent)',
                                                    boxShadow: '0 0 10px rgba(0, 255, 136, 0.8)',
                                                    animation: 'scanMove 2s ease-in-out infinite'
                                                }} />
                                            </div>

                                            {/* Instruction Text */}
                                            <div style={{
                                                position: 'absolute',
                                                top: '1rem',
                                                left: 0,
                                                right: 0,
                                                textAlign: 'center',
                                                color: 'rgba(0, 255, 136, 0.9)',
                                                fontFamily: 'Space Mono, monospace',
                                                fontSize: '0.75rem',
                                                textShadow: '0 0 10px rgba(0, 255, 136, 0.5)',
                                                zIndex: 15
                                            }}>
                                                POSITION FACE WITHIN FRAME
                                            </div>

                                            <style>{`
                                                @keyframes facePulse {
                                                    0%, 100% { 
                                                        box-shadow: 0 0 30px rgba(0, 255, 136, 0.4), inset 0 0 30px rgba(0, 255, 136, 0.1);
                                                        transform: scale(1);
                                                    }
                                                    50% { 
                                                        box-shadow: 0 0 50px rgba(0, 255, 136, 0.6), inset 0 0 40px rgba(0, 255, 136, 0.2);
                                                        transform: scale(1.02);
                                                    }
                                                }
                                                @keyframes scanMove {
                                                    0%, 100% { top: 30%; }
                                                    50% { top: 70%; }
                                                }
                                            `}</style>
                                        </div>
                                    )}

                                    {selfie && (
                                        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                                            <img
                                                src={selfie}
                                                alt="Biometric Scan"
                                                style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
                                            />
                                            <div style={{ position: 'absolute', bottom: '2rem', left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 20 }}>
                                                <button type="button" className="btn-secondary" onClick={retakeSelfie}>
                                                    <Camera size={18} style={{ marginRight: '0.5rem' }} /> Recalibrate
                                                </button>
                                            </div>
                                            <div style={{ position: 'absolute', top: '1rem', right: '1rem', background: '#00ff88', color: 'black', padding: '0.25rem 0.75rem', fontFamily: 'Space Mono, monospace', fontSize: '0.75rem', fontWeight: 'bold' }}>
                                                SCAN COMPLETE
                                            </div>
                                        </div>
                                    )}
                                    <canvas ref={canvasRef} style={{ display: 'none' }} />
                                </div>

                                {selfie && (
                                    <div style={{ padding: '1.5rem', borderTop: '1px solid hsl(var(--border))' }}>
                                        <button
                                            onClick={handleSubmit}
                                            className="btn-primary"
                                            style={{ width: '100%', justifyContent: 'center' }}
                                            disabled={isSubmitting}
                                        >
                                            {isSubmitting ? 'Processing...' : (
                                                <>Complete Registration <CheckCircle size={18} style={{ marginLeft: '0.5rem' }} /></>
                                            )}
                                        </button>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}

export default AttendeeRegistration;
