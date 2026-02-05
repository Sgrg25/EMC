import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { User, Key, ArrowRight, ScanFace, X, Camera, Mail, Lock, CheckCircle } from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import { getClusterList, searchFace } from '../utils/photoClusteringApi';
import { authAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import AILoader from '../components/ui/AILoader';

const AttendeeLogin = () => {
    const navigate = useNavigate();
    const { addToast } = useToast();
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [isScanning, setIsScanning] = useState(false);
    const [scanStatus, setScanStatus] = useState('idle');
    const [loading, setLoading] = useState(false);

    const [activeClusters, setActiveClusters] = useState([]);
    const [bestClusterId, setBestClusterId] = useState('');

    // Email Auth State
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [authStep, setAuthStep] = useState('email'); // 'email' | 'otp'
    const [faceScanEventId, setFaceScanEventId] = useState('1');

    const handleSendOtp = async (e) => {
        e.preventDefault();
        if (!email) return;
        setLoading(true);
        try {
            const result = await authAPI.sendOtp(email, 'LOGIN');
            if (result.status === 'success') {
                // Check if email was actually sent or just generated
                if (result.email_sent) {
                    addToast(`OTP Code sent to ${email}`, 'success');
                } else {
                    // Email failed but OTP was generated - show in console
                    addToast(`OTP generated. Check console for code.`, 'warning');
                    if (result.email_error) {
                        console.warn('Email error:', result.email_error);
                    }
                }
                if (result.debug_otp) {
                    console.log('============================================');
                    console.log(`OTP for ${email}: ${result.debug_otp}`);
                    console.log('============================================');
                }
                setAuthStep('otp');
            } else {
                addToast(result.message || 'Failed to send OTP.', 'error');
            }
        } catch (err) {
            console.error('OTP send error:', err);
            addToast(`Error: ${err.message || 'Failed to send OTP'}`, 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const result = await authAPI.verifyOtp(email, otp);
            if (result.status === 'success' && result.verified) {
                if (result.attendee_id) {
                    addToast("Login Successful.", "success");
                    navigate(`/attendee/dashboard/attendee-${result.attendee_id}`);
                } else {
                    addToast("Email verified, but not registered.", "warning");
                }
            } else {
                addToast("Invalid access code.", "error");
            }
        } catch (err) {
            addToast('Verification failed.', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Fetch active clusters for the demo hint
        getClusterList('1').then(data => {
            if (data.clusters) {
                setActiveClusters(data.clusters.slice(0, 5));
                if (data.clusters.length > 0) {
                    setBestClusterId(data.clusters[0].id);
                }
            }
        }).catch(err => console.error("Failed to fetch clusters hint", err));
    }, []);

    // Camera Logic
    const startCamera = async () => {
        setIsScanning(true);
        setScanStatus('scanning');
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } catch (err) {
            console.error("Camera error:", err);
            addToast("Camera access denied. Please check permissions.", "error");
            setIsScanning(false);
        }
    };

    const stopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            videoRef.current.srcObject.getTracks().forEach(track => track.stop());
        }
        setIsScanning(false);
        setScanStatus('idle');
    };

    const handleCapture = async () => {
        if (!videoRef.current) return;

        setScanStatus('processing');
        // Toast handled by AILoader visual now, but can keep for logs
        // addToast("Analysing biometric data...", "processing");

        // Create a canvas to capture the frame
        const canvas = document.createElement('canvas');
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(videoRef.current, 0, 0);

        // Convert to blob
        canvas.toBlob(async (blob) => {
            try {
                const result = await searchFace(blob, faceScanEventId);
                console.log("Search result:", result);

                if (result.cluster_id) {
                    setScanStatus('success');
                    addToast("Identity Verified. Access Granted.", "success");
                    setTimeout(() => {
                        stopCamera();
                        navigate(`/attendee/dashboard/${result.cluster_id}`);
                    }, 1000);
                } else if (result.attendee_id) {
                    // Handle registered user with no photos yet
                    setScanStatus('success');
                    addToast("Registered Member Identified. Welcome.", "success");
                    setTimeout(() => {
                        stopCamera();
                        navigate(`/attendee/dashboard/attendee-${result.attendee_id}`);
                    }, 1000);
                } else {
                    throw new Error("No match found");
                }
            } catch (err) {
                console.error(err);
                setScanStatus('error');
                addToast("No matching identity found in database.", "error");
                // Auto-retry after 2s? Or let user click retry.
                setTimeout(() => setScanStatus('scanning'), 2000);
            }
        }, 'image/jpeg', 0.8);
    };

    // handleSubmit removed (Access Code login deprecated)

    return (
        <div className="landing-page">
            <HeroBackground />

            <AILoader
                active={scanStatus === 'processing'}
                text="ANALYZING BIOMETRICS"
                subtext="Matching facial vectors against secured database..."
            />
            <AILoader
                active={loading}
                text="AUTHENTICATING"
                subtext="Verifying access credentials..."
            />
            <div className="container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 10 }}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="registration-card"
                    style={{ maxWidth: '450px', width: '100%' }}
                >
                    <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 200, damping: 15 }}
                            style={{
                                display: 'inline-flex',
                                padding: '1rem',
                                borderRadius: '50%',
                                background: 'hsl(var(--secondary))',
                                marginBottom: '1rem',
                                border: '1px solid hsl(var(--border))'
                            }}
                        >
                            <Mail size={28} className="text-primary" />
                        </motion.div>
                        <h2 className="section-title" style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Attendee Portal</h2>
                        <p className="hero-description" style={{ fontSize: '0.9rem' }}>Enter email to access your photos</p>
                    </div>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key="email-container"
                            initial={{ opacity: 0, x: 0 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 0 }}
                            className="form"
                        >
                            {authStep === 'email' ? (
                                <form onSubmit={handleSendOtp}>
                                    <div className="form-group">
                                        <label className="form-label">Registered Email</label>
                                        <div style={{ position: 'relative' }}>
                                            <input
                                                type="email"
                                                className="form-input"
                                                style={{ paddingLeft: '3rem' }}
                                                placeholder="you@example.com"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                required
                                                autoFocus
                                            />
                                            <Mail size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                        </div>
                                    </div>
                                    <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }} disabled={loading || !email}>
                                        {loading ? 'Sending...' : <>Send Secure Code <ArrowRight size={18} style={{ marginLeft: '0.5rem' }} /></>}
                                    </button>
                                </form>
                            ) : (
                                <form onSubmit={handleVerifyOtp}>
                                    <div className="form-group">
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                            <label className="form-label">Enter OTP Code</label>
                                            <span className="text-muted" style={{ fontSize: '0.8rem' }}>Sent to {email}</span>
                                        </div>
                                        <div style={{ position: 'relative' }}>
                                            <input
                                                type="text"
                                                className="form-input"
                                                style={{ paddingLeft: '3rem', letterSpacing: '0.5em', fontFamily: 'monospace' }}
                                                placeholder="000000"
                                                value={otp}
                                                onChange={(e) => setOtp(e.target.value)}
                                                required
                                                autoFocus
                                                maxLength={6}
                                            />
                                            <Lock size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                        </div>
                                    </div>
                                    <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }} disabled={loading || otp.length < 6}>
                                        {loading ? 'Verifying...' : <>Confirm & Login <CheckCircle size={18} style={{ marginLeft: '0.5rem' }} /></>}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAuthStep('email')}
                                        style={{ width: '100%', marginTop: '1rem', background: 'none', border: 'none', color: 'hsl(var(--muted-foreground))', cursor: 'pointer', fontSize: '0.85rem' }}
                                    >
                                        Change Email
                                    </button>
                                </form>
                            )}
                        </motion.div>
                    </AnimatePresence>

                    <div className="text-center" style={{ margin: '2rem 0', position: 'relative' }}>
                        <hr style={{ borderColor: 'hsl(var(--border))' }} />
                        <span style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'hsl(var(--background))', padding: '0 1rem', color: 'hsl(var(--muted-foreground))', fontSize: '0.8rem' }}>OR</span>
                    </div>

                    <button className="btn-secondary" style={{ width: '100%', justifyContent: 'center' }} onClick={startCamera}>
                        <ScanFace size={18} style={{ marginRight: '0.5rem' }} /> Find Me (Face Scan)
                    </button>
                </motion.div>

                {/* Face Scan Modal */}
                <AnimatePresence>
                    {isScanning && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            style={{
                                position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                                background: 'rgba(0,0,0,0.9)', zIndex: 100,
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}
                        >
                            <div style={{ width: '100%', maxWidth: '500px', background: '#000', borderRadius: '16px', overflow: 'hidden', position: 'relative', border: '1px solid #333' }}>
                                <video ref={videoRef} autoPlay playsInline style={{ width: '100%', height: '400px', objectFit: 'cover', transform: 'scaleX(-1)' }} />

                                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '2rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                        <button onClick={stopCamera} style={{ background: 'rgba(0,0,0,0.5)', border: 'none', color: 'white', padding: '0.5rem', borderRadius: '50%', cursor: 'pointer' }}>
                                            <X size={24} />
                                        </button>
                                    </div>

                                    {/* Scanner Overlay */}
                                    <div style={{
                                        flex: 1, border: '2px solid rgba(0,255,136,0.3)', borderRadius: '12px', margin: '1rem',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative'
                                    }}>
                                        {scanStatus === 'processing' && <div className="status-indicator status-pulse" style={{ background: '#00ff88', width: '2rem', height: '2rem' }}></div>}
                                        {scanStatus === 'error' && <div style={{ color: '#ff4444', background: 'rgba(0,0,0,0.8)', padding: '0.5rem 1rem', borderRadius: '4px' }}>No Match Found</div>}
                                        {scanStatus === 'success' && <div style={{ color: '#00ff88', background: 'rgba(0,0,0,0.8)', padding: '0.5rem 1rem', borderRadius: '4px' }}>Match Found! Redirecting...</div>}
                                    </div>

                                    <div style={{ textAlign: 'center' }}>
                                        <button
                                            onClick={handleCapture}
                                            disabled={scanStatus === 'processing'}
                                            className="btn-primary"
                                            style={{ width: 'auto', padding: '1rem 3rem', borderRadius: '50px', marginBottom: '1.5rem' }}
                                        >
                                            <Camera size={24} />
                                        </button>

                                        <div style={{ maxWidth: '300px', margin: '0 auto' }}>
                                            <div style={{ position: 'relative' }}>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    style={{
                                                        paddingLeft: '3rem',
                                                        fontSize: '0.9rem',
                                                        background: 'rgba(255,255,255,0.05)',
                                                        borderColor: 'rgba(255,255,255,0.1)',
                                                        color: '#fff'
                                                    }}
                                                    placeholder="Event ID (e.g. 1)"
                                                    value={faceScanEventId}
                                                    onChange={(e) => setFaceScanEventId(e.target.value)}
                                                />
                                                <ScanFace size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
                                            </div>
                                            <p style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', marginTop: '0.5rem' }}>
                                                Search this specific event
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {activeClusters.length > 0 && (
                    <div style={{ position: 'absolute', bottom: '1rem', left: '50%', transform: 'translateX(-50%)', color: 'rgba(255,255,255,0.3)', fontSize: '0.7rem', fontFamily: 'monospace' }}>
                        Available Clusters: {activeClusters.map(c => c.id).join(', ')}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AttendeeLogin;
