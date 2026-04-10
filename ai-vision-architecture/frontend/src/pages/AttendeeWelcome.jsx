import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, Image as ImageIcon, Upload, PartyPopper, ArrowRight, Loader2, Shield, X, Play } from 'lucide-react';
import confetti from 'canvas-confetti';
import demoVideo from '../../../videos/EMC.mp4';
import { attendeeAPI } from '../services/api';
import { useToast } from '../context/ToastContext';

const AttendeeWelcome = () => {
    const { attendeeId } = useParams();
    const navigate = useNavigate();
    const { addToast } = useToast();
    const fileInputRef = useRef(null);
    const [isUploading, setIsUploading] = useState(false);
    const [eventStatus, setEventStatus] = useState('active');
    const [eventName, setEventName] = useState('Event');
    const [showVideo, setShowVideo] = useState(false);



    useEffect(() => {
        let isMounted = true;

        const fetchDetails = async () => {
            try {
                const data = await attendeeAPI.getDetails(attendeeId);
                if (isMounted && data.status === 'success' && data.attendee) {
                    console.log("Fetched attendee:", data.attendee);
                    console.log("Event Status:", data.attendee.event_status);
                    setEventStatus(data.attendee.event_status || 'active');
                    setEventName(data.attendee.event_name || 'Event');
                }
            } catch (err) {
                console.error("Failed to fetch attendee details:", err);
            }
        };

        if (attendeeId) {
            fetchDetails();

            // Poll for status updates every 5 seconds
            const pollInterval = setInterval(fetchDetails, 5000);
            return () => {
                isMounted = false;
                clearInterval(pollInterval);
            };
        }
    }, [attendeeId]);

    useEffect(() => {
        // Trigger confetti on mount
        const duration = 3000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

        const random = (min, max) => Math.random() * (max - min) + min;

        const interval = setInterval(function () {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
                return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);
            confetti(Object.assign({}, defaults, { particleCount, origin: { x: random(0.1, 0.3), y: Math.random() - 0.2 } }));
            confetti(Object.assign({}, defaults, { particleCount, origin: { x: random(0.7, 0.9), y: Math.random() - 0.2 } }));
        }, 250);

        return () => clearInterval(interval);
    }, []);

    const handleGoToGallery = () => {
        navigate(`/attendee/dashboard/attendee-${attendeeId}`);
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const [selectedFiles, setSelectedFiles] = useState([]);
    const [previewUrls, setPreviewUrls] = useState([]);

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        // Generate preview URLs
        const newPreviewUrls = files.map(file => URL.createObjectURL(file));
        setPreviewUrls(prev => [...prev, ...newPreviewUrls]);
        setSelectedFiles(prev => [...prev, ...files]);

        // Reset input so same files can be selected again if needed
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const clearSelection = () => {
        previewUrls.forEach(url => URL.revokeObjectURL(url));
        setPreviewUrls([]);
        setSelectedFiles([]);
    };

    const handleConfirmUpload = async () => {
        if (selectedFiles.length === 0) return;

        setIsUploading(true);
        addToast(`Uploading ${selectedFiles.length} photos...`, 'info');

        try {
            await attendeeAPI.uploadPhotos(attendeeId, null, selectedFiles, (percent) => {
                // Optional: Update progress logic
            });

            addToast('Photos uploaded successfully! You can upload more or go to your gallery.', 'success');

            // Clear previews to reset the view
            clearSelection();

            // Stay on the same page (removed navigation)

        } catch (err) {
            console.error(err);
            addToast('Upload failed', 'error');
        } finally {
            setIsUploading(false);
        }
    };

    // Cleanup URLs on unmount
    useEffect(() => {
        return () => {
            previewUrls.forEach(url => URL.revokeObjectURL(url));
        };
    }, [previewUrls]);

    if (selectedFiles.length > 0) {
        return (
            <div style={{
                minHeight: '100%',
                flex: 1,
                background: '#F8FAFC',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: '"Inter", sans-serif',
                position: 'relative',
                overflow: 'hidden',
                padding: '2rem'
            }}>
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    style={{
                        width: '90%',
                        maxWidth: '600px',
                        background: 'white',
                        borderRadius: '24px',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                        padding: '1.5rem',
                        position: 'relative',
                        zIndex: 10,
                        maxHeight: '85vh',
                        display: 'flex',
                        flexDirection: 'column'
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#1E293B', margin: 0, letterSpacing: '-0.02em' }}>
                            Review Upload ({selectedFiles.length})
                        </h2>
                        <button
                            onClick={clearSelection}
                            style={{ color: '#EF4444', background: 'rgba(239, 68, 68, 0.1)', padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: '600', transition: 'background 0.2s' }}
                        >
                            Cancel
                        </button>
                    </div>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                        gap: '1rem',
                        overflowY: 'auto',
                        padding: '0.5rem',
                        margin: '0 -0.5rem 1.5rem',
                        minHeight: 0,
                        flex: '1 1 auto'
                    }}>
                        {previewUrls.map((url, idx) => (
                            <div key={idx} style={{ aspectRatio: '1', borderRadius: '12px', overflow: 'hidden', border: '1px solid #E2E8F0' }}>
                                <img src={url} alt={`Preview ${idx}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </div>
                        ))}

                        <div
                            onClick={handleUploadClick}
                            style={{
                                aspectRatio: '1',
                                borderRadius: '12px',
                                border: '2px dashed #CBD5E1',
                                background: '#F8FAFC',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                color: '#64748B',
                                transition: 'border-color 0.2s'
                            }}
                            onMouseOver={(e) => e.currentTarget.style.borderColor = '#f97316'}
                            onMouseOut={(e) => e.currentTarget.style.borderColor = '#CBD5E1'}
                        >
                            <Upload size={24} />
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginTop: 'auto' }}>
                        <button
                            onClick={handleConfirmUpload}
                            disabled={isUploading}
                            style={{
                                width: '100%',
                                padding: '1.1rem',
                                borderRadius: '12px',
                                background: isUploading ? '#94A3B8' : 'linear-gradient(135deg, #ea580c 0%, #f97316 100%)',
                                color: 'white',
                                border: 'none',
                                fontWeight: '700',
                                fontSize: '1.05rem',
                                cursor: isUploading ? 'not-allowed' : 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
                                boxShadow: isUploading ? 'none' : '0 10px 15px -3px rgba(234, 88, 12, 0.3)',
                                transition: 'all 0.2s'
                            }}
                        >
                            {isUploading ? <Loader2 size={20} className="spin-slow" /> : <Upload size={20} />}
                            {isUploading ? 'Uploading...' : 'Confirm Upload'}
                        </button>
                    </div>
                    <input
                        type="file"
                        ref={fileInputRef}
                        style={{ display: 'none' }}
                        multiple
                        accept="image/*"
                        onChange={handleFileSelect}
                    />
                </motion.div>
            </div>
        );
    }

    // Status-based content
    const getStatusContent = () => {
        // Default values
        let buttonText = "Go to My Gallery";
        let buttonDisabled = true; // Disabled by default, only enabled when completed
        let buttonIcon = <ImageIcon size={24} />;
        let message = "You're all set. Welcome to the event experience.";

        if (eventStatus === 'pre-event') {
            buttonText = "Event Hasn't Started Yet";
            buttonDisabled = true;
            message = (
                <>
                    You have been successfully registered for {eventName}. We look forward to see you there!<br /><br />
                    You will get a successful email from where you can login and upload your photos.
                </>
            );
        } else if (eventStatus === 'active') {
            buttonText = "Gallery Not Ready";
            buttonDisabled = true;
            message = (
                <>
                    You have been successfully registered for {eventName}. We look forward to see you there!<br /><br />
                    You will get a successful email from where you can login and upload your photos.
                </>
            );
        } else if (eventStatus === 'processing') {
            buttonText = "Gallery Processing";
            buttonDisabled = true;
            buttonIcon = <Loader2 size={24} className="spin-slow" />;
            message = "Our AI is currently working its magic. Your photos will be ready soon.";
        } else if (eventStatus === 'completed') {
            buttonText = "Go to My Gallery";
            buttonDisabled = false;
            message = "Your photos are ready! Dive in and relive the moments.";
        }

        return { buttonText, buttonDisabled, buttonIcon, message };
    };

    const { buttonText, buttonDisabled, buttonIcon, message } = getStatusContent();
    const isUploadDisabled = isUploading || eventStatus === 'processing' || eventStatus === 'completed';

    return (
        <div style={{
            minHeight: '100%',
            flex: 1,
            background: '#F8FAFC',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: '"Inter", sans-serif',
            position: 'relative',
            overflow: 'hidden',
            padding: '2rem'
        }}>
            {/* Ambient Background */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div style={{
                    position: 'absolute', top: '-10%', left: '50%', transform: 'translateX(-50%)', width: '800px', height: '800px',
                    background: 'radial-gradient(circle, rgba(249, 115, 22, 0.1) 0%, transparent 70%)',
                    filter: 'blur(100px)', borderRadius: '50%'
                }} />
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                style={{
                    width: '100%',
                    maxWidth: '500px',
                    background: 'white',
                    borderRadius: '24px',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.1)',
                    padding: '3rem 2rem',
                    textAlign: 'center',
                    position: 'relative',
                    zIndex: 10
                }}
            >
                <div style={{
                    width: '80px', height: '80px',
                    background: '#fff7ed',
                    borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 1.5rem',
                    color: '#ea580c'
                }}>
                    <PartyPopper size={40} />
                </div>

                <h1 style={{ fontSize: '2rem', fontWeight: '800', color: '#1E293B', marginBottom: '0.5rem' }}>
                    Congratulations!
                </h1>
                <p style={{ color: '#64748B', fontSize: '1.1rem', marginBottom: '3rem' }}>
                    {message}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                    <div style={{
                        background: '#FEF9C3',
                        border: '1px solid #FEF08A',
                        borderRadius: '12px',
                        padding: '1rem',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.75rem',
                        textAlign: 'left'
                    }}>
                        <Shield style={{ color: '#EAB308', flexShrink: 0, marginTop: '2px' }} size={20} />
                        <p style={{ margin: 0, color: '#854D0E', fontSize: '0.9rem', lineHeight: 1.5 }}>
                            <strong>Privacy Assured:</strong> Your data is safe. We only store the numerical embeddings of your face for matching purposes, not the actual photo.
                        </p>
                    </div>

                    {/* <motion.button
                        whileHover={{ scale: 1.02, translateY: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowVideo(true)}
                        style={{
                            width: '100%',
                            padding: '1.25rem',
                            borderRadius: '16px',
                            background: 'white',
                            color: '#ea580c',
                            border: '2px solid #ea580c',
                            fontSize: '1.1rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
                            boxShadow: '0 4px 6px -1px rgba(234, 88, 12, 0.1)',
                            transition: 'all 0.2s'
                        }}
                    >
                        <Play size={20} fill="currentColor" />
                        Attend Event
                    </motion.button> */}

                    {!buttonDisabled && (
                        <motion.button
                            whileHover={{ scale: 1.02, translateY: -2 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleGoToGallery}
                            style={{
                                width: '100%',
                                padding: '1.25rem',
                                borderRadius: '16px',
                                background: 'linear-gradient(135deg, #ea580c 0%, #f97316 100%)',
                                color: 'white',
                                border: 'none',
                                fontSize: '1.1rem',
                                fontWeight: '600',
                                cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
                                boxShadow: '0 10px 25px -5px rgba(234, 88, 12, 0.3)',
                                opacity: 1
                            }}
                        >
                            {buttonIcon}
                            {buttonText}
                            <ArrowRight size={20} style={{ opacity: 0.8 }} />
                        </motion.button>
                    )}

                    {/* <motion.button
                        whileHover={{ scale: 1.02, translateY: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => navigate('/attendee/login')}
                        style={{
                            width: '100%',
                            padding: '1.25rem',
                            borderRadius: '16px',
                            background: 'white',
                            color: '#ea580c',
                            border: '2px solid #ea580c',
                            fontSize: '1.1rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
                            boxShadow: '0 4px 6px -1px rgba(234, 88, 12, 0.1)',
                            transition: 'all 0.2s',
                        }}
                    >
                        Go to login
                    </motion.button> */}
                </div>

                {/* Video Modal */}
                <AnimatePresence>
                    {showVideo && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            style={{
                                position: 'fixed',
                                inset: 0,
                                zIndex: 9999,
                                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                                backdropFilter: 'blur(8px)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '2rem'
                            }}
                            onClick={() => setShowVideo(false)}
                        >
                            <motion.div
                                initial={{ scale: 0.95, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.95, opacity: 0 }}
                                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                                style={{
                                    position: 'relative',
                                    width: '100%',
                                    maxWidth: '1200px',
                                    aspectRatio: '16/9',
                                    backgroundColor: 'black',
                                    borderRadius: '1rem',
                                    overflow: 'hidden',
                                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                                }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button
                                    onClick={() => setShowVideo(false)}
                                    style={{
                                        position: 'absolute',
                                        top: '1rem',
                                        right: '1rem',
                                        zIndex: 10,
                                        background: 'rgba(0,0,0,0.5)',
                                        border: 'none',
                                        color: 'white',
                                        padding: '0.5rem',
                                        borderRadius: '50%',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                    }}
                                >
                                    <X size={24} />
                                </button>
                                <video
                                    src={demoVideo}
                                    controls
                                    autoPlay
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>

            <style>{`
                @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                .spin-slow { animation: spin-slow 2s linear infinite; }
            `}</style>
        </div>
    );
};

export default AttendeeWelcome;
