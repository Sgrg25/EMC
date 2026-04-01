import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Link as LinkIcon, Upload, BarChart2, Share2, CircleDot, Home } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { photoAPI } from '../services/api';

const NewUploadPage = () => {
    const { eventId } = useParams();
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [derivedEventId, setDerivedEventId] = useState(eventId);

    React.useEffect(() => {
        if (!eventId) {
            const storedUser = localStorage.getItem('organizer_user');
            if (storedUser) {
                const userData = JSON.parse(storedUser);
                photoAPI.getEvents(userData.id).then(result => {
                    if (result?.status === 'success' && result.events?.length > 0) {
                        setDerivedEventId(result.events[0].id);
                    }
                }).catch(err => console.error("Failed to load events for fallback", err));
            }
        } else {
            setDerivedEventId(eventId);
        }
    }, [eventId]);

    const tabs = [
        { id: 'create', label: 'Create', icon: Plus },
        { id: 'share', label: 'Generate Access & Share', icon: LinkIcon },
        { id: 'upload', label: 'Upload', icon: Upload, active: true },
        { id: 'gallery', label: 'View Gallery', icon: BarChart2 },
    ];

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileSelect = async (e) => {
        const files = e.target.files;
        if (!files?.length || !eventId) return;

        setUploading(true);
        setUploadProgress(0);

        try {
            const folderName = `upload_${new Date().getTime()}`;
            await photoAPI.uploadFolder(
                Array.from(files),
                folderName,
                derivedEventId,
                '1', // photographer_id (dummy)
                (progress) => setUploadProgress(progress)
            );
            addToast('Photos uploaded successfully!', 'success');
        } catch (error) {
            addToast(`Upload failed: ${error.message}`, 'error');
        } finally {
            setUploading(false);
        }
    };

    const onDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const onDragLeave = () => {
        setIsDragging(false);
    };

    const onDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const files = e.dataTransfer.files;
        if (files?.length) {
            handleFileSelect({ target: { files } });
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: '#FAFAFA',
            fontFamily: '"Inter", sans-serif',
            color: '#111827',
            display: 'flex',
            flexDirection: 'column'
        }}>
            {/* Branded Header */}
            <header style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1.5rem 2.5rem',
                backgroundColor: 'white',
                borderBottom: '1px solid #E5E7EB',
                zIndex: 20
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
                        boxShadow: '0 4px 6px -1px rgba(249, 115, 22, 0.2)',
                        transition: 'all 0.2s'
                    }}
                >
                    <Home size={18} /> Home
                </button>
            </header>

            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2.5rem 1rem', width: '100%' }}>
                {/* Navigation Tabs */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: '1rem',
                    marginBottom: '5rem',
                    flexWrap: 'wrap'
                }}>
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.625rem 1.5rem',
                                borderRadius: '9999px',
                                border: `1.5px solid #F97316`,
                                backgroundColor: tab.active ? '#F97316' : '#ffffff',
                                color: tab.active ? '#ffffff' : '#F97316',
                                fontWeight: '600',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                fontSize: '0.9375rem',
                                boxShadow: tab.active ? '0 4px 6px -1px rgba(249, 115, 22, 0.2)' : 'none'
                            }}
                            onClick={() => {
                                if (tab.id === 'gallery') navigate(`/gallery`);
                                if (tab.id === 'create') navigate(`/create`);
                                if (tab.id === 'share') navigate(`/share`);
                                if (tab.id === 'upload') navigate(`/upload`);
                            }}
                        >
                            <tab.icon size={18} />
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Main Content Layout */}
                <div style={{
                    display: 'flex',
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '4rem',
                    padding: '0 1rem'
                }}>
                    {/* Left Column: Phone Mockup & Text */}
                    <div style={{
                        flex: '1 1 450px',
                        maxWidth: '500px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2rem'
                    }}>
                        <div style={{
                            borderRadius: '16px',
                            overflow: 'hidden',
                            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                            backgroundColor: '#ffffff'
                        }}>
                            <img
                                src="/images/event_upload_phone_mockup.png"
                                alt="Event Photos App Mockup"
                                style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover' }}
                            />
                        </div>
                        <div>
                            <h1 style={{
                                fontSize: '2.5rem',
                                fontWeight: '800',
                                lineHeight: '1.2',
                                marginBottom: '0.75rem',
                                color: '#111827'
                            }}>
                                Upload your Event Photos Instantly.
                            </h1>
                            <p style={{
                                fontSize: '1.125rem',
                                color: '#6B7280',
                                fontWeight: '400'
                            }}>
                                Add photos into albums for better organization.
                            </p>
                        </div>
                    </div>

                    {/* Right Column: Upload Box */}
                    <div style={{
                        flex: '1 1 350px',
                        maxWidth: '450px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center'
                    }}>
                        <div
                            onDragOver={onDragOver}
                            onDragLeave={onDragLeave}
                            onDrop={onDrop}
                            style={{
                                width: '100%',
                                minHeight: '280px',
                                borderRadius: '16px',
                                border: `2px dashed #FED7AA`,
                                backgroundColor: isDragging ? '#FFF7ED' : '#ffffff',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '2rem',
                                transition: 'all 0.2s ease',
                                cursor: 'pointer',
                                padding: '2rem'
                            }}
                            onClick={handleUploadClick}
                        >
                            <div style={{
                                color: '#F97316',
                                transform: isDragging ? 'scale(1.1)' : 'scale(1)',
                                transition: 'transform 0.2s ease',
                                display: 'flex',
                                justifyContent: 'center'
                            }}>
                                <Upload size={48} strokeWidth={2} />
                            </div>

                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileSelect}
                                multiple
                                accept="image/*"
                                style={{ display: 'none' }}
                            />

                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleUploadClick();
                                }}
                                style={{
                                    backgroundColor: '#F97316',
                                    color: '#ffffff',
                                    padding: '0.75rem 2.5rem',
                                    borderRadius: '9999px',
                                    border: 'none',
                                    fontWeight: '600',
                                    fontSize: '1rem',
                                    cursor: 'pointer',
                                    boxShadow: '0 10px 15px -3px rgba(249, 115, 22, 0.3)',
                                    transition: 'all 0.2s ease',
                                }}
                                onMouseOver={(e) => {
                                    e.currentTarget.style.backgroundColor = '#EA580C';
                                    e.currentTarget.style.transform = 'translateY(-1px)';
                                }}
                                onMouseOut={(e) => {
                                    e.currentTarget.style.backgroundColor = '#F97316';
                                    e.currentTarget.style.transform = 'translateY(0)';
                                }}
                            >
                                Upload Photos
                            </button>
                        </div>

                        {uploading && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                style={{
                                    position: 'fixed',
                                    bottom: '2rem',
                                    right: '2rem',
                                    width: '400px',
                                    background: 'white',
                                    borderRadius: '20px',
                                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15), 0 12px 24px -8px rgba(249, 115, 22, 0.1)',
                                    border: '1px solid #FED7AA',
                                    padding: '1.75rem',
                                    zIndex: 1000
                                }}
                            >
                                {/* Header */}
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <div style={{
                                            width: '40px', height: '40px', borderRadius: '12px',
                                            background: '#FFF7ED', color: '#F97316',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            border: '1px solid #FFEDD5'
                                        }}>
                                            <Upload size={20} />
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: '700', color: '#1E293B', fontSize: '0.95rem' }}>
                                                {uploadProgress < 100 ? 'Uploading Photos...' : 'Processing...'}
                                            </div>
                                            <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '2px' }}>
                                                {uploadProgress < 100 ? 'Transferring to cloud storage' : 'Finalizing upload'}
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{
                                        fontSize: '1.25rem', fontWeight: '800', color: '#F97316',
                                        background: '#FFF7ED', padding: '0.25rem 0.75rem',
                                        borderRadius: '8px', border: '1px solid #FFEDD5'
                                    }}>
                                        {Math.round(uploadProgress)}%
                                    </div>
                                </div>

                                {/* Progress Bar */}
                                <div style={{
                                    width: '100%', height: '10px',
                                    background: '#FFF7ED', borderRadius: '100px',
                                    overflow: 'hidden', marginBottom: '1.25rem'
                                }}>
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${uploadProgress}%` }}
                                        transition={{ ease: 'easeOut', duration: 0.3 }}
                                        style={{
                                            height: '100%',
                                            background: 'linear-gradient(90deg, #F97316, #FB923C, #F97316)',
                                            backgroundSize: '200% 100%',
                                            borderRadius: '100px',
                                            animation: 'shimmer 1.5s ease-in-out infinite'
                                        }}
                                    />
                                </div>

                                {/* Status Footer */}
                                <div style={{
                                    padding: '0.75rem 1rem',
                                    background: '#FAFAFA',
                                    borderRadius: '10px',
                                    border: '1px solid #F1F5F9',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}>
                                    <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '500' }}>
                                        Status: <span style={{ color: '#F97316', fontWeight: '700' }}>
                                            {uploadProgress < 100 ? 'Uploading' : 'Finalizing'}
                                        </span>
                                    </span>
                                    <span style={{ fontSize: '0.8rem', color: '#1E293B', fontWeight: '700' }}>
                                        {Math.round(uploadProgress)}% complete
                                    </span>
                                </div>
                            </motion.div>
                        )}

                        <style>{`
                            @keyframes shimmer {
                                0% { background-position: 200% 0; }
                                100% { background-position: -200% 0; }
                            }
                        `}</style>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NewUploadPage;
