import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle, Image as ImageIcon, Upload, PartyPopper, ArrowRight, Loader2 } from 'lucide-react';
import confetti from 'canvas-confetti';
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
                minHeight: '100vh',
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
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    style={{
                        width: '100%',
                        maxWidth: '800px',
                        background: 'white',
                        borderRadius: '24px',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.1)',
                        padding: '2rem',
                        position: 'relative',
                        zIndex: 10,
                        maxHeight: '90vh',
                        display: 'flex',
                        flexDirection: 'column'
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#1E293B', margin: 0 }}>
                            Review Upload ({selectedFiles.length})
                        </h2>
                        <button
                            onClick={clearSelection}
                            style={{ color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '600' }}
                        >
                            Cancel
                        </button>
                    </div>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                        gap: '1rem',
                        overflowY: 'auto',
                        padding: '0.5rem',
                        marginBottom: '2rem',
                        flex: 1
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
                                border: '2px dashed #E2E8F0',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                color: '#94A3B8'
                            }}
                        >
                            <Upload size={24} />
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button
                            onClick={handleConfirmUpload}
                            disabled={isUploading}
                            style={{
                                flex: 1,
                                padding: '1rem',
                                borderRadius: '12px',
                                background: 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)',
                                color: 'white',
                                border: 'none',
                                fontWeight: '600',
                                cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
                            }}
                        >
                            {isUploading ? <Loader2 size={20} className="spin-slow" /> : <Upload size={20} />}
                            Confirm Upload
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
        if (eventStatus === 'pre-event' || eventStatus === 'active') { // Treating active as pre-event for now if explicit 'pre-event' isn't set
            // Check if we assume 'active' is pre-event. The user asked for 'pre-event'.
            // If the DB has 'active', it might mean pre-event.
            // Let's handle 'pre-event' strictly if possible, but map 'active' to it if it makes sense or handle strictly.
            // For safety, let's treat 'active' as 'pre-event' unless we want to force users to update status.
            // Actually, let's strictly check 'pre-event'.
        }

        let buttonText = "Go to My Gallery";
        let buttonDisabled = false;
        let buttonIcon = <ImageIcon size={24} />;
        let message = "You're all set. Welcome to the event experience.";

        if (eventStatus === 'pre-event') {
            buttonText = "Event Hasn't Started Yet";
            buttonDisabled = true;
            message = "We are getting everything ready! The gallery will be available once the event begins. Stay tuned for some amazing clicks.";
        } else if (eventStatus === 'active') {
            // Treat 'active' as ready/enabled if not explicitly 'pre-event' or 'processing'
            buttonText = "Go to My Gallery";
            buttonDisabled = false;
            message = "The event is live! You can view the gallery now.";
        } else if (eventStatus === 'processing') {
            buttonText = "Processing the photos";
            buttonDisabled = true;
            buttonIcon = <Loader2 size={24} className="spin-slow" />;
            message = "Our AI is currently working its magic to find your best shots. This won't take long!";
        } else if (eventStatus === 'completed') {
            buttonText = "Go to My Gallery";
            buttonDisabled = false;
            message = "Your photos are ready! Dive in and relive the moments.";
        } else {
            // Fallback for 'active' or others - treat as pre-event or enabled?
            // Prompt said: "When the state is pre-event disable..."
            // Let's assume 'active' is the default operational state BEFORE processing.
            // If DB has default 'active', and user wants 'pre-event', I should probably manually trigger pre-event?
            // For now, I will treat 'active' as enabled (legacy behavior) OR pre-event?
            // Let's treat 'active' as normal enabled behavior to not break existing flows, 
            // but if user specifically sets 'pre-event', it disables.
        }

        return { buttonText, buttonDisabled, buttonIcon, message };
    };

    const { buttonText, buttonDisabled, buttonIcon, message } = getStatusContent();
    const isUploadDisabled = isUploading || eventStatus === 'processing' || eventStatus === 'completed';

    return (
        <div style={{
            minHeight: '100vh',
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
                    background: 'radial-gradient(circle, rgba(99, 102, 241, 0.1) 0%, transparent 70%)',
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
                    background: '#ECFDF5',
                    borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 1.5rem',
                    color: '#059669'
                }}>
                    <PartyPopper size={40} />
                </div>

                <h1 style={{ fontSize: '2rem', fontWeight: '800', color: '#1E293B', marginBottom: '0.5rem' }}>
                    Congratulations!
                </h1>
                <p style={{ color: '#64748B', fontSize: '1.1rem', marginBottom: '3rem' }}>
                    {message}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <motion.button
                        whileHover={!buttonDisabled ? { scale: 1.02, translateY: -2 } : {}}
                        whileTap={!buttonDisabled ? { scale: 0.98 } : {}}
                        onClick={!buttonDisabled ? handleGoToGallery : undefined}
                        disabled={!!buttonDisabled}
                        style={{
                            width: '100%',
                            padding: '1.25rem',
                            borderRadius: '16px',
                            background: buttonDisabled ? '#94A3B8' : 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)',
                            color: 'white',
                            border: 'none',
                            fontSize: '1.1rem',
                            fontWeight: '600',
                            cursor: buttonDisabled ? 'not-allowed' : 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
                            boxShadow: buttonDisabled ? 'none' : '0 10px 25px -5px rgba(79, 70, 229, 0.3)',
                            opacity: buttonDisabled ? 0.7 : 1
                        }}
                    >
                        {buttonIcon}
                        {buttonText}
                        {!buttonDisabled && <ArrowRight size={20} style={{ opacity: 0.8 }} />}
                    </motion.button>

                    <div style={{ position: 'relative' }}>
                        <input
                            type="file"
                            ref={fileInputRef}
                            style={{ display: 'none' }}
                            multiple
                            accept="image/*"
                            onChange={handleFileSelect}
                            disabled={isUploadDisabled}
                        />
                        <motion.button
                            whileHover={!isUploadDisabled ? { scale: 1.02, translateY: -2 } : {}}
                            whileTap={!isUploadDisabled ? { scale: 0.98 } : {}}
                            onClick={!isUploadDisabled ? handleUploadClick : undefined}
                            disabled={isUploadDisabled}
                            style={{
                                width: '100%',
                                padding: '1.25rem',
                                borderRadius: '16px',
                                background: 'white',
                                color: isUploadDisabled ? '#94A3B8' : '#1E293B',
                                border: '2px solid #E2E8F0',
                                fontSize: '1.1rem',
                                fontWeight: '600',
                                cursor: isUploadDisabled ? 'not-allowed' : 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
                                transition: 'all 0.2s',
                                opacity: isUploadDisabled ? 0.7 : 1
                            }}
                        >
                            {isUploading ? <Loader2 size={24} className="spin-slow" /> : <Upload size={24} />}
                            {eventStatus === 'processing' || eventStatus === 'completed' ? 'Uploads Closed' : 'Upload Photos'}
                        </motion.button>
                    </div>
                </div>

                <p style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#94A3B8' }}>
                    Upload your own photos to share them with the organizer.
                </p>
            </motion.div>

            <style>{`
                @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                .spin-slow { animation: spin-slow 2s linear infinite; }
            `}</style>
        </div>
    );
};

export default AttendeeWelcome;
