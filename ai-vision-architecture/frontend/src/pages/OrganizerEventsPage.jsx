import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
    Calendar, MapPin, Plus, ChevronRight,
    Image as ImageIcon, Users, Home, Settings,
    Search, Filter, UserPlus, MoreHorizontal, LayoutGrid, List, Trash2, Clock, X
} from 'lucide-react';
import '../landing.css';
import { organizerAPI, eventAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { getEventCover } from '../utils/eventConstants';
import ConfirmationModal from '../components/ui/ConfirmationModal';

const OrganizerEventsPage = () => {
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [loading, setLoading] = useState(true);
    const [events, setEvents] = useState([]);
    const [viewMode, setViewMode] = useState('grid'); // grid, list
    const [filterStatus, setFilterStatus] = useState('all'); // all, active, completed
    const [hoverFilter, setHoverFilter] = useState(null);

    // Modal State
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [eventToDelete, setEventToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        const loadEvents = async () => {
            try {
                // Get user from localStorage
                const userStr = localStorage.getItem('organizer_user');
                if (!userStr) {
                    // User not logged in, redirect to login
                    addToast('Please log in to view your events', 'error');
                    navigate('/organizer/login');
                    return;
                }

                const user = JSON.parse(userStr);
                if (!user.id) {
                    addToast('Invalid session. Please log in again.', 'error');
                    navigate('/organizer/login');
                    return;
                }

                // Fetch real events from API
                const result = await organizerAPI.getEvents(user.id);

                if (result && result.status === 'success' && result.events) {
                    // Map backend fields to frontend expected format
                    const mappedEvents = result.events.map((event, idx) => ({
                        id: event.id,
                        event_id: event.event_id,
                        name: event.name,
                        date: event.date,
                        location: event.location,
                        status: event.status || 'active',
                        total_photos: event.photo_count || 0,
                        processed_photos: event.face_count || 0, // faces detected = processed
                        attendees: event.attendee_count || 0,
                        cover_image: event.cover_image || getEventCover(event.id, event.name)
                    }));
                    setEvents(mappedEvents);
                } else {
                    setEvents([]);
                }
                setLoading(false);
            } catch (err) {
                setLoading(false);
            }
        };

        loadEvents();
    }, []);

    const initiateDeleteEvent = (e, event) => {
        e.stopPropagation();
        setEventToDelete(event);
        setIsDeleteModalOpen(true);
    };

    const confirmDeleteEvent = async () => {
        if (!eventToDelete) return;

        setIsDeleting(true);
        try {
            await eventAPI.delete(eventToDelete.id);
            setEvents(events.filter(event => event.id !== eventToDelete.id));
            addToast('Event deleted successfully', 'success');
            setIsDeleteModalOpen(false);
            setEventToDelete(null);
        } catch (err) {
            console.error("Failed to delete event:", err);
            addToast('Failed to delete event', 'error');
        } finally {
            setIsDeleting(false);
        }
    };

    const cancelDeleteEvent = () => {
        setIsDeleteModalOpen(false);
        setEventToDelete(null);
    };

    const filteredEvents = events.filter(event => {
        if (filterStatus === 'all') return true;
        return event.status?.toLowerCase() === filterStatus;
    });

    return (
        <div style={{
            height: '100vh',
            width: '100%',
            backgroundColor: '#FFFFFF',
            color: '#1E293B',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            fontFamily: '"Inter", -apple-system, system-ui, sans-serif',
            position: 'relative'
        }}>
            <style>{`
                @media (max-width: 768px) {
                    .oe-top-header { padding: 1rem 1.25rem !important; }
                    .oe-content-pad { padding: 1rem 1rem 1.5rem !important; }
                    .oe-filter-header { flex-direction: column !important; align-items: flex-start !important; gap: 1rem !important; margin-bottom: 1.5rem !important; padding: 1rem !important; }
                    .oe-filter-left { flex-direction: column !important; align-items: flex-start !important; gap: 0.75rem !important; }
                    .oe-action-btns { width: 100% !important; justify-content: flex-start !important; flex-wrap: wrap !important; }
                    .oe-stats-bar { flex-wrap: wrap !important; gap: 1.5rem !important; padding: 1rem !important; margin-bottom: 1.5rem !important; }
                    .oe-grid { grid-template-columns: 1fr !important; }
                }
                @media (max-width: 480px) {
                    .oe-action-btns button { flex: 1 !important; justify-content: center !important; }
                }
            `}</style>
            {/* Top Most Header with Logo and Home */}
            <header className="oe-top-header" style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                padding: '1.5rem 2.5rem',
                backgroundColor: 'white',
                zIndex: 20,
                gap: '12px'
            }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    {/* logo removed */}
                </div>
                <motion.button
                    onClick={() => {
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
                    }}
                    whileTap={{ scale: 0.92 }}
                    whileHover={{ scale: 1.04 }}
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
                </motion.button>
                <motion.button
                    onClick={() => {
                        localStorage.removeItem('organizer_user');
                        navigate('/');
                    }}
                    whileTap={{ scale: 0.92 }}
                    whileHover={{ scale: 1.04 }}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        backgroundColor: '#F1F5F9',
                        color: '#475569',
                        padding: '0.6rem 1.25rem',
                        borderRadius: '10px',
                        border: 'none',
                        fontWeight: '700',
                        fontSize: '0.9rem',
                        cursor: 'pointer'
                    }}
                >
                    <X size={18} /> Logout
                </motion.button>
            </header>
            <div className="oe-content-pad" style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                padding: '1.5rem 2.5rem 2.5rem',
                overflowY: 'auto',
                maxWidth: '100%',
                position: 'relative',
                zIndex: 1
            }}>

                {/* 1. Filter bar Header Card */}
                <header className="oe-filter-header" style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '2rem',
                    marginBottom: '3rem',
                    backgroundColor: 'white',
                    padding: '1.25rem 2rem',
                    borderRadius: '16px',
                    border: '1px solid #FED7AA',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.04)'
                }}>
                    <div className="oe-filter-left" style={{ display: 'flex', alignItems: 'center', gap: '2.5rem' }}>
                        <div>
                            <h1 style={{
                                fontSize: '1.5rem',
                                fontWeight: '800',
                                color: '#1E293B',
                                lineHeight: 1.2,
                                margin: 0
                            }}>
                                My Events
                            </h1>
                            <p style={{ color: '#64748B', fontSize: '0.9rem', margin: '4px 0 0 0', fontWeight: '500' }}>
                                {events.length} Total • {events.filter(e => e.status === 'active').length} Active
                            </p>
                        </div>

                        {/* Status Filter Tabs (Pills) */}
                        <div style={{
                            display: 'flex',
                            borderRadius: '10px',
                            border: '1.5px solid #F97316',
                            padding: '3px',
                            gap: '2px'
                        }}>
                            {['all', 'active', 'completed'].map((status) => (
                                <motion.button
                                    key={status}
                                    onClick={() => setFilterStatus(status)}
                                    whileTap={{ scale: 0.88 }}
                                    style={{
                                        padding: '6px 18px',
                                        borderRadius: '7px',
                                        border: 'none',
                                        backgroundColor: filterStatus === status ? '#F97316' : 'transparent',
                                        color: filterStatus === status ? 'white' : '#F97316',
                                        fontWeight: '700',
                                        fontSize: '0.85rem',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                                        textTransform: 'capitalize'
                                    }}
                                >
                                    {status}
                                </motion.button>
                            ))}
                        </div>
                    </div>

                    <div className="oe-action-btns" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                        <motion.button
                            onClick={() => navigate('/organizer/add-photographer')}
                            whileTap={{ scale: 0.92 }}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '0.5rem',
                                padding: '0.75rem 1.75rem',
                                backgroundColor: 'white',
                                border: '1.5px solid #F97316',
                                borderRadius: '100px',
                                color: '#F97316',
                                fontWeight: '700',
                                fontSize: '0.9rem',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                            onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#FFF7ED'; }}
                            onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'white'; }}
                        >
                            <UserPlus size={18} />
                            <span>Add Photographer</span>
                        </motion.button>
                        <motion.button
                            onClick={() => navigate('/create')}
                            whileTap={{ scale: 0.92 }}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '0.5rem',
                                padding: '0.75rem 1.75rem',
                                backgroundColor: '#F97316',
                                border: 'none',
                                borderRadius: '100px',
                                color: 'white',
                                fontWeight: '700',
                                fontSize: '0.9rem',
                                cursor: 'pointer',
                                boxShadow: '0 10px 15px -3px rgba(249, 115, 22, 0.3)',
                                transition: 'all 0.2s'
                            }}
                            onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#EA580C'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                            onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#F97316'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                            <Plus size={20} />
                            <span>New Event</span>
                        </motion.button>
                    </div>
                </header>

                {/* Conditional Stats Bar for Active Tab */}
                {filterStatus === 'active' && (
                    <div className="oe-stats-bar" style={{
                        display: 'flex',
                        backgroundColor: 'white',
                        padding: '1.25rem 2rem',
                        borderRadius: '16px',
                        border: '1px solid #FED7AA',
                        marginBottom: '3rem',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.04)',
                        alignItems: 'center',
                        gap: '4rem'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                            <div style={{
                                width: '48px',
                                height: '48px',
                                borderRadius: '50%',
                                backgroundColor: 'white',
                                border: '1.5px solid #1E293B',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#1E293B'
                            }}>
                                <Clock size={24} />
                            </div>
                            <div>
                                <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1E293B', lineHeight: 1 }}>
                                    {events.filter(e => e.status === 'active').length}
                                </div>
                                <div style={{ fontSize: '0.85rem', fontWeight: '700', color: '#64748B', marginTop: '4px' }}>
                                    Active Event
                                </div>
                            </div>
                        </div>

                        <div style={{ height: '40px', width: '1px', backgroundColor: '#E2E8F0' }} />

                        <div>
                            <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1E293B', lineHeight: 1 }}>
                                {events.filter(e => e.status === 'active').reduce((acc, curr) => acc + (curr.total_photos || 0), 0)}
                            </div>
                            <div style={{ fontSize: '0.85rem', fontWeight: '700', color: '#64748B', marginTop: '4px' }}>
                                Photos Collected
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. Responsive Grid */}
                <div className="oe-grid" style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                    gap: '1.25rem',
                    paddingBottom: '2rem'
                }}>
                    {/* Create New Card */}
                    <motion.div
                        onClick={() => navigate('/create')}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, ease: 'easeOut' }}
                        whileHover={{ y: -4, boxShadow: '0 12px 20px -5px rgba(249, 115, 22, 0.1)' }}
                        whileTap={{ scale: 0.96 }}
                        style={{
                            border: '1.5px solid #FED7AA',
                            borderRadius: '16px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            minHeight: '280px',
                            transition: 'border-color 0.3s ease',
                            backgroundColor: 'white',
                            position: 'relative'
                        }}
                    >
                        <div style={{
                            width: '44px', height: '44px',
                            borderRadius: '50%',
                            backgroundColor: '#FFF7ED',
                            border: '1.5px solid #FED7AA',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            marginBottom: '1.25rem',
                            color: '#F97316'
                        }}>
                            <Plus size={24} strokeWidth={2.5} />
                        </div>
                        <span style={{ fontWeight: '700', color: '#1E293B', fontSize: '1.05rem' }}>Create Event</span>
                        <span style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '0.4rem' }}>Start A New Collection</span>
                    </motion.div>

                    <AnimatePresence>
                        {filteredEvents.map((event) => (
                            <motion.div
                                key={event.id}
                                layout
                                initial={{ opacity: 0, y: 20, scale: 0.97 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{ duration: 0.35, ease: 'easeOut' }}
                                whileHover={{ y: -4 }}
                                whileTap={{ scale: 0.97 }}
                                onClick={() => navigate(`/organizer/event/${event.id}/dashboard`)}
                                style={{
                                    backgroundColor: 'white',
                                    borderRadius: '16px',
                                    overflow: 'hidden',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    border: '1px solid #FED7AA',
                                    transition: 'border-color 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s',
                                    height: '100%',
                                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
                                }}
                                onMouseOver={(e) => { e.currentTarget.style.borderColor = '#F97316'; e.currentTarget.style.boxShadow = '0 12px 20px -5px rgba(249, 115, 22, 0.08)'; }}
                                onMouseOut={(e) => { e.currentTarget.style.borderColor = '#FED7AA'; e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.05)'; }}
                            >
                                <div style={{ height: '160px', position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
                                    <img
                                        src={event?.cover_image || getEventCover(event?.id, event?.name)}
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&q=80';
                                        }}
                                        alt={event?.name}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                    <div style={{
                                        position: 'absolute', top: '0.75rem', left: '0.75rem',
                                        backgroundColor: event.status === 'active' ? '#FF5C00' : '#D9F99D', // Light Lime
                                        padding: '4px 10px', borderRadius: '4px',
                                        fontSize: '0.7rem', fontWeight: '800', color: event.status === 'active' ? 'white' : '#365314',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>
                                        {event.status === 'active' ? 'ACTIVE' : 'COMPLETED'}
                                    </div>
                                    <button
                                        onClick={(e) => initiateDeleteEvent(e, event)}
                                        style={{
                                            position: 'absolute', top: '0.75rem', right: '0.75rem',
                                            backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                            padding: '8px', borderRadius: '8px',
                                            border: 'none',
                                            cursor: 'pointer',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            transition: 'all 0.2s',
                                            color: '#F97316',
                                            zIndex: 10,
                                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                        }}
                                        onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#FEE2E2'; e.currentTarget.style.color = '#EF4444'; }}
                                        onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.95)'; e.currentTarget.style.color = '#F97316'; }}
                                    >
                                        <Trash2 size={16} strokeWidth={2.5} />
                                    </button>
                                </div>

                                <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                                        <h3 style={{
                                            margin: 0,
                                            fontSize: '1.1rem',
                                            fontWeight: '800',
                                            color: '#1E293B',
                                            lineHeight: 1.3
                                        }}>
                                            {event.name}
                                        </h3>
                                    </div>

                                    <div style={{ color: '#64748B', fontSize: '0.85rem', fontWeight: '500', marginBottom: '1rem' }}>
                                        {event.date}
                                    </div>

                                    <div style={{
                                        marginTop: 'auto',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '1rem'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            <div style={{ color: '#F97316', opacity: 0.8 }}><ImageIcon size={16} /></div>
                                            <span style={{ fontWeight: '800', color: '#1E293B', fontSize: '0.9rem' }}>{event.total_photos}</span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            <div style={{ color: '#F97316', opacity: 0.8 }}><Users size={16} /></div>
                                            <span style={{ fontWeight: '800', color: '#1E293B', fontSize: '0.9rem' }}>{event.attendees}</span>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
                {/* Confirmation Modal */}
                <ConfirmationModal
                    isOpen={isDeleteModalOpen}
                    onClose={cancelDeleteEvent}
                    onConfirm={confirmDeleteEvent}
                    title="Delete Event"
                    message={`Are you sure you want to delete "${eventToDelete?.name}"? This action cannot be undone and will delete all photos and data associated with this event.`}
                    type="danger"
                    confirmText="Delete Event"
                    isLoading={isDeleting}
                />
            </div>
</div>
    );
};

export default OrganizerEventsPage;
