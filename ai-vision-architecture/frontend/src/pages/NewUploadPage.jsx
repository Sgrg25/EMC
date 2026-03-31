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
                            <div style={{
                                width: '100%',
                                marginTop: '2rem'
                            }}>
                                <div style={{
                                    height: '6px',
                                    backgroundColor: '#E5E7EB',
                                    borderRadius: '10px',
                                    overflow: 'hidden'
                                }}>
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${uploadProgress}%` }}
                                        style={{
                                            height: '100%',
                                            backgroundColor: '#F97316'
                                        }}
                                    />
                                </div>
                                <p style={{
                                    textAlign: 'center',
                                    marginTop: '0.75rem',
                                    fontSize: '0.875rem',
                                    color: '#6B7280',
                                    fontWeight: '500'
                                }}>
                                    Uploading... {Math.round(uploadProgress)}%
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NewUploadPage;
