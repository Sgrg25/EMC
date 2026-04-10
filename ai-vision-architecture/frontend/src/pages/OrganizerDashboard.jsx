import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import {
    Plus, Settings, UserPlus, Image as ImageIcon, Share2, XCircle, Download,
    Calendar, MapPin, Users, Aperture, ChevronRight, Upload, Play, CheckCircle, Grid, Cpu, Activity, Mail, Trash2, User, Key, ArrowLeft, FolderOpen, UploadCloud, Eye, Clock, X,
    Link as LinkIcon, BarChart2, CircleDot, ExternalLink, Globe, Smartphone, Instagram, Home
} from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import { getFinalEventCover } from '../utils/eventConstants';
import { organizerAPI, trainingAPI, photoAPI, authAPI, attendeeAPI, API_BASE } from '../services/api';
import { useToast } from '../context/ToastContext';
import AILoader from '../components/ui/AILoader';
import ConfirmationModal from '../components/ui/ConfirmationModal';
import { validateEmail, validateEmailList } from '../utils/validation';
import QRCode from 'qrcode';


// --- Constants ---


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

const ActionCard = ({ title, description, icon: Icon, onClick, accentColor = "#6366F1", disabled = false }) => (
    <motion.button
        whileHover={!disabled ? { scale: 1.02, translateY: -2 } : {}}
        whileTap={!disabled ? { scale: 0.98 } : {}}
        onClick={onClick}
        disabled={disabled}
        style={{
            background: 'white',
            border: '1px solid #E2E8F0',
            borderRadius: '16px',
            padding: '1.5rem',
            textAlign: 'left',
            cursor: disabled ? 'not-allowed' : 'pointer',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            position: 'relative',
            overflow: 'hidden',
            width: '100%',
            height: '100%',
            opacity: disabled ? 0.6 : 1,
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
        }}
    >
        <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: '4px',
            background: disabled ? '#E2E8F0' : accentColor
        }} />

        <div style={{
            width: '48px', height: '48px',
            borderRadius: '12px',
            background: disabled ? '#F1F5F9' : `${accentColor}15`, /* 15% opacity */
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: disabled ? '#94A3B8' : accentColor
        }}>
            <Icon size={24} />
        </div>

        <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '600', color: '#1E293B', marginBottom: '0.25rem' }}>{title}</h3>
            <p style={{ fontSize: '0.85rem', color: '#64748B', lineHeight: 1.4 }}>{description}</p>
        </div>
    </motion.button>
);

const StatBadge = ({ icon: Icon, label, value }) => (
    <div style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem',
        background: 'white',
        padding: '0.4rem 0.8rem',
        borderRadius: '100px',
        border: '1px solid #E2E8F0',
        boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
    }}>
        <Icon size={14} style={{ color: '#6366F1' }} />
        <span style={{ fontSize: '0.9rem', color: '#1E293B', fontWeight: '600' }}>{value}</span>
        <span style={{ fontSize: '0.8rem', color: '#64748B' }}>{label}</span>
    </div>
);

const OrganizerDashboard = () => {
    const { eventId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [user, setUser] = useState(null);
    const [events, setEvents] = useState([]);
    const [activeEvent, setActiveEvent] = useState(null);
    const [stats, setStats] = useState({ guests: 0, photos: 0, processed: 0 });
    const [processingStatus, setProcessingStatus] = useState("idle");

    // Training State
    const [isTraining, setIsTraining] = useState(false);
    const [trainingMetrics, setTrainingMetrics] = useState({
        total_photos: 0,
        total_faces: 0,
        unique_identities: 0,
        photos_processed: 0,
        attendee_count: 0,
        photographer_count: 0,
        event_status: 'active',
        training_in_progress: false,
        completion_status: '0%'
    });

    // Upload State
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadHistory, setUploadHistory] = useState([]);
    const [uploadStats, setUploadStats] = useState({ totalFiles: 0, uploadedFiles: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);
    const folderInputRef = useRef(null);
    const { addToast } = useToast();

    const [qrCodeUrl, setQrCodeUrl] = useState('');

    useEffect(() => {
        if (activeEvent) {
            const registrationUrl = `${window.location.origin}/attendee-registration?eventId=${activeEvent.id}`;
            QRCode.toDataURL(registrationUrl, {
                width: 400,
                margin: 1,
                color: {
                    dark: '#1E293B',
                    light: '#ffffff'
                }
            }).then(url => {
                setQrCodeUrl(url);
            }).catch(err => {
                console.error("QR Code generation error:", err);
            });
        } else {
            setQrCodeUrl('');
        }
    }, [activeEvent]);

    // Force white background for dashboard — overrides dark body from index.css
    React.useEffect(() => {
        const prevBg = document.body.style.backgroundColor;
        document.body.style.backgroundColor = '#FFFFFF';
        return () => { document.body.style.backgroundColor = prevBg; };
    }, []);

    React.useEffect(() => {

        const storedUser = localStorage.getItem('organizer_user');
        if (storedUser) {
            const userData = JSON.parse(storedUser);
            setUser(userData);
            loadEvents(userData.id);
        } else {
            navigate(`/organizer/login?redirect=${encodeURIComponent(location.pathname)}`);
        }
    }, [eventId, navigate, location.pathname]);

    const loadEvents = async (userId) => {
        try {
            const result = await organizerAPI.getEvents(userId);
            if (result && result.status === 'success' && result.events.length > 0) {
                const resultEvents = result.events;
                setEvents(resultEvents);

                let targetEvent = null;
                if (eventId) {
                    targetEvent = resultEvents.find(e => e.id.toString() === eventId.toString());
                }
                if (!targetEvent) targetEvent = resultEvents[0];
                setActiveEvent(targetEvent);

                setStats({
                    guests: targetEvent.attendee_count || targetEvent.attendees || 0,
                    photos: targetEvent.photo_count || targetEvent.total_photos || 0,
                    processed: (targetEvent.photo_count || targetEvent.total_photos || 0) > 0 ? Math.floor(Math.random() * 20 + 80) : 0
                });
            } else {
                setEvents([]);
                setActiveEvent(null);
            }
        } catch (error) {
            console.error("Failed to load events", error);
            setEvents([]);
            setActiveEvent(null);
        }
    };

    // Poll for metrics
    React.useEffect(() => {
        if (!activeEvent) return;

        const fetchMetrics = async () => {
            try {
                const metrics = await trainingAPI.getMetrics(activeEvent.id);
                const eventAttendees = activeEvent.attendee_count || activeEvent.attendees || 0;
                const eventPhotographers = activeEvent.photographer_count || 0;

                setTrainingMetrics(prev => ({
                    ...prev,
                    total_photos: metrics?.total_photos ?? prev.total_photos,
                    total_faces: metrics?.total_faces ?? prev.total_faces,
                    unique_identities: metrics?.unique_identities ?? prev.unique_identities,
                    photos_processed: metrics?.unique_identities ?? 0,
                    attendee_count: eventAttendees,
                    photographer_count: eventPhotographers,
                    event_status: activeEvent.status || 'active',
                    training_in_progress: metrics?.training_in_progress || false,
                    completion_status: metrics?.completion_status || '0%'
                }));

                setIsTraining(metrics?.training_in_progress || false);
                setProcessingStatus(metrics?.training_in_progress ? "processing" : "idle");

                setStats({
                    guests: eventAttendees,
                    photos: metrics?.total_photos || activeEvent.total_photos || 0,
                    photographers: eventPhotographers,
                    processed: metrics?.unique_identities || 0
                });

                // Fetch upload history
                try {
                    const history = await photoAPI.getUploadHistory(activeEvent.id);
                    if (history && history.uploads) {
                        setUploadHistory(history.uploads);
                    }
                } catch (e) {
                    console.error("Failed to fetch upload history", e);
                }
            } catch (error) {
                console.error('Error fetching metrics:', error);
            }
        };

        fetchMetrics();
        const interval = setInterval(fetchMetrics, 5000);
        return () => clearInterval(interval);
    }, [activeEvent]);

    const handleViewClusters = () => {
        if (!activeEvent) return;
        navigate(`/clusters/${activeEvent.id}`);
    };

    const formatActivityTime = (timestamp) => {
        if (!timestamp) return 'Just now';

        let timeString = timestamp;
        if (typeof timeString === 'string' && !timeString.endsWith('Z') && !timeString.includes('+')) {
            timeString = timeString.replace(' ', 'T') + 'Z';
        }

        const now = new Date();
        const then = new Date(timeString);
        const diffInMinutes = Math.floor((now - then) / (1000 * 60));

        if (diffInMinutes < 1 || isNaN(diffInMinutes)) return 'Just now';
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
        return then.toLocaleDateString();
    };

    const handleRunAI = () => {
        if (!activeEvent) return;
        const photoCount = trainingMetrics.total_photos || stats.photos || 0;
        if (photoCount === 0) {
            openConfirmationModal({
                title: 'No Photos Uploaded',
                message: 'There are no photos uploaded for this event yet. Please upload photos before running the AI identification process.',
                type: 'info',
                confirmText: 'Upload Photos',
                onConfirm: () => {
                    closeConfirmationModal();
                    handleQuickUpload();
                }
            });
            return;
        }
        navigate(`/photo-clustering?eventId=${activeEvent.id}`);
    };

    const handleNavigateUpload = () => {
        if (!activeEvent) return;
        navigate(`/photographer/event/${activeEvent.id}`);
    };

    const handleQuickUpload = () => {
        fileInputRef.current?.click();
    };

    const handleFileSelect = async (e, isFolder = false) => {
        const rawFiles = e.target.files;
        if (!rawFiles?.length || !activeEvent) return;

        const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
        const validFiles = Array.from(rawFiles).filter(file => {
            const lowerName = file.name.toLowerCase();
            return allowedExtensions.some(ext => lowerName.endsWith(ext));
        });

        if (validFiles.length === 0) {
            addToast('No valid images. Allowed: .jpg, .jpeg, .png, .webp', 'error');
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);
        setUploadStats({ totalFiles: validFiles.length, uploadedFiles: 0 });

        try {
            const folderName = isFolder
                ? validFiles[0]?.webkitRelativePath?.split('/')[0] || `Folder Upload`
                : `Upload_${new Date().toISOString().split('T')[0]}_${validFiles.length}`;

            await photoAPI.uploadFolder(
                validFiles, folderName, activeEvent.id, user?.id?.toString(),
                (percent) => {
                    setUploadProgress(percent);
                    setUploadStats(prev => ({
                        ...prev,
                        uploadedFiles: Math.floor((percent / 100) * validFiles.length)
                    }));
                }
            );
            loadEvents(user.id);
            addToast(`Successfully uploaded ${validFiles.length} photos.`, 'success');
        } catch (error) {
            addToast(`Upload Failed: ${error.message}`, 'error');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
            if (folderInputRef.current) folderInputRef.current.value = '';
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const files = e.dataTransfer?.files;
        if (files?.length) {
            handleFileSelect({ target: { files } }, false);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    // Share Modal State
    const [showShareModal, setShowShareModal] = useState(false);
    const [showQRMaxModal, setShowQRMaxModal] = useState(false);
    const [selectedEventForQR, setSelectedEventForQR] = useState(null);
    const [inviteEmails, setInviteEmails] = useState('');
    const [isSendingInvites, setIsSendingInvites] = useState(false);
    const [inviteErrors, setInviteErrors] = useState([]);

    // Staff Modal State
    const [showStaffModal, setShowStaffModal] = useState(false);
    const [assignedPhotographers, setAssignedPhotographers] = useState([]);
    const [availablePhotographers, setAvailablePhotographers] = useState([]);
    const [loadingStaff, setLoadingStaff] = useState(false);
    const [activeStaffTab, setActiveStaffTab] = useState('assigned');
    const [newPhotographerData, setNewPhotographerData] = useState({ name: '', email: '', password: '' });
    const [isCreatingPhotographer, setIsCreatingPhotographer] = useState(false);

    // Settings Modal State
    const [showSettingsModal, setShowSettingsModal] = useState(false);

    // Attendees Modal State
    const [showAttendeesModal, setShowAttendeesModal] = useState(false);
    const [attendeesList, setAttendeesList] = useState([]);
    const [loadingAttendees, setLoadingAttendees] = useState(false);

    const fetchAttendees = async () => {
        if (!activeEvent) return;
        setLoadingAttendees(true);
        try {
            const result = await attendeeAPI.getByEvent(activeEvent.id);
            setAttendeesList(result.attendees || []);
        } catch (error) {
            addToast('Failed to load attendees.', 'error');
            setAttendeesList([]);
        } finally {
            setLoadingAttendees(false);
        }
    };

    // Confirmation Modal State
    const [confirmationModal, setConfirmationModal] = useState({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: () => { },
        type: 'danger', // default
        confirmText: 'Confirm'
    });
    const [isConfirmProcessing, setIsConfirmProcessing] = useState(false);

    const closeConfirmationModal = () => {
        setConfirmationModal(current => ({ ...current, isOpen: false }));
    };

    const openConfirmationModal = ({ title, message, onConfirm, type = 'danger', confirmText = 'Confirm' }) => {
        setConfirmationModal({
            isOpen: true,
            title,
            message,
            onConfirm,
            type,
            confirmText
        });
    };

    const handleToggleStatus = async () => {
        if (!activeEvent) return;
        const newStatus = trainingMetrics.event_status === 'active' ? 'closed' : 'active';
        try {
            await organizerAPI.updateEventStatus(activeEvent.id, newStatus);
            addToast(`Event is now ${newStatus.toUpperCase()}`, "success");
            const metrics = await trainingAPI.getMetrics(activeEvent.id);
            setTrainingMetrics(prev => ({ ...prev, event_status: newStatus }));
        } catch (error) {
            addToast(`Failed to update status: ${error.message}`, "error");
        }
    };

    const handleDownload = () => {
        if (!activeEvent) return;
        addToast("Preparing download package...", "processing");
        const downloadBase = '/api';
        window.location.href = `${downloadBase}/events/${activeEvent.id}/download-zip`;
    };

    const fetchPhotographers = async () => {
        if (!activeEvent) return;
        setLoadingStaff(true);
        try {
            const result = await organizerAPI.getPhotographersByEvent(activeEvent.id);
            if (result.status === 'success') {
                setAssignedPhotographers(result.assigned || []);
                setAvailablePhotographers(result.available || []);
            } else {
                setAssignedPhotographers([]);
                setAvailablePhotographers([]);
            }
        } catch (error) {
            setAssignedPhotographers([]);
            setAvailablePhotographers([]);
        } finally {
            setLoadingStaff(false);
        }
    };

    const handleRemovePhotographer = async (photographerId) => {
        if (!activeEvent) return;

        openConfirmationModal({
            title: 'Remove Photographer',
            message: 'Are you sure you want to remove this photographer from the event?',
            type: 'danger',
            confirmText: 'Remove',
            onConfirm: async () => {
                setIsConfirmProcessing(true);
                try {
                    const result = await organizerAPI.removePhotographerFromEvent(activeEvent.id, photographerId);
                    if (result.status === 'success') {
                        addToast('Photographer removed.', 'success');
                        fetchPhotographers();
                        closeConfirmationModal();
                    } else {
                        addToast(result.message || 'Failed to remove.', 'error');
                    }
                } catch (error) {
                    addToast('Failed to remove.', 'error');
                } finally {
                    setIsConfirmProcessing(false);
                }
            }
        });
    };

    const handleCreatePhotographer = async () => {
        if (!newPhotographerData.name || !newPhotographerData.email || !newPhotographerData.password) {
            addToast('Please fill in all fields.', 'error');
            return;
        }

        if (!validateEmail(newPhotographerData.email)) {
            addToast('Please enter a complete and valid email address.', 'error');
            return;
        }

        setIsCreatingPhotographer(true);

        try {
            const result = await organizerAPI.createPhotographer(newPhotographerData);
            if (result.status === 'success') {
                addToast('Photographer created using email: ' + newPhotographerData.email, 'success');
                // Auto assign newly created photographer
                if (result.user_id) {
                    await organizerAPI.assignPhotographerToEvent(activeEvent.id, result.user_id);
                    addToast('Photographer assigned to event.', 'success');
                }
                setNewPhotographerData({ name: '', email: '', password: '' });
                setActiveStaffTab('assigned');
                fetchPhotographers();
            } else {
                addToast(result.message || 'Failed to create account.', 'error');
            }
        } catch (error) {
            addToast(error.message || 'Failed to create account.', 'error');
        } finally {
            setIsCreatingPhotographer(false);
        }
    };

    const handleAssignPhotographer = async (photographerId) => {
        // ... kept inline to save space in next chunk?
        // Actually I'll include it here.
        // Wait, I missed it in the ReplacementContent above? 
        // I will add it now.
        if (!activeEvent) return;
        try {
            const result = await organizerAPI.assignPhotographerToEvent(activeEvent.id, photographerId);
            if (result.status === 'success') {
                addToast('Photographer assigned.', 'success');
                fetchPhotographers();
            } else {
                addToast('Failed to assign.', 'error');
            }
        } catch (error) {
            addToast('Failed to assign.', 'error');
        }
    };

    const eventCover = activeEvent ? getFinalEventCover(activeEvent) : null;

    // Missing state for settings - adding it here to prevent errors
    const [settings, setSettings] = useState({ organizationName: '' });
    const [isSavingSettings, setIsSavingSettings] = useState(false);

    const handleSaveSettings = async () => {
        setIsSavingSettings(true);
        // Simulate save
        await new Promise(resolve => setTimeout(resolve, 800));
        localStorage.setItem('organizer_settings', JSON.stringify(settings));
        setIsSavingSettings(false);
        setShowSettingsModal(false);
        addToast('Settings saved successfully.', 'success');
    };

    // --- specialized components for the new layout ---

    const MetricCard = ({ label, value, subtext, icon: Icon, trend, onAction, actionLabel }) => (
        <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <span style={{ fontSize: '0.85rem', color: '#64748B', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
                <Icon size={16} style={{ color: '#94A3B8' }} />
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: '700', color: '#1E293B' }}>{value}</div>
            {subtext && <div style={{ fontSize: '0.85rem', color: trend === 'up' ? '#10B981' : '#64748B', display: 'flex', alignItems: 'center', gap: '0.25rem', flexWrap: 'wrap' }}>
                {trend === 'up' && <span style={{ fontSize: '1rem' }}>↑</span>} {subtext}
                {onAction && actionLabel && (
                    <button
                        onClick={onAction}
                        style={{
                            marginLeft: '0.5rem',
                            padding: '0.2rem 0.6rem',
                            fontSize: '0.75rem',
                            fontWeight: '600',
                            color: '#6366F1',
                            background: '#EEF2FF',
                            border: '1px solid #C7D2FE',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            transition: 'all 0.2s',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                        }}
                        onMouseOver={(e) => { e.currentTarget.style.background = '#C7D2FE'; }}
                        onMouseOut={(e) => { e.currentTarget.style.background = '#EEF2FF'; }}
                    >
                        <Eye size={12} /> {actionLabel}
                    </button>
                )}
            </div>}
        </div>
    );

    const isUploadLocked = ['processing', 'completed'].includes(trainingMetrics.event_status);
    const isProcessingCompleted = trainingMetrics.event_status === 'completed';

    const SettingsSection = () => (
        <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '1rem', flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: '600', color: '#1E293B', marginBottom: '0.75rem' }}>Quick Actions</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <button onClick={handleDownload} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', padding: '0.6rem', background: '#EEF2FF', border: '1px solid #C7D2FE', borderRadius: '8px', color: '#4F46E5', cursor: 'pointer', textAlign: 'left' }}>
                    <Download size={16} /> <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>Download All Photos</span>
                </button>
                <button
                    onClick={isUploadLocked ? undefined : handleQuickUpload}
                    disabled={isUploadLocked}
                    title={isUploadLocked ? 'Uploads are locked while processing or completed' : ''}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', padding: '0.6rem', background: isUploadLocked ? '#F1F5F9' : '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', color: isUploadLocked ? '#94A3B8' : '#475569', cursor: isUploadLocked ? 'not-allowed' : 'pointer', textAlign: 'left', opacity: isUploadLocked ? 0.6 : 1 }}>
                    <Upload size={16} /> <span style={{ fontSize: '0.85rem', fontWeight: '500' }}>Quick Upload</span>
                </button>
                <div style={{ height: '1px', background: '#E2E8F0', margin: '0.25rem 0' }} />
                <button onClick={() => { setShowStaffModal(true); fetchPhotographers(); }} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', padding: '0.6rem', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', color: '#475569', cursor: 'pointer', textAlign: 'left' }}>
                    <UserPlus size={16} /> <span style={{ fontSize: '0.85rem', fontWeight: '500' }}>Manage Team</span>
                </button>
                <button onClick={() => setShowSettingsModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', padding: '0.6rem', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', color: '#475569', cursor: 'pointer', textAlign: 'left' }}>
                    <Settings size={16} /> <span style={{ fontSize: '0.85rem', fontWeight: '500' }}>Event Settings</span>
                </button>
                <div style={{ height: '1px', background: '#E2E8F0', margin: '0.25rem 0' }} />
                <button onClick={handleToggleStatus} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', padding: '0.6rem', background: '#FEF2F2', border: '1px solid #FEE2E2', borderRadius: '8px', color: '#EF4444', cursor: 'pointer', textAlign: 'left' }}>
                    <XCircle size={16} /> <span style={{ fontSize: '0.85rem', fontWeight: '500' }}>{trainingMetrics.event_status === 'active' ? "End Event" : "Re-open Event"}</span>
                </button>
            </div>
        </div>
    );

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 40,
            backgroundColor: '#FFFFFF', color: '#1E293B',
            display: 'flex', flexDirection: 'column', overflow: 'hidden',
            fontFamily: '"Inter", -apple-system, sans-serif',
        }}>
            {/* Logo + Home header */}
            <header style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', padding: '0.9rem 1.5rem', backgroundColor: 'white', borderBottom: '1px solid #F1F5F9', flexShrink: 0, gap: '10px' }}>
                <motion.button whileTap={{ scale: 0.93 }} onClick={() => {
                    const uStr = localStorage.getItem('organizer_user');
                    if (uStr) {
                        const u = JSON.parse(uStr);
                        if (u.role === 'admin' || u.username === 'superadmin' || u.email === 'superadmin@emc.com') {
                            navigate('/admin/dashboard');
                        } else {
                            navigate('/organizer/events');
                        }
                    } else {
                        navigate('/');
                    }
                }} style={{ display: 'flex', alignItems: 'center', gap: '7px', backgroundColor: '#F97316', color: 'white', padding: '0.52rem 1.1rem', borderRadius: '10px', border: 'none', fontWeight: '700', fontSize: '0.86rem', cursor: 'pointer' }}>
                    <Home size={16} /> Home
                </motion.button>
                <motion.button
                    whileTap={{ scale: 0.93 }}
                    onClick={() => {
                        localStorage.removeItem('organizer_user');
                        navigate('/');
                    }}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '7px',
                        backgroundColor: '#F1F5F9',
                        color: '#475569',
                        padding: '0.52rem 1.1rem',
                        borderRadius: '10px',
                        border: 'none',
                        fontWeight: '700',
                        fontSize: '0.86rem',
                        cursor: 'pointer'
                    }}
                >
                    <X size={16} /> Logout
                </motion.button>
            </header>

            {/* Sub-nav */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.7rem 1.5rem', borderBottom: '1px solid #F1F5F9', flexShrink: 0, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '1.2rem', fontWeight: '800', color: '#1E293B' }}>{activeEvent?.name || 'Loading...'}</span>
                {activeEvent && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0.22rem 0.7rem', borderRadius: '100px', background: activeEvent.status === 'active' ? '#DCFCE7' : '#F1F5F9', color: activeEvent.status === 'active' ? '#166534' : '#64748B', fontSize: '0.76rem', fontWeight: '700' }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: activeEvent.status === 'active' ? '#22C55E' : '#94A3B8', display: 'inline-block' }} />
                        {activeEvent.status === 'active' ? 'Live' : 'Closed'}
                    </span>
                )}
            </div>

            {/* Scrollable content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.1rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <input type="file" ref={fileInputRef} multiple accept="image/*" style={{ display: 'none' }} onChange={(e) => handleFileSelect(e, false)} />
                <input type="file" ref={folderInputRef} multiple accept="image/*" style={{ display: 'none' }} onChange={(e) => handleFileSelect(e, true)} {...{ webkitdirectory: '', directory: '' }} />

                {/* ROW 1 — STAT CARDS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                    {[
                        { label: 'TOTAL PHOTOS', val: trainingMetrics.total_photos || stats.photos || 0, sub: 'Images in database', pct: 55 },
                        { label: 'GUEST IDENTIFIED', val: trainingMetrics.unique_identities || 0, sub: `${trainingMetrics.attendee_count || stats.guests || 0} Registered`, action: () => { setShowAttendeesModal(true); fetchAttendees(); }, pct: Math.min(100, trainingMetrics.attendee_count > 0 ? Math.round(((trainingMetrics.unique_identities || 0) / trainingMetrics.attendee_count) * 100) : 0) },
                        { label: 'PROCESSING STATUS', val: isTraining ? 'Running' : 'Idle', sub: isTraining ? 'AI is analyzing...' : 'System ready', pct: isTraining ? 60 : 0 },
                    ].map((c, i) => (
                        <div key={i} style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '1.25rem 1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
                                <span style={{ fontSize: '0.68rem', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{c.label}</span>
                                {i === 0 && <ImageIcon size={15} color="#94A3B8" />}
                                {i === 1 && <Users size={15} color="#94A3B8" />}
                                {i === 2 && <CheckCircle size={15} color="#94A3B8" />}
                            </div>
                            <div style={{ fontSize: '2rem', fontWeight: '800', color: '#1E293B', lineHeight: 1, marginBottom: '0.3rem' }}>{c.val}</div>
                            <div style={{ fontSize: '0.8rem', color: '#64748B', marginBottom: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                {c.sub}
                                {c.action && <button onClick={c.action} style={{ fontSize: '0.73rem', fontWeight: '700', color: '#F97316', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>View Attendees</button>}
                            </div>
                            <div style={{ height: '4px', background: '#F1F5F9', borderRadius: '2px' }}>
                                <div style={{ height: '100%', width: `${c.pct}%`, background: '#F97316', borderRadius: '2px', transition: 'width 0.5s ease' }} />
                            </div>
                        </div>
                    ))}
                </div>

                {/* ROW 2 — ACTION CARDS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
                    <motion.button whileTap={{ scale: 0.96 }} whileHover={{ y: -3 }} onClick={handleRunAI} style={{ background: '#064e3b', border: 'none', borderRadius: '16px', padding: '1.4rem', textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '0.7rem', minHeight: '150px', position: 'relative', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(6, 78, 59, 0.2)' }}>
                        <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Users size={20} color="white" /></div>
                        <div style={{ marginTop: 'auto' }}>
                            <div style={{ fontSize: '1rem', fontWeight: '700', color: 'white', marginBottom: '0.2rem' }}>Identify People</div>
                            <div style={{ fontSize: '0.76rem', color: 'rgba(255, 255, 255, 0.8)', lineHeight: 1.4 }}>Process photos to identify guest identities using AI face recognition.</div>
                        </div>
                        {isTraining && <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '3px', background: 'rgba(249,115,22,0.3)' }}><motion.div initial={{ x: '-100%' }} animate={{ x: '100%' }} transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }} style={{ height: '100%', width: '40%', background: '#F97316' }} /></div>}
                    </motion.button>
                    {isProcessingCompleted && (
                        <motion.button whileTap={{ scale: 0.96 }} whileHover={{ y: -3 }} onClick={handleViewClusters} style={{ background: '#FFF7ED', border: 'none', borderLeft: '6px solid #F97316', borderRadius: '16px', padding: '1.4rem', textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '0.7rem', minHeight: '150px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                            <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(249,115,22,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Grid size={20} color="#F97316" /></div>
                            <div style={{ marginTop: 'auto' }}>
                                <div style={{ fontSize: '1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.2rem' }}>View Groups</div>
                                <div style={{ fontSize: '0.76rem', color: '#64748B', lineHeight: 1.4 }}>Review and manage all identified guest clusters and photo groups.</div>
                            </div>
                        </motion.button>
                    )}
                    <motion.button
                        whileTap={isUploadLocked ? {} : { scale: 0.96 }}
                        whileHover={isUploadLocked ? {} : { y: -3 }}
                        onClick={isUploadLocked ? undefined : handleQuickUpload}
                        disabled={isUploadLocked}
                        title={isUploadLocked ? 'Uploads are locked while the event is processing or completed' : ''}
                        style={{
                            background: isUploadLocked ? '#F8FAFC' : '#FFF7ED',
                            border: 'none',
                            borderLeft: `6px solid ${isUploadLocked ? '#CBD5E1' : '#F97316'}`,
                            borderRadius: '16px', padding: '1.4rem', textAlign: 'left',
                            cursor: isUploadLocked ? 'not-allowed' : 'pointer',
                            display: 'flex', flexDirection: 'column', gap: '0.7rem',
                            minHeight: '150px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                            opacity: isUploadLocked ? 0.55 : 1,
                            position: 'relative', overflow: 'hidden'
                        }}
                    >
                        <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: isUploadLocked ? '#F1F5F9' : 'rgba(249,115,22,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <UploadCloud size={20} color={isUploadLocked ? '#94A3B8' : '#F97316'} />
                        </div>
                        <div style={{ marginTop: 'auto' }}>
                            <div style={{ fontSize: '1rem', fontWeight: '700', color: isUploadLocked ? '#94A3B8' : '#1E293B', marginBottom: '0.2rem' }}>Upload Photos</div>
                            <div style={{ fontSize: '0.76rem', color: '#94A3B8', lineHeight: 1.4 }}>
                                {isUploadLocked
                                    ? (trainingMetrics.event_status === 'processing' ? '🔒 Locked — AI processing in progress.' : '🔒 Locked — Event processing is complete.')
                                    : 'Add new photos to the event pool for AI processing.'}
                            </div>
                        </div>
                    </motion.button>
                    <motion.button
                        whileTap={isUploadLocked ? {} : { scale: 0.96 }}
                        whileHover={isUploadLocked ? {} : { y: -3 }}
                        onClick={isUploadLocked ? undefined : () => setShowShareModal(true)}
                        disabled={isUploadLocked}
                        title={isUploadLocked ? 'Invitations are locked while the event is processing or completed' : ''}
                        style={{
                            background: isUploadLocked ? '#F8FAFC' : '#FFF7ED',
                            border: 'none',
                            borderLeft: `6px solid ${isUploadLocked ? '#CBD5E1' : '#F97316'}`,
                            borderRadius: '16px', padding: '1.4rem', textAlign: 'left',
                            cursor: isUploadLocked ? 'not-allowed' : 'pointer',
                            display: 'flex', flexDirection: 'column', gap: '0.7rem',
                            minHeight: '150px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                            opacity: isUploadLocked ? 0.55 : 1,
                        }}
                    >
                        <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: isUploadLocked ? '#F1F5F9' : 'rgba(249,115,22,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Mail size={20} color={isUploadLocked ? '#94A3B8' : '#F97316'} />
                        </div>
                        <div style={{ marginTop: 'auto' }}>
                            <div style={{ fontSize: '1rem', fontWeight: '700', color: isUploadLocked ? '#94A3B8' : '#1E293B', marginBottom: '0.2rem' }}>Invite Guests</div>
                            <div style={{ fontSize: '0.76rem', color: '#94A3B8', lineHeight: 1.4 }}>
                                {isUploadLocked
                                    ? (trainingMetrics.event_status === 'processing' ? '🔒 Locked — AI processing in progress.' : '🔒 Locked — Event processing is complete.')
                                    : 'Send personalized registration links to your guest list.'}
                            </div>
                        </div>
                    </motion.button>
                    
                    {/* Add Assign Photographer Button Here */}
                    <motion.button
                        whileTap={{ scale: 0.96 }}
                        whileHover={{ y: -3 }}
                        onClick={() => { setShowStaffModal(true); fetchPhotographers(); }}
                        style={{
                            background: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            borderRadius: '16px', padding: '1.4rem', textAlign: 'left',
                            cursor: 'pointer',
                            display: 'flex', flexDirection: 'column', gap: '0.7rem',
                            minHeight: '150px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                        }}
                    >
                        <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <UserPlus size={20} color="#475569" />
                        </div>
                        <div style={{ marginTop: 'auto' }}>
                            <div style={{ fontSize: '1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.2rem' }}>Assign Photographer</div>
                            <div style={{ fontSize: '0.76rem', color: '#64748B', lineHeight: 1.4 }}>
                                Invite or assign photographers to upload photos to this event.
                            </div>
                        </div>
                    </motion.button>
                </div>

                {/* ROW 3 — GUEST REGISTRATION QR + EVENT INFO */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                    <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '1.1rem', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                        <span style={{ fontSize: '0.68rem', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '0.8rem' }}>Guest Registration</span>
                        <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginBottom: '0.6rem' }}>
                            {activeEvent && qrCodeUrl && <img src={qrCodeUrl} style={{ width: '120px', height: '120px', mixBlendMode: 'multiply' }} alt="QR" />}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#64748B', textAlign: 'center', width: '100%', marginBottom: '0.65rem' }}>Scan to register : <strong style={{ color: '#1E293B' }}>{activeEvent?.event_id || activeEvent?.id || '\u2014'}</strong></div>
                        <button onClick={() => { setSelectedEventForQR(activeEvent); setShowQRMaxModal(true); }} style={{ width: '100%', padding: '0.45rem', background: 'white', border: '1px solid #E2E8F0', borderRadius: '8px', color: '#1E293B', fontWeight: '600', cursor: 'pointer', fontSize: '0.8rem' }}>Expand</button>
                    </div>
                    <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                        <div style={{ background: '#FED7AA', padding: '1rem 1.25rem' }}>
                            <span style={{ fontSize: '1rem', fontWeight: '800', color: '#1E293B' }}>{activeEvent?.name || '\u2014'}</span>
                        </div>
                        <div style={{ padding: '1.25rem', display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                            {[
                                { lbl: 'DATE', val: activeEvent ? new Date(activeEvent.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '\u2014', Icon: Calendar },
                                { lbl: 'VENUE', val: activeEvent?.location || 'Unspecified', Icon: MapPin },
                                { lbl: 'EVENT ID', val: activeEvent?.event_id || activeEvent?.id || '\u2014', Icon: Key },
                            ].map(({ lbl, val, Icon }) => (
                                <div key={lbl}>
                                    <div style={{ fontSize: '0.65rem', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Icon size={11} />{lbl}</div>
                                    <div style={{ fontSize: '0.88rem', fontWeight: '700', color: '#1E293B' }}>{val}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* ROW 4 — GUEST UPLOADS + RECENT ACTIVITY */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', paddingBottom: '1rem' }}>
                    <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '1.25rem', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
                            <span style={{ fontWeight: '700', color: '#1E293B', fontSize: '0.92rem' }}>Guest Uploads</span>
                            <span style={{ fontSize: '0.72rem', fontWeight: '700', color: 'white', background: '#F97316', padding: '0.18rem 0.55rem', borderRadius: '100px' }}>{uploadHistory.filter(j => j.attendee_id).length} uploads</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '240px', overflowY: 'auto' }}>
                            {uploadHistory.filter(j => j.attendee_id).length > 0 ? uploadHistory.filter(j => j.attendee_id).slice(0, 8).map((job, i) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', padding: '0.65rem 0', borderBottom: '1px solid #F8FAFC' }}>
                                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#FFF7ED', border: '1.5px solid #FED7AA', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><User size={14} color="#F97316" /></div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: '0.86rem', fontWeight: '600', color: '#1E293B' }}>{job.attendee_name || job.attendee_email || 'Guest'}</div>
                                        <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>{job.photos_uploaded || 0} photos &middot; {formatActivityTime(job.created_at || job.started_at)}</div>
                                    </div>
                                    <CheckCircle size={15} color="#F97316" style={{ flexShrink: 0 }} />
                                </div>
                            )) : <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94A3B8', fontSize: '0.84rem' }}>No guest uploads yet.</div>}
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '1.25rem', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
                            <span style={{ fontWeight: '700', color: '#1E293B', fontSize: '0.92rem' }}>Recent Activity</span>
                            <button
                                onClick={() => {
                                    addToast('Full activity log available soon', 'info');
                                }}
                                style={{ fontSize: '0.73rem', fontWeight: '700', color: 'white', background: '#F97316', border: 'none', padding: '0.18rem 0.6rem', borderRadius: '100px', cursor: 'pointer' }}
                            >
                                View All
                            </button>
                        </div>
                        {isTraining && <div style={{ background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: '8px', padding: '0.5rem 0.8rem', marginBottom: '0.75rem', fontSize: '0.76rem', color: '#C2410C', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.45rem' }}><span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#F97316', display: 'inline-block' }} />Live feed &middot; updates in real-time</div>}
                        <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '240px', overflowY: 'auto' }}>
                            {/* LIVE UPLOAD STATUS */}
                            {isUploading && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', padding: '0.8rem', background: '#FEF2F2', border: '1px solid #FEE2E2', borderRadius: '12px', marginBottom: '0.75rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#FFF7ED', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            <UploadCloud size={16} color="#F97316" />
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: '0.86rem', fontWeight: '600', color: '#1E293B', display: 'flex', justifyContent: 'space-between' }}>
                                                <span>Uploading Photos...</span>
                                                <span style={{ fontSize: '0.8rem', color: '#F97316' }}>{Math.round(uploadProgress)}%</span>
                                            </div>
                                            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{uploadStats.uploadedFiles} of {uploadStats.totalFiles} files</div>
                                        </div>
                                    </div>
                                    <div style={{ height: '6px', background: '#FFEDD5', borderRadius: '3px', overflow: 'hidden' }}>
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${uploadProgress}%` }}
                                            transition={{ ease: "easeOut", duration: 0.3 }}
                                            style={{ height: '100%', background: '#F97316', borderRadius: '3px' }}
                                        />
                                    </div>
                                </div>
                            )}

                            {uploadHistory.length > 0 ? uploadHistory.slice(0, 10).map((job, i) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', padding: '0.65rem 0', borderBottom: '1px solid #F8FAFC' }}>
                                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><User size={13} color="#94A3B8" /></div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: '0.86rem', fontWeight: '600', color: '#1E293B' }}>{job.attendee_id ? `${job.attendee_name || 'Guest'} uploaded ${job.photos_uploaded || 0} photos` : `${job.folder_name || 'Upload'} \u2014 ${job.photos_uploaded || 0} photos`}</div>
                                        <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>{formatActivityTime(job.created_at || job.started_at)}</div>
                                    </div>
                                </div>
                            )) : <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94A3B8', fontSize: '0.84rem' }}>No recent activity.</div>}
                        </div>
                    </div>
                </div>
            </div>

            {/* QR Maximized Modal - standalone outside AnimatePresence */}
            {showQRMaxModal && activeEvent && (
                <div
                    style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15,23,42,0.8)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', padding: '1.5rem' }}
                    onClick={() => setShowQRMaxModal(false)}
                >
                    <div
                        style={{ background: 'white', borderRadius: '20px', padding: '2rem', width: '100%', maxWidth: '420px', boxShadow: '0 30px 60px rgba(0,0,0,0.4)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}
                        onClick={e => e.stopPropagation()}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                            <div>
                                <div style={{ fontSize: '1.15rem', fontWeight: '800', color: '#1E293B' }}>Guest Registration QR</div>
                                <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginTop: '2px' }}>{activeEvent.name}</div>
                            </div>
                            <button onClick={() => setShowQRMaxModal(false)} style={{ background: '#F1F5F9', border: 'none', cursor: 'pointer', color: '#64748B', padding: '0.5rem', borderRadius: '8px', display: 'flex', lineHeight: 1 }}>
                                <X size={18} />
                            </button>
                        </div>
                        <div style={{ background: '#F8FAFC', padding: '1.25rem', borderRadius: '14px', border: '2px dashed #E2E8F0', width: '100%', display: 'flex', justifyContent: 'center' }}>
                            <img
                                src={
                                    qrCodeUrl || `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(`${window.location.origin}/attendee-registration?eventId=${activeEvent.id}`)}`
                                }
                                alt="Event QR Code"
                                style={{ width: '100%', maxWidth: '280px', height: 'auto', display: 'block' }}
                            />
                        </div>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '0.85rem', color: '#64748B' }}>Scan to register for this event</div>
                            <div style={{ fontSize: '1.1rem', fontWeight: '800', color: '#F97316', marginTop: '4px', letterSpacing: '0.05em' }}>
                                {activeEvent?.event_id || activeEvent?.event_uuid || activeEvent?.id || '—'}
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.75rem', width: '100%' }}>
                            <button
                                onClick={() => {
                                    const url = qrCodeUrl || `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(`${window.location.origin}/attendee-registration?eventId=${activeEvent.id}`)}`;
                                    const link = document.createElement('a');
                                    link.href = url;
                                    link.download = `${activeEvent?.name?.replace(/[^a-z0-9]/gi, '_') || 'Event'}_Registration_QR.png`;
                                    link.target = '_blank';
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                }}
                                style={{ flex: 1, padding: '0.7rem', background: '#FFF7ED', border: '1px solid #FFEDD5', borderRadius: '10px', color: '#EA580C', fontWeight: '700', cursor: 'pointer', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', transition: 'all 0.2s' }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#FFEDD5'}
                                onMouseLeave={(e) => e.currentTarget.style.background = '#FFF7ED'}
                            >
                                <Download size={16} /> Download
                            </button>
                            <button
                                onClick={() => setShowQRMaxModal(false)}
                                style={{ flex: 1, padding: '0.7rem', background: '#F1F5F9', border: 'none', borderRadius: '10px', color: '#475569', fontWeight: '600', cursor: 'pointer', fontSize: '0.9rem', transition: 'background 0.2s' }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#E2E8F0'}
                                onMouseLeave={(e) => e.currentTarget.style.background = '#F1F5F9'}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modals */}
            <AnimatePresence>

                {showShareModal && (
                    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }} onClick={() => setShowShareModal(false)}>
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            style={{
                                width: '95%',
                                maxWidth: '540px',
                                padding: '3rem',
                                background: 'white',
                                borderRadius: '24px',
                                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                                position: 'relative'
                            }}
                            onClick={e => e.stopPropagation()}
                        >
                            <button
                                onClick={() => setShowShareModal(false)}
                                style={{
                                    position: 'absolute',
                                    top: '1.5rem',
                                    right: '1.5rem',
                                    background: '#F8FAFC',
                                    border: 'none',
                                    color: '#64748B',
                                    cursor: 'pointer',
                                    padding: '0.5rem',
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    zIndex: 10
                                }}
                            >
                                <X size={20} />
                            </button>

                            <h2 style={{ fontSize: '1.75rem', color: '#1E293B', fontWeight: '800', marginBottom: '1.5rem', textAlign: 'center' }}>Share & Invite</h2>
                            {activeEvent && (
                                <div style={{ textAlign: 'center' }}>
                                    {/* Social Icons Row (Step 1957 Redesign) */}
                                    <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '2rem' }}>
                                        {[
                                            { id: 'instagram', icon: Instagram, onClick: () => { addToast('Instagram sharing: Link copied!', 'success'); navigator.clipboard.writeText(`${window.location.origin}/attendee-registration?eventId=${activeEvent.id}`); } },
                                            { id: 'whatsapp', icon: Smartphone, onClick: () => window.open(`https://wa.me/?text=${encodeURIComponent(`Join our event: ${activeEvent.name} ${window.location.origin}/attendee-registration?eventId=${activeEvent.id}`)}`, '_blank') },
                                            { id: 'facebook', icon: Globe, onClick: () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${window.location.origin}/attendee-registration?eventId=${activeEvent.id}`)}`, '_blank') },
                                            { id: 'link', icon: Share2, onClick: async () => { await navigator.clipboard.writeText(`${window.location.origin}/attendee-registration?eventId=${activeEvent.id}`); addToast('Link copied to clipboard!', 'success'); } },
                                            { id: 'mail', icon: Mail, onClick: () => window.open(`mailto:?subject=${encodeURIComponent(activeEvent.name)}&body=${encodeURIComponent(`Join our event: ${window.location.origin}/attendee-registration?eventId=${activeEvent.id}`)}`) }
                                        ].map((social) => (
                                            <motion.button
                                                key={social.id}
                                                whileHover={{ scale: 1.1, translateY: -2 }}
                                                whileTap={{ scale: 0.9 }}
                                                onClick={social.onClick}
                                                style={{
                                                    width: '44px',
                                                    height: '44px',
                                                    borderRadius: '50%',
                                                    backgroundColor: '#F97316',
                                                    color: 'white',
                                                    border: 'none',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    cursor: 'pointer',
                                                    boxShadow: '0 4px 6px -1px rgba(249, 115, 22, 0.2)',
                                                    transition: 'all 0.2s'
                                                }}
                                            >
                                                {React.createElement(social.icon, { size: 20, strokeWidth: 2.5 })}
                                            </motion.button>
                                        ))}
                                    </div>

                                    <div style={{ background: '#F8FAFC', padding: '1.5rem', borderRadius: '12px', display: 'inline-block', marginBottom: '1.5rem', border: '1px dashed #E2E8F0' }}>
                                        <div style={{ flexShrink: 0, width: '140px', height: '140px', background: 'white', padding: '0.5rem', borderRadius: '12px', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                                            <img
                                                src={qrCodeUrl || `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(`${window.location.origin}/attendee-registration?eventId=${activeEvent.id}`)}`}
                                                alt="QR Code"
                                                style={{ width: '100%', height: '100%' }}
                                            />
                                        </div>
                                    </div>
                                    <p style={{ color: '#64748B', fontSize: '0.85rem', lineHeight: 1.5, marginBottom: '1.5rem' }}>
                                        Scanning1 this QR code will take guests directly to the secure registration page.
                                    </p>

                                    <div style={{ marginTop: '2rem', borderTop: '1px solid #E2E8F0', paddingTop: '1.5rem', textAlign: 'left' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                            <h3 style={{ fontSize: '1rem', fontWeight: '700', color: '#1E293B', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                                                <Mail size={16} /> Send via Email
                                            </h3>
                                            <span style={{
                                                fontSize: '0.8rem',
                                                fontWeight: '700',
                                                color: (stats.guests + (inviteEmails.split(',').filter(e => e.trim()).length)) > (parseInt(activeEvent.event_size?.split('-')[1]) || 300) ? '#EF4444' : '#64748B',
                                                backgroundColor: '#F1F5F9',
                                                padding: '0.2rem 0.6rem',
                                                borderRadius: '100px'
                                            }}>
                                                {stats.guests + (inviteEmails.split(',').filter(e => e.trim()).length)} / {parseInt(activeEvent.event_size?.split('-')[1]) || 300} capacity
                                            </span>
                                        </div>
                                        <textarea
                                            placeholder="Enter email addresses (comma separated)..."
                                            value={inviteEmails}
                                            onChange={(e) => {
                                                setInviteEmails(e.target.value);
                                                if (inviteErrors.length > 0) setInviteErrors([]);
                                            }}
                                            style={{
                                                width: '100%', padding: '0.75rem', borderRadius: '8px',
                                                border: '1px solid #E2E8F0', fontSize: '0.9rem', minHeight: '80px',
                                                fontFamily: 'inherit', marginBottom: '0.5rem', outline: 'none',
                                                background: '#F8FAFC'
                                            }}
                                        />
                                        <p style={{ fontSize: '0.8rem', color: '#F97316', fontWeight: '600', marginBottom: '1rem', marginTop: '-0.25rem' }}>
                                            Note: Emails must be comma-separated. Do not use spaces, colons, or other delimiters.
                                        </p>

                                        {inviteErrors.length > 0 && (
                                            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#FEF2F2', border: '1px solid #FEE2E2', borderRadius: '12px', maxHeight: '150px', overflowY: 'auto' }}>
                                                <p style={{ color: '#EF4444', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem' }}>Please fix the following errors:</p>
                                                <ul style={{ margin: 0, paddingLeft: '1.2rem', color: '#B91C1C', fontSize: '0.8rem', lineHeight: '1.5' }}>
                                                    {inviteErrors.map((err, idx) => (
                                                        <li key={idx}><strong>{err.email}</strong>: {err.error}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                        <button
                                            onClick={async () => {
                                                if (!activeEvent) return;

                                                const capacity = parseInt(activeEvent.event_size?.split('-')[1]) || 300;
                                                const currentGuests = stats.guests || 0;
                                                const newEmails = inviteEmails.split(',').filter(e => e.trim());

                                                if (currentGuests + newEmails.length > capacity) {
                                                    setInviteErrors([{ email: 'Limit Exceeded', error: `You have ${capacity - currentGuests} slots remaining. Adding ${newEmails.length} more exceeds the limit.` }]);
                                                    return;
                                                }

                                                const { isValid, errors } = validateEmailList(inviteEmails);
                                                if (!isValid) {
                                                    setInviteErrors(errors);
                                                    return;
                                                }
                                                setInviteErrors([]);

                                                setIsSendingInvites(true);
                                                try {
                                                    const result = await authAPI.sendInvitations(inviteEmails, activeEvent.id);

                                                    if (result.status === 'success') {
                                                        addToast('Invitations sent successfully.', 'success');
                                                        setInviteEmails('');
                                                        setShowShareModal(false);
                                                    } else {
                                                        addToast(result.message || 'Failed to send invitations.', 'error');
                                                    }
                                                } catch (err) {
                                                    console.error(err);
                                                    addToast('Failed to send invitations.', 'error');
                                                } finally {
                                                    setIsSendingInvites(false);
                                                }
                                            }}
                                            disabled={isSendingInvites || !inviteEmails.trim()}
                                            style={{
                                                width: '100%', padding: '0.85rem', borderRadius: '10px', border: 'none',
                                                background: '#F97316', color: 'white', fontWeight: '700', fontSize: '0.95rem',
                                                cursor: (isSendingInvites || !inviteEmails.trim()) ? 'not-allowed' : 'pointer',
                                                opacity: (isSendingInvites || !inviteEmails.trim()) ? 0.6 : 1,
                                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                                                transition: 'all 0.2s', boxShadow: '0 4px 6px -1px rgba(249,115,22,0.3)'
                                            }}
                                        >
                                            {isSendingInvites ? 'Sending...' : 'Send Invitations'}
                                        </button>
                                    </div>
                                    <button onClick={() => { setShowShareModal(false); setInviteErrors([]); }} style={{
                                        marginTop: '1.5rem',
                                        width: '100%',
                                        padding: '0.75rem',
                                        background: '#FEF2F2',
                                        border: '1px solid #FEE2E2',
                                        borderRadius: '8px',
                                        color: '#EF4444',
                                        fontWeight: '700',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s'
                                    }}>
                                        Close
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    </div>
                )}
                {showStaffModal && (<div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }} onClick={() => setShowStaffModal(false)}>
                    <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ width: '90%', maxWidth: '600px', padding: '0', background: 'white', borderRadius: '16px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', overflow: 'hidden', display: 'flex', flexDirection: 'column', maxHeight: '85vh' }} onClick={e => e.stopPropagation()} >

                        {/* Modal Header */}
                        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC' }}>
                            <div>
                                <h2 style={{ fontSize: '1.1rem', color: '#1E293B', margin: 0, fontWeight: '700' }}>Manage Team</h2>
                                <p style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '0.2rem' }}>{activeEvent?.name}</p>
                            </div>
                            <button onClick={() => setShowStaffModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}><XCircle size={20} /></button>
                        </div>

                        {/* Tabs */}
                        <div style={{ display: 'flex', borderBottom: '1px solid #E2E8F0' }}>
                            <button onClick={() => setActiveStaffTab('assigned')} style={{ flex: 1, padding: '1rem', background: activeStaffTab === 'assigned' ? 'white' : '#F8FAFC', border: 'none', borderBottom: activeStaffTab === 'assigned' ? '2px solid #6366F1' : 'none', color: activeStaffTab === 'assigned' ? '#6366F1' : '#64748B', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s' }}>Assigned ({assignedPhotographers.length})</button>
                            <button onClick={() => setActiveStaffTab('available')} style={{ flex: 1, padding: '1rem', background: activeStaffTab === 'available' ? 'white' : '#F8FAFC', border: 'none', borderBottom: activeStaffTab === 'available' ? '2px solid #6366F1' : 'none', color: activeStaffTab === 'available' ? '#6366F1' : '#64748B', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s' }}>Add Existing</button>
                            <button onClick={() => setActiveStaffTab('create')} style={{ flex: 1, padding: '1rem', background: activeStaffTab === 'create' ? 'white' : '#F8FAFC', border: 'none', borderBottom: activeStaffTab === 'create' ? '2px solid #6366F1' : 'none', color: activeStaffTab === 'create' ? '#6366F1' : '#64748B', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s' }}>Create New</button>
                        </div>

                        {/* Content Area */}
                        <div style={{ padding: '1.5rem', overflowY: 'auto' }}>
                            {loadingStaff ? (
                                <div style={{ textAlign: 'center', padding: '3rem', color: '#94A3B8' }}>
                                    <div className="spinner" style={{ width: '24px', height: '24px', border: '3px solid #E2E8F0', borderTopColor: '#6366F1', borderRadius: '50%', margin: '0 auto 1rem' }}></div>
                                    Loading staff data...
                                </div>
                            ) : (
                                <>
                                    {/* 1. ASSIGNED TAB */}
                                    {activeStaffTab === 'assigned' && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                            {assignedPhotographers.length > 0 ? (
                                                assignedPhotographers.map(p => (
                                                    <div key={p.id} style={{ padding: '1rem', background: 'white', border: '1px solid #E2E8F0', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', transition: 'border-color 0.2s' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6366F1', fontWeight: '600' }}>
                                                                {p.full_name ? p.full_name[0].toUpperCase() : 'P'}
                                                            </div>
                                                            <div>
                                                                <div style={{ fontWeight: '600', color: '#1E293B', fontSize: '0.95rem' }}>{p.full_name || p.username}</div>
                                                                <div style={{ fontSize: '0.8rem', color: '#64748B' }}>{p.email}</div>
                                                            </div>
                                                        </div>
                                                        <button
                                                            onClick={() => handleRemovePhotographer(p.id)}
                                                            style={{ padding: '0.5rem', color: '#EF4444', background: '#FEF2F2', border: 'none', borderRadius: '8px', cursor: 'pointer', transition: 'background 0.2s' }}
                                                            title="Remove from event"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                ))
                                            ) : (
                                                <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#F8FAFC', borderRadius: '12px', border: '1px dashed #E2E8F0' }}>
                                                    <Users size={48} color="#CBD5E1" style={{ marginBottom: '1rem' }} />
                                                    <p style={{ color: '#64748B', fontWeight: '500' }}>No photographers assigned yet.</p>
                                                    <button onClick={() => setActiveStaffTab('available')} style={{ marginTop: '1rem', color: '#6366F1', background: 'none', border: 'none', fontWeight: '600', cursor: 'pointer' }}>Add one now</button>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* 2. AVAILABLE TAB */}
                                    {activeStaffTab === 'available' && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                            {availablePhotographers.length > 0 ? (
                                                availablePhotographers.map(p => (
                                                    <div key={p.id} style={{ padding: '1rem', border: '1px solid #E2E8F0', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'white' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', fontWeight: '600' }}>
                                                                {p.full_name ? p.full_name[0].toUpperCase() : 'U'}
                                                            </div>
                                                            <div>
                                                                <div style={{ fontWeight: '600', color: '#334155', fontSize: '0.95rem' }}>{p.full_name || p.username}</div>
                                                                <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>{p.email}</div>
                                                            </div>
                                                        </div>
                                                        <button
                                                            onClick={() => handleAssignPhotographer(p.id)}
                                                            style={{ background: 'white', border: '1px solid #E2E8F0', color: '#1E293B', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
                                                        >
                                                            <Plus size={16} /> Assign
                                                        </button>
                                                    </div>
                                                ))
                                            ) : (
                                                <div style={{ textAlign: 'center', padding: '3rem', background: '#F8FAFC', borderRadius: '12px', border: '1px dashed #E2E8F0' }}>
                                                    <p style={{ color: '#94A3B8' }}>No other photographers found.</p>
                                                    <button onClick={() => setActiveStaffTab('create')} style={{ marginTop: '0.5rem', color: '#6366F1', fontWeight: '600', background: 'none', border: 'none', cursor: 'pointer' }}>Create a new account</button>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* 3. CREATE TAB */}
                                    {activeStaffTab === 'create' && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                            <div style={{ background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: '8px', padding: '1rem', fontSize: '0.85rem', color: '#9A3412', display: 'flex', gap: '0.75rem' }}>
                                                <UserPlus size={18} style={{ flexShrink: 0 }} />
                                                This will create a new user account with the "Photographer" role and automatically assign them to this event.
                                            </div>

                                            <div>
                                                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#475569', marginBottom: '0.5rem' }}>Full Name</label>
                                                <div style={{ position: 'relative' }}>
                                                    <User size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94A3B8' }} />
                                                    <input
                                                        type="text"
                                                        placeholder="e.g. Jane Doe"
                                                        value={newPhotographerData.name}
                                                        onChange={e => setNewPhotographerData({ ...newPhotographerData, name: e.target.value })}
                                                        style={{ width: '100%', padding: '0.75rem 0.75rem 0.75rem 2.5rem', border: '1px solid #E2E8F0', borderRadius: '8px', outline: 'none' }}
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#475569', marginBottom: '0.5rem' }}>Email Address</label>
                                                <div style={{ position: 'relative' }}>
                                                    <Mail size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94A3B8' }} />
                                                    <input
                                                        type="email"
                                                        placeholder="photographer@example.com"
                                                        value={newPhotographerData.email}
                                                        onChange={e => setNewPhotographerData({ ...newPhotographerData, email: e.target.value })}
                                                        style={{ width: '100%', padding: '0.75rem 0.75rem 0.75rem 2.5rem', border: '1px solid #E2E8F0', borderRadius: '8px', outline: 'none' }}
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#475569', marginBottom: '0.5rem' }}>Password</label>
                                                <div style={{ position: 'relative' }}>
                                                    <Key size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94A3B8' }} />
                                                    <input
                                                        type="password"
                                                        placeholder="••••••••"
                                                        value={newPhotographerData.password}
                                                        onChange={e => setNewPhotographerData({ ...newPhotographerData, password: e.target.value })}
                                                        style={{ width: '100%', padding: '0.75rem 0.75rem 0.75rem 2.5rem', border: '1px solid #E2E8F0', borderRadius: '8px', outline: 'none' }}
                                                    />
                                                </div>
                                            </div>

                                            <button
                                                onClick={handleCreatePhotographer}
                                                disabled={isCreatingPhotographer}
                                                style={{
                                                    marginTop: '1rem',
                                                    padding: '0.85rem',
                                                    background: isCreatingPhotographer ? '#94A3B8' : '#6366F1',
                                                    color: 'white',
                                                    border: 'none',
                                                    borderRadius: '8px',
                                                    fontWeight: '600',
                                                    cursor: isCreatingPhotographer ? 'wait' : 'pointer',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                                                    boxShadow: '0 4px 6px -1px rgba(99, 102, 241, 0.2)'
                                                }}
                                            >
                                                {isCreatingPhotographer ? 'Creating...' : 'Create & Assign Photographer'}
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </motion.div>
                </div>)}
                {showSettingsModal && (<div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }} onClick={() => setShowSettingsModal(false)}> <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ width: '90%', maxWidth: '450px', padding: '0', background: 'white', borderRadius: '16px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', overflow: 'hidden' }} onClick={e => e.stopPropagation()} > <div style={{ padding: '1.5rem', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}> <h2 style={{ fontSize: '1.1rem', color: '#1E293B', margin: 0, fontWeight: '700' }}>Event Settings</h2> <button onClick={() => setShowSettingsModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}><XCircle size={20} /></button> </div> <div style={{ padding: '1.5rem' }}> <label style={{ display: 'block', marginBottom: '0.5rem', color: '#475569', fontSize: '0.9rem', fontWeight: '600' }}>Organization / Host Name</label> <input type="text" value={settings.organizationName} onChange={e => setSettings({ ...settings, organizationName: e.target.value })} className="saas-input" style={{ width: '100%', padding: '0.75rem', background: 'white', border: '1px solid #E2E8F0', borderRadius: '8px', color: '#1E293B', marginBottom: '1.5rem', outline: 'none' }} placeholder="e.g. Acme Corp" /> <button onClick={handleSaveSettings} style={{ width: '100%', padding: '0.75rem', background: '#6366F1', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '600', cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(99, 102, 241, 0.2)' }}> {isSavingSettings ? 'Saving...' : 'Save Changes'} </button> </div> </motion.div> </div>)}

                {/* View Attendees Modal */}
                {showAttendeesModal && (
                    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }} onClick={() => setShowAttendeesModal(false)}>
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            style={{ width: '90%', maxWidth: '550px', padding: '0', background: 'white', borderRadius: '16px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', overflow: 'hidden', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}
                            onClick={e => e.stopPropagation()}
                        >
                            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Users size={18} color="#6366F1" />
                                    </div>
                                    <div>
                                        <h2 style={{ fontSize: '1.1rem', color: '#1E293B', margin: 0, fontWeight: '700' }}>Registered Attendees</h2>
                                        <p style={{ fontSize: '0.8rem', color: '#64748B', margin: 0 }}>{attendeesList.length} total</p>
                                    </div>
                                </div>
                                <button onClick={() => setShowAttendeesModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: '0.25rem' }}><X size={20} /></button>
                            </div>
                            <div style={{ overflowY: 'auto', flex: 1 }}>
                                {loadingAttendees ? (
                                    <div style={{ padding: '3rem', textAlign: 'center', color: '#64748B' }}>
                                        <div style={{ width: '32px', height: '32px', border: '3px solid #E2E8F0', borderTopColor: '#6366F1', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 1rem' }} />
                                        Loading attendees...
                                    </div>
                                ) : attendeesList.length === 0 ? (
                                    <div style={{ padding: '3rem', textAlign: 'center', color: '#94A3B8' }}>
                                        <Users size={40} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
                                        <p style={{ fontSize: '0.95rem', fontWeight: '500' }}>No attendees registered yet.</p>
                                        <p style={{ fontSize: '0.8rem' }}>Share the QR code to let guests register.</p>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                        {attendeesList.map((attendee, i) => (
                                            <div key={attendee.id || i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.85rem 1.5rem', borderBottom: '1px solid #F1F5F9', transition: 'background 0.15s' }}
                                                onMouseOver={(e) => { e.currentTarget.style.background = '#F8FAFC'; }}
                                                onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; }}
                                            >
                                                <div style={{
                                                    width: '38px', height: '38px', borderRadius: '50%', flexShrink: 0,
                                                    background: `hsl(${(attendee.name || '').charCodeAt(0) * 7 % 360}, 60%, 92%)`,
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    fontWeight: '700', fontSize: '0.85rem',
                                                    color: `hsl(${(attendee.name || '').charCodeAt(0) * 7 % 360}, 50%, 40%)`
                                                }}>
                                                    {(attendee.name || '?').charAt(0).toUpperCase()}
                                                </div>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ fontSize: '0.9rem', fontWeight: '600', color: '#1E293B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                        {attendee.name || 'Unknown'}
                                                    </div>
                                                    <div style={{ fontSize: '0.8rem', color: '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                        {attendee.email || '—'}
                                                    </div>
                                                </div>
                                                {attendee.phone && (
                                                    <span style={{ fontSize: '0.75rem', color: '#94A3B8', flexShrink: 0 }}>{attendee.phone}</span>
                                                )}
                                                {attendee.created_at && (
                                                    <span style={{ fontSize: '0.7rem', color: '#CBD5E1', flexShrink: 0, whiteSpace: 'nowrap' }}>
                                                        {new Date(attendee.created_at).toLocaleDateString()}
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <ConfirmationModal
                isOpen={confirmationModal.isOpen}
                onClose={closeConfirmationModal}
                onConfirm={confirmationModal.onConfirm}
                title={confirmationModal.title}
                message={confirmationModal.message}
                type={confirmationModal.type}
                confirmText={confirmationModal.confirmText}
                isLoading={isConfirmProcessing}
            />
        </div>
    );
};

const dashboardStyles = `
.dashboard-main-grid {
    display: grid;
    grid-template-columns: 1fr 340px;
    gap: 2rem;
    align-items: start;
}
.dashboard-sidebar {
    position: sticky;
    top: 1rem;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
}
.dashboard-metrics-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1.5rem;
}
@media (max-width: 1280px) {
    .dashboard-main-grid {
        grid-template-columns: 1fr 300px;
        gap: 1.5rem;
    }
}
@media (max-width: 1024px) {
    .dashboard-main-grid {
        grid-template-columns: 1fr;
    }
    .dashboard-sidebar {
        position: static;
    }
    .dashboard-metrics-grid {
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    }
}
`;

// Inject styles
const styleSheet = document.createElement("style");
styleSheet.innerText = dashboardStyles;
document.head.appendChild(styleSheet);

export default OrganizerDashboard;
