import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
    Upload, Calendar, MapPin, ArrowLeft, CheckCircle,
    FolderOpen, Image as ImageIcon, Clock, FileText,
    UploadCloud, HardDrive, Trash2, Eye, Layout, ChevronRight,
    MoreHorizontal
} from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import { eventAPI, photoAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import AILoader from '../components/ui/AILoader';

// --- Components ---

const GlassCard = ({ children, className = "", style = {} }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`glass-card ${className}`}
        style={{
            background: 'rgba(255, 255, 255, 0.03)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.2)',
            borderRadius: '24px',
            overflow: 'hidden',
            ...style
        }}
    >
        {children}
    </motion.div>
);

const ActionCard = ({ title, description, icon: Icon, onClick, gradient = "from-blue-500 to-cyan-500" }) => (
    <motion.button
        whileHover={{ scale: 1.02, translateY: -5 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '20px',
            padding: '2rem',
            textAlign: 'left',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            position: 'relative',
            overflow: 'hidden',
            width: '100%',
            height: '100%'
        }}
    >
        <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
            background: 'radial-gradient(circle at top right, rgba(255,255,255,0.03), transparent 70%)',
            pointerEvents: 'none'
        }} />

        <div style={{
            width: '56px', height: '56px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.05))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
        }}>
            <Icon size={28} color="#fff" style={{ opacity: 0.9 }} />
        </div>

        <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#fff', marginBottom: '0.5rem' }}>{title}</h3>
            <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.6)', lineHeight: 1.5 }}>{description}</p>
        </div>
    </motion.button>
);

const StatBadge = ({ icon: Icon, label, value }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(255,255,255,0.05)', padding: '0.5rem 1rem', borderRadius: '100px', border: '1px solid rgba(255,255,255,0.1)' }}>
        <Icon size={14} style={{ color: '#38bdf8' }} />
        <span style={{ fontSize: '0.9rem', color: '#fff', fontWeight: '500' }}>{value}</span>
        <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', marginLeft: '-0.25rem' }}>{label}</span>
    </div>
);

const PhotographerEventPage = () => {
    const navigate = useNavigate();
    const { eventId } = useParams();
    const { addToast } = useToast();

    const [loading, setLoading] = useState(true);
    const [event, setEvent] = useState(null);
    const [uploadJobs, setUploadJobs] = useState([]);

    // Upload State
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadStats, setUploadStats] = useState({
        totalFiles: 0,
        uploadedFiles: 0,
        currentFolder: ''
    });
    const fileInputRef = useRef(null);
    const folderInputRef = useRef(null);

    useEffect(() => {
        loadEventData();
    }, [eventId]);

    const loadEventData = async () => {
        try {
            const result = await eventAPI.getById(eventId);
            if (result && result.event) {
                setEvent(result.event);
            } else if (result) {
                setEvent(result);
            }
            await loadUploadHistory();
            setLoading(false);
        } catch (error) {
            console.error("Failed to load event:", error);
            addToast("Failed to load event details", "error");
            setLoading(false);
        }
    };

    const loadUploadHistory = async () => {
        try {
            const response = await fetch(`http://localhost:8000/face/events/${eventId}/uploads`);
            if (response.ok) {
                const data = await response.json();
                setUploadJobs(data.uploads || []);
            }
        } catch (error) {
            setUploadJobs([]);
        }
    };

    const handleFileSelect = async (e, isFolder = false) => {
        const rawFiles = e.target.files;
        if (!rawFiles?.length) return;

        // Strict file type validation
        const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
        const validFiles = Array.from(rawFiles).filter(file => {
            const lowerName = file.name.toLowerCase();
            return allowedExtensions.some(ext => lowerName.endsWith(ext));
        });

        if (validFiles.length === 0) {
            addToast("No valid files selected. Allowed: .jpg, .jpeg, .png, .webp", "error");
            // Clear inputs
            if (fileInputRef.current) fileInputRef.current.value = '';
            if (folderInputRef.current) folderInputRef.current.value = '';
            return;
        }

        if (validFiles.length < rawFiles.length) {
            addToast(`Skipped ${rawFiles.length - validFiles.length} invalid files.`, "warning");
        }

        const user = JSON.parse(localStorage.getItem('photographer_user') || localStorage.getItem('organizer_user') || '{"id": 1}');

        setIsUploading(true);
        setUploadProgress(0);
        setUploadStats({
            totalFiles: validFiles.length,
            uploadedFiles: 0,
            currentFolder: isFolder ? validFiles[0]?.webkitRelativePath?.split('/')[0] || 'Folder' : 'Files'
        });

        try {
            const folderName = isFolder
                ? validFiles[0]?.webkitRelativePath?.split('/')[0] || `Folder Upload`
                : `Batch Upload ${new Date().toLocaleTimeString()}`;

            await photoAPI.uploadFolder(
                validFiles,
                folderName,
                eventId,
                user.id,
                (percent) => {
                    setUploadProgress(percent);
                    setUploadStats(prev => ({
                        ...prev,
                        uploadedFiles: Math.floor((percent / 100) * validFiles.length)
                    }));
                }
            );

            addToast(`Successfully uploaded ${validFiles.length} files`, "success");
            await loadUploadHistory();
            await loadEventData();

        } catch (error) {
            console.error('Upload error:', error);
            addToast("Upload failed: " + error.message, "error");
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
            if (folderInputRef.current) folderInputRef.current.value = '';
        }
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return 'Pending Date';
        return new Date(dateStr).toLocaleDateString('en-US', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
    };

    const formatTime = (timestamp) => {
        if (!timestamp) return '--';
        return new Date(timestamp).toLocaleTimeString('en-US', {
            hour: '2-digit', minute: '2-digit'
        });
    };

    if (loading) {
        return (
            <div className="landing-page">
                <HeroBackground />
                <AILoader active={true} text="SYNCING EVENT DATA" />
            </div>
        );
    }

    return (
        <div className="landing-page" style={{ minHeight: '100vh', padding: 0 }}>
            <HeroBackground />

            <div className="container" style={{
                marginTop: '2rem', padding: '0 2rem 4rem',
                maxWidth: '1400px', position: 'relative', zIndex: 10
            }}>
                <div style={{ marginBottom: '2rem' }}>
                    <Link to="/photographer/dashboard" style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                        textDecoration: 'none', color: 'rgba(255,255,255,0.6)',
                        fontSize: '0.9rem', fontWeight: '500',
                        transition: 'color 0.2s'
                    }}>
                        <ArrowLeft size={16} /> Back to Dashboard
                    </Link>
                </div>

                {/* Hero Section */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{ marginBottom: '4rem', textAlign: 'center' }}
                >
                    <div style={{
                        display: 'inline-block', padding: '0.5rem 1rem',
                        background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.2)',
                        borderRadius: '100px', fontSize: '0.8rem', color: '#38bdf8', fontWeight: '600', marginBottom: '1.5rem'
                    }}>
                        PHOTOGRAPHY MISSION
                    </div>
                    <h1 style={{
                        fontSize: '3.5rem', fontWeight: '800', letterSpacing: '-0.02em',
                        background: 'linear-gradient(to right, #fff, rgba(255,255,255,0.5))',
                        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                        marginBottom: '1.5rem'
                    }}>
                        {event?.name}
                    </h1>

                    <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                        <StatBadge icon={Calendar} value={formatDate(event?.date)} label="" />
                        <StatBadge icon={Clock} value={event?.event_time || 'All Day'} label="" />
                        <StatBadge icon={MapPin} value={event?.location || 'Location Pending'} label="" />
                        <StatBadge icon={ImageIcon} value={event?.photo_count || 0} label="PHOTOS" />
                    </div>
                </motion.div>

                {/* Upload Status Overlay */}
                <AnimatePresence>
                    {isUploading && (
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            style={{
                                position: 'fixed', bottom: '2rem', right: '2rem', width: '400px',
                                background: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(56, 189, 248, 0.2)',
                                backdropFilter: 'blur(20px)', borderRadius: '16px', padding: '1.5rem',
                                boxShadow: '0 20px 50px rgba(0,0,0,0.5)', zIndex: 100
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                <div style={{ fontWeight: '600', color: '#fff', fontSize: '1rem' }}>Uploading Media...</div>
                                <div style={{ fontSize: '0.8rem', color: '#38bdf8' }}>{uploadProgress}%</div>
                            </div>
                            <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', marginBottom: '0.75rem' }}>
                                <motion.div animate={{ width: `${uploadProgress}%` }} style={{ height: '100%', background: '#38bdf8' }} />
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)' }}>
                                {uploadStats.uploadedFiles} of {uploadStats.totalFiles} files synced securely.
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Main Grid Layout */}
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(350px, 1fr) 2fr', gap: '2.5rem' }}>

                    {/* Left Column: Actions */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        <div style={{ fontSize: '1.2rem', fontWeight: '600', color: '#fff', paddingLeft: '0.5rem' }}>
                            Upload Media
                            <div style={{ fontSize: '0.75rem', fontWeight: '400', color: 'rgba(255,255,255,0.5)', marginTop: '0.25rem' }}>
                                Allowed: .jpg, .jpeg, .png, .webp (Max 50MB)
                            </div>
                        </div>

                        <div style={{ display: 'grid', gap: '1.25rem' }}>
                            <ActionCard
                                title="Upload Photos"
                                description="Select and upload high-resolution individual images."
                                icon={ImageIcon}
                                onClick={() => !isUploading && fileInputRef.current?.click()}
                            />

                            <ActionCard
                                title="Upload Folder"
                                description="Batch upload an entire comprehensive directory."
                                icon={FolderOpen}
                                onClick={() => !isUploading && folderInputRef.current?.click()}
                            />
                        </div>

                        <GlassCard style={{ padding: '2rem', marginTop: '1rem' }}>
                            <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#fff', marginBottom: '1rem' }}>Quick Stats</h3>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                <div>
                                    <div style={{ fontSize: '2rem', fontWeight: '700', color: '#fff' }}>{event?.photo_count || 0}</div>
                                    <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)' }}>Total Photos</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '2rem', fontWeight: '700', color: '#fff' }}>{event?.attendee_count || 0}</div>
                                    <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)' }}>Attendees Found</div>
                                </div>
                            </div>
                        </GlassCard>
                    </div>

                    {/* Right Column: History */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        <div style={{ fontSize: '1.2rem', fontWeight: '600', color: '#fff', paddingLeft: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>Transfer History</span>
                            <span style={{ fontSize: '0.8rem', fontWeight: '500', color: 'rgba(255,255,255,0.5)' }}>{uploadJobs.length} Sessions</span>
                        </div>

                        <GlassCard style={{ height: '100%' }}>
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
                                    <thead>
                                        <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                            <th style={{ textAlign: 'left', padding: '1.5rem', fontWeight: '600', color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', letterSpacing: '0.05em' }}>SOURCE</th>
                                            <th style={{ textAlign: 'left', padding: '1.5rem', fontWeight: '600', color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', letterSpacing: '0.05em' }}>COUNT</th>
                                            <th style={{ textAlign: 'left', padding: '1.5rem', fontWeight: '600', color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', letterSpacing: '0.05em' }}>TIME</th>
                                            <th style={{ textAlign: 'right', padding: '1.5rem', fontWeight: '600', color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', letterSpacing: '0.05em' }}>STATUS</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {uploadJobs.length > 0 ? (
                                            uploadJobs.map((job, index) => (
                                                <tr key={job.id || index} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'background 0.2s' }} className="hover-row">
                                                    <td style={{ padding: '1.5rem', fontWeight: '500', color: '#fff' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                            <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)' }}>
                                                                <HardDrive size={16} color="rgba(255,255,255,0.7)" />
                                                            </div>
                                                            {job.folder_name || 'Manual Upload'}
                                                        </div>
                                                    </td>
                                                    <td style={{ padding: '1.5rem', color: 'rgba(255,255,255,0.7)' }}>
                                                        {job.photos_uploaded || job.total_photos || 0}
                                                    </td>
                                                    <td style={{ padding: '1.5rem', color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem' }}>
                                                        {formatTime(job.completed_at || job.created_at)}
                                                    </td>
                                                    <td style={{ padding: '1.5rem', textAlign: 'right' }}>
                                                        <span style={{
                                                            display: 'inline-block',
                                                            padding: '0.4rem 0.8rem',
                                                            borderRadius: '100px',
                                                            fontSize: '0.75rem',
                                                            fontWeight: '600',
                                                            background: job.status === 'completed' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                                                            color: job.status === 'completed' ? '#34d399' : '#fbbf24',
                                                            border: `1px solid ${job.status === 'completed' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)'}`
                                                        }}>
                                                            {job.status === 'completed' ? 'COMPLETED' : 'PROCESSING'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={4} style={{ padding: '4rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>
                                                    No transfers recorded for this event yet.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </GlassCard>
                    </div>

                </div>
            </div>

            {/* Hidden Inputs */}
            <input
                type="file"
                ref={fileInputRef}
                multiple
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => handleFileSelect(e, false)}
            />
            <input
                type="file"
                ref={folderInputRef}
                webkitdirectory=""
                directory=""
                multiple
                style={{ display: 'none' }}
                onChange={(e) => handleFileSelect(e, true)}
            />

            <style>{`
                .glass-card:hover {
                    border-color: rgba(255, 255, 255, 0.1);
                    transform: translateY(-2px);
                    transition: all 0.3s ease;
                }
                .hover-row:hover {
                    background: rgba(255, 255, 255, 0.02);
                }
            `}</style>
        </div>
    );
};

export default PhotographerEventPage;
