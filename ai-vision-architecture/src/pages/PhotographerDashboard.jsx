import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
    Upload, Camera, Calendar, MapPin,
    ChevronRight, CheckCircle, Search, LogOut,
    Layout, Image as ImageIcon, HardDrive, UploadCloud,
    FolderOpen, X
} from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import AILoader from '../components/ui/AILoader';
import { eventAPI, photoAPI, photographerAPI } from '../services/api';

// --- Reusable Components ---

const StatCard = ({ label, value, icon: Icon, delay = 0, color = '#38bdf8' }) => (
    <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay }}
        className="cyber-card"
        style={{
            padding: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
            position: 'relative',
            background: `linear-gradient(145deg, rgba(15, 23, 42, 0.6) 0%, rgba(${parseInt(color.slice(1, 3), 16)}, ${parseInt(color.slice(3, 5), 16)}, ${parseInt(color.slice(5, 7), 16)}, 0.05) 100%)`,
            border: `1px solid ${color}33`,
            boxShadow: `0 10px 30px -10px rgba(0,0,0,0.5), 0 0 20px -5px ${color}1a`
        }}
    >
        <div className="cyber-corner-tr" style={{ background: color, scale: '0.6', opacity: 0.5 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
                padding: '0.6rem',
                background: `${color}1a`,
                border: `1px solid ${color}4d`,
                borderRadius: '8px',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
                <Icon size={18} style={{ color: color }} />
            </div>
            <div style={{ fontSize: '0.7rem', color: color, fontFamily: 'Space Mono, monospace', fontWeight: '900', letterSpacing: '0.05em' }}>
                {label.toUpperCase()}
            </div>
        </div>
        <div style={{
            fontSize: '2rem',
            fontWeight: '900',
            color: '#fff',
            fontFamily: 'Space Mono, monospace',
            textShadow: `0 0 20px ${color}4d`
        }}>
            {value}
        </div>
    </motion.div>
);

const AssignmentCard = ({ event, onSelect, index, color = '#38bdf8' }) => {
    const navigate = useNavigate();

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => navigate(`/photographer/event/${event.id}`)}
            className="cyber-card"
            style={{
                cursor: 'pointer',
                padding: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '2rem',
                position: 'relative',
                marginBottom: '0.5rem',
                background: `linear-gradient(145deg, rgba(15, 23, 42, 0.4) 0%, rgba(${parseInt(color.slice(1, 3), 16)}, ${parseInt(color.slice(3, 5), 16)}, ${parseInt(color.slice(5, 7), 16)}, 0.02) 100%)`,
                border: `1px solid ${color}22`
            }}
        >
            <div className="neural-aura" style={{ background: `radial-gradient(circle at center, ${color}1a 0%, transparent 70%)` }} />
            <div className="cyber-corner-tr" style={{ background: color, opacity: 0.3 }} />
            <div className="cyber-corner-bl" style={{ background: color, opacity: 0.3 }} />

            {/* Left: Tactical Info */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flex: 1 }}>
                <div style={{ position: 'relative' }}>
                    <div style={{
                        width: '56px', height: '56px',
                        background: 'rgba(15, 23, 42, 0.8)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        border: `1px solid ${color}4d`,
                        boxShadow: `inset 0 0 15px ${color}1a`
                    }}>
                        <Camera size={24} style={{ color: color }} />
                    </div>
                    {event.status === 'active' && <div className="cyber-status-pulse" style={{ position: 'absolute', top: '-4px', right: '-4px', background: color }} />}
                </div>

                <div>
                    <div style={{ fontSize: '0.6rem', color: color, fontFamily: 'Space Mono, monospace', marginBottom: '0.25rem', fontWeight: '900' }}>
                        EVENT // {String(event.id).slice(0, 8).toUpperCase()}
                    </div>
                    <h3 style={{ fontSize: '1.4rem', fontWeight: '900', color: '#fff', fontFamily: 'Space Mono, monospace', letterSpacing: '-0.02em' }}>
                        {(event.name || 'UNTITLED').toUpperCase()}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginTop: '0.5rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', fontFamily: 'Space Mono, monospace' }}>
                            <MapPin size={12} style={{ color: color }} /> {(event.location || 'REMOTE').toUpperCase()}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', fontFamily: 'Space Mono, monospace' }}>
                            <Calendar size={12} style={{ color: color }} /> {event.date || 'PENDING'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Right: Telemetry Stats */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '3rem' }}>
                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.6rem', color: color, fontFamily: 'Space Mono, monospace', letterSpacing: '0.1em', fontWeight: '900' }}>PHOTOS</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: '900', color: '#fff', fontFamily: 'Space Mono, monospace' }}>{String(event.photo_count || 0).padStart(4, '0')}</div>
                </div>

                <div style={{
                    padding: '0.5rem 1rem',
                    border: `1px solid ${color}`,
                    color: color,
                    background: `${color}1a`,
                    fontSize: '0.7rem',
                    fontWeight: '900',
                    fontFamily: 'Space Mono, monospace',
                    letterSpacing: '0.2em'
                }}>
                    {(event.status || 'ACTIVE').toUpperCase()}
                </div>

                <div style={{ borderLeft: '1px solid rgba(255, 255, 255, 0.1)', paddingLeft: '1.5rem' }}>
                    <button style={{
                        background: 'transparent', border: '1px solid rgba(255,255,255,0.2)',
                        color: '#fff', padding: '0.5rem', borderRadius: '4px',
                        cursor: 'pointer'
                    }}>
                        <ChevronRight size={18} />
                    </button>
                </div>
            </div>
        </motion.div>
    );
};

// --- Main Layout ---

const PhotographerDashboard = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    // Stats
    const [stats, setStats] = useState({
        assignments: 0,
        uploads: 0,
        storage: '0 GB'
    });

    // Upload State
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const fileInputRef = useRef(null);

    useEffect(() => {
        const storedUser = localStorage.getItem('photographer_user') || localStorage.getItem('organizer_user');
        if (storedUser) {
            const parsedUser = JSON.parse(storedUser);
            setUser(parsedUser);
        } else {
            navigate('/photographer/login');
        }
    }, [navigate]);

    useEffect(() => {
        if (user?.id) {
            loadEvents();
        }
    }, [user]);

    const loadEvents = async () => {
        if (!user?.id) return;
        try {
            const result = await photographerAPI.getAssignedEvents(user.id);
            if (result.status === 'success' || result.events) {
                const loadedEvents = result.events || [];
                setEvents(loadedEvents);

                // Calculate simple stats
                const totalPhotos = loadedEvents.reduce((acc, e) => acc + (e.photo_count || 0), 0);
                const storageEst = (totalPhotos * 3.5 / 1024).toFixed(2); // Avg 3.5MB per photo

                setStats({
                    assignments: loadedEvents.length,
                    uploads: totalPhotos,
                    storage: `${storageEst} GB`
                });
            }
        } catch (error) {
            console.error("Failed to load events", error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('photographer_user');
        navigate('/photographer/login');
    };

    const handleFileSelect = async (e) => {
        const files = e.target.files;
        if (!files?.length || !selectedEvent) return;

        setIsUploading(true);
        setUploadProgress(0);

        try {
            const photographerId = user?.id || '1';
            const folderName = `media_${selectedEvent.id}_${photographerId}_${Date.now()}`;

            await photoAPI.uploadFolder(
                files,
                folderName,
                selectedEvent.id,
                photographerId,
                (percent) => setUploadProgress(percent)
            );

            alert(`Successfully synced ${files.length} assets to cloud.`);
            loadEvents(); // Refresh counts

        } catch (error) {
            console.error('Upload error:', error);
            alert("Upload failed: " + error.message);
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const filteredEvents = events.filter(e =>
        e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.location?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return (
            <div className="landing-page">
                <HeroBackground />
                <AILoader active={true} text="INITIALIZING" subtext="Fetching assignments..." />
            </div>
        );
    }

    return (
        <div className="landing-page" style={{ overflowX: 'hidden' }}>
            <HeroBackground />

            <div className="container" style={{ position: 'relative', zIndex: 10, padding: '2rem', maxWidth: '1400px' }}>

                {/* Tactical Header */}
                <header style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    marginBottom: '4rem', paddingBottom: '1.5rem',
                    borderBottom: '1px solid rgba(56, 189, 248, 0.2)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>

                        <div>
                            <h1 style={{ fontSize: '2.5rem', fontWeight: '900', color: '#fff', letterSpacing: '-0.04em', margin: 0 }}>
                                PHOTOGRAPHER <span style={{ color: '#38bdf8' }}>{(user?.full_name || 'DASHBOARD').toUpperCase().split(' ').pop()}</span>
                            </h1>
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                        <div style={{ textAlign: 'right' }}>
                            {/* Removed Connection Status */}
                        </div>
                        <button
                            onClick={handleLogout}
                            className="cyber-card"
                            style={{
                                padding: '0.75rem 1.25rem',
                                border: '1px solid rgba(255,255,255,0.1)',
                                background: 'transparent',
                                color: '#fff',
                                fontFamily: 'Space Mono, monospace',
                                fontSize: '0.75rem',
                                fontWeight: '700',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px'
                            }}
                        >
                            <LogOut size={16} /> SIGN OUT
                        </button>
                    </div>
                </header>

                {/* Top Action Bar: Search */}
                <div style={{ marginBottom: '3rem' }}>
                    <div style={{ position: 'relative', maxWidth: '800px', margin: '0 auto' }}>
                        <Search size={20} style={{ position: 'absolute', left: '1.5rem', top: '50%', transform: 'translateY(-50%)', color: '#38bdf8' }} />
                        <input
                            type="text"
                            placeholder="SEARCH ASSIGNED EVENTS..."
                            className="cyber-card"
                            style={{
                                width: '100%',
                                paddingLeft: '4rem',
                                height: '64px',
                                fontSize: '1rem',
                                background: 'rgba(56, 189, 248, 0.05)',
                                border: '1px solid rgba(56, 189, 248, 0.3)',
                                color: '#fff',
                                fontFamily: 'Space Mono, monospace',
                                borderRadius: '4px',
                                boxShadow: '0 0 30px rgba(56, 189, 248, 0.05)',
                                textOverflow: 'ellipsis',
                                overflow: 'hidden'
                            }}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <div className="cyber-corner-tr" style={{ scale: '0.8' }} />
                        <div className="cyber-corner-bl" style={{ scale: '0.8' }} />
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '3rem' }}>

                    {/* Left Column: Stats & Operations Monitor */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <div style={{ color: '#38bdf8', fontSize: '0.7rem', fontFamily: 'Space Mono, monospace', borderBottom: '1px solid rgba(56, 189, 248, 0.1)', paddingBottom: '0.5rem' }}>
                            01 // OVERVIEW
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                            <StatCard label="Active Events" value={stats.assignments} icon={Layout} delay={0.1} />
                            <StatCard label="Uploaded Photos" value={stats.uploads} icon={ImageIcon} delay={0.2} />
                            <StatCard label="Cloud Storage" value={stats.storage} icon={HardDrive} delay={0.3} />
                        </div>
                    </div>

                    {/* Right Column: Operation Nodes */}
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.5rem', borderBottom: '1px solid rgba(56, 189, 248, 0.1)', paddingBottom: '0.5rem' }}>
                            <div style={{ color: '#38bdf8', fontSize: '0.7rem', fontFamily: 'Space Mono, monospace' }}>
                                03 // ASSIGNMENTS
                            </div>
                            <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', fontFamily: 'Space Mono, monospace' }}>
                                SHOWING {filteredEvents.length} SECTOR(S)
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <AnimatePresence mode="popLayout">
                                {filteredEvents.map((event, index) => {
                                    const colors = ['#10b981', '#f59e0b', '#8b5cf6', '#0ea5e9'];
                                    const themeColor = colors[index % colors.length];
                                    return (
                                        <AssignmentCard
                                            key={event.id}
                                            event={event}
                                            index={index}
                                            onSelect={setSelectedEvent}
                                            color={themeColor}
                                        />
                                    );
                                })}
                            </AnimatePresence>
                        </div>

                        {filteredEvents.length === 0 && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                style={{
                                    textAlign: 'center', padding: '5rem', color: '#38bdf8',
                                    border: '1px dashed rgba(56, 189, 248, 0.2)',
                                    fontFamily: 'Space Mono, monospace', fontSize: '0.9rem'
                                }}
                            >
                                <X size={48} style={{ display: 'block', margin: '0 auto 1.5rem', opacity: 0.5 }} />
                                NO_ACTIVE_OPERATIONS_FOUND
                            </motion.div>
                        )}
                    </div>
                </div>
            </div>

            {/* Upload Slider Panel - Modal like overlay */}
            <AnimatePresence>
                {selectedEvent && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => !isUploading && setSelectedEvent(null)}
                            style={{
                                position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.8)',
                                backdropFilter: 'blur(10px)', zIndex: 40
                            }}
                        />
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 30, stiffness: 200 }}
                            className="cyber-card"
                            style={{
                                position: 'fixed', top: '1rem', right: '1rem', bottom: '1rem',
                                width: '100%', maxWidth: '500px',
                                background: 'rgba(15, 23, 42, 0.95)',
                                backdropFilter: 'blur(20px)',
                                border: '1px solid rgba(56, 189, 248, 0.2)',
                                padding: '2.5rem',
                                zIndex: 50,
                                boxShadow: '-20px 0 60px rgba(0,0,0,0.8)',
                                display: 'flex', flexDirection: 'column'
                            }}
                        >
                            <div className="cyber-corner-bl" />

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '3rem' }}>
                                <div>
                                    <div style={{ fontSize: '0.7rem', color: '#38bdf8', fontFamily: 'Space Mono, monospace', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>
                                        SYNC // UPLOAD PHOTOS
                                    </div>
                                    <h2 style={{ fontSize: '2rem', fontWeight: '900', color: '#fff', fontFamily: 'Space Mono, monospace', margin: 0 }}>
                                        {(selectedEvent.name || 'UNTITLED_MISSION').toUpperCase()}
                                    </h2>
                                </div>
                                <button
                                    onClick={() => setSelectedEvent(null)}
                                    className="cyber-card"
                                    disabled={isUploading}
                                    style={{
                                        padding: '0.75rem',
                                        background: 'transparent',
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        color: '#fff',
                                        cursor: 'pointer',
                                        opacity: isUploading ? 0.5 : 1
                                    }}
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                                {/* Event Metrics */}
                                <div className="cyber-card" style={{ padding: '1.5rem', background: 'rgba(56, 189, 248, 0.02)', border: '1px solid rgba(56, 189, 248, 0.1)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                                        <MapPin size={16} style={{ color: '#38bdf8' }} />
                                        <span style={{ fontSize: '0.9rem', color: '#fff', fontFamily: 'Space Mono, monospace' }}>{(selectedEvent.location || 'REMOTE').toUpperCase()}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <HardDrive size={16} style={{ color: '#38bdf8' }} />
                                        <span style={{ fontSize: '0.9rem', color: '#fff', fontFamily: 'Space Mono, monospace' }}>TOTAL PHOTOS: {selectedEvent.photo_count || 0}</span>
                                    </div>
                                </div>

                                {/* Upload Terminal */}
                                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                                    {!isUploading ? (
                                        <div
                                            className="cyber-card"
                                            onClick={() => fileInputRef.current?.click()}
                                            style={{
                                                flex: 1,
                                                border: '2px dashed rgba(56, 189, 248, 0.2)',
                                                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                                                background: 'rgba(56, 189, 248, 0.05)',
                                                cursor: 'pointer',
                                                transition: 'all 0.3s ease',
                                                textAlign: 'center',
                                                padding: '2rem',
                                                position: 'relative'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.borderColor = '#38bdf8'}
                                            onMouseLeave={(e) => e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.2)'}
                                        >
                                            <div style={{
                                                width: '80px', height: '80px',
                                                background: 'rgba(15, 23, 42, 0.8)',
                                                border: '1px solid #38bdf8',
                                                marginBottom: '2rem',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                boxShadow: '0 0 30px rgba(56, 189, 248, 0.2)'
                                            }}>
                                                <UploadCloud size={40} style={{ color: '#38bdf8' }} />
                                            </div>
                                            <h3 style={{ fontSize: '1.25rem', color: '#fff', fontFamily: 'Space Mono, monospace', marginBottom: '0.75rem' }}>DRAG & DROP PHOTOS</h3>
                                            <p style={{ color: 'rgba(255,255,255,0.5)', maxWidth: '300px', fontSize: '0.8rem', fontFamily: 'Space Mono, monospace', lineHeight: '1.6' }}>
                                                Select photos to start the secure upload. <br />
                                                <span style={{ color: '#38bdf8', opacity: 0.8 }}>READY FOR UPLOAD</span>
                                            </p>
                                        </div>
                                    ) : (
                                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                                            <div className="cyber-status-pulse" style={{ width: '80px', height: '80px', background: '#38bdf8', marginBottom: '2.5rem' }} />
                                            <h3 style={{ fontSize: '1.5rem', color: '#fff', fontFamily: 'Space Mono, monospace', marginBottom: '0.5rem' }}>SYNCING...</h3>
                                            <div style={{ fontFamily: 'Space Mono, monospace', color: '#38bdf8', fontSize: '1.25rem', fontWeight: '900' }}>{uploadProgress}% COMPLETE</div>

                                            <div style={{ width: '100%', height: '4px', background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.2)', marginTop: '3rem', overflow: 'hidden' }}>
                                                <motion.div
                                                    style={{ height: '100%', background: '#38bdf8', boxShadow: '0 0 20px #38bdf8' }}
                                                    animate={{ width: `${uploadProgress}%` }}
                                                />
                                            </div>
                                            <div style={{ marginTop: '1rem', fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)', fontFamily: 'Space Mono, monospace', letterSpacing: '0.1em' }}>
                                                PLEASE DO NOT CLOSE THIS WINDOW UNTIL COMPLETE
                                            </div>
                                        </div>
                                    )}
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        multiple
                                        accept="image/*"
                                        style={{ display: 'none' }}
                                        onChange={handleFileSelect}
                                    />
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

export default PhotographerDashboard;
