import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
    Calendar, MapPin, Plus, ChevronRight, Lock,
    Image as ImageIcon, Users, Home, Settings,
    Search, Filter, UserPlus, MoreHorizontal, LayoutGrid, List, Trash2, Clock, DollarSign, CircleDot, User, Mail, X, Eye, EyeOff
} from 'lucide-react';
import '../landing.css';
import { organizerAPI, eventAPI, transactionAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { getFinalEventCover } from '../utils/eventConstants';
import ConfirmationModal from '../components/ui/ConfirmationModal';
import { validateEmail, validateEmailList } from '../utils/validation';


// --- Constants ---
// Test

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

const AdminDashboard = () => {
    const navigate = useNavigate();
    const { addToast } = useToast();
    const userStr = localStorage.getItem('organizer_user');
    const user = userStr ? JSON.parse(userStr) : null;
    const [loading, setLoading] = useState(true);
    const [events, setEvents] = useState([]);
    const [viewMode, setViewMode] = useState('grid'); // grid, list
    const [filterStatus, setFilterStatus] = useState('all'); // all, active, completed
    const [hoverFilter, setHoverFilter] = useState(null);

    // Transaction State
    const [showTransactionsModal, setShowTransactionsModal] = useState(false);
    const [transactions, setTransactions] = useState([]);
    const [loadingTransactions, setLoadingTransactions] = useState(false);

    const fetchTransactions = async () => {
        setLoadingTransactions(true);
        try {
            const result = await transactionAPI.getAll();
            if (result.status === 'success') {
                setTransactions(result.transactions || []);
            } else {
                addToast('Failed to load transactions.', 'error');
            }
        } catch (error) {
            console.error("Failed to load transactions", error);
            addToast('Error fetching transactions.', 'error');
        } finally {
            setLoadingTransactions(false);
        }
    };

    // Modal State
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [eventToDelete, setEventToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // View Organizers State
    const [showOrganizersModal, setShowOrganizersModal] = useState(false);
    const [organizers, setOrganizers] = useState([]);
    const [loadingOrganizers, setLoadingOrganizers] = useState(false);

    const fetchOrganizers = async () => {
        setLoadingOrganizers(true);
        try {
            const result = await organizerAPI.getAllOrganizers();
            if (result.status === 'success') {
                setOrganizers(result.organizers || []);
            } else {
                addToast('Failed to load organizers.', 'error');
            }
        } catch (error) {
            console.error("Failed to load organizers", error);
            addToast('Error fetching organizers.', 'error');
        } finally {
            setLoadingOrganizers(false);
        }
    };

    // View Photographers State
    const [showPhotographersModal, setShowPhotographersModal] = useState(false);
    const [photographers, setPhotographers] = useState([]);
    const [loadingPhotographers, setLoadingPhotographers] = useState(false);

    const fetchPhotographers = async () => {
        setLoadingPhotographers(true);
        try {
            const result = await organizerAPI.getPhotographers();
            if (result.status === 'success') {
                setPhotographers(result.photographers || []);
            } else {
                addToast('Failed to load photographers.', 'error');
            }
        } catch (error) {
            console.error("Failed to load photographers", error);
            addToast('Error fetching photographers.', 'error');
        } finally {
            setLoadingPhotographers(false);
        }
    };

    const handleDeletePhotographer = async (photographerId, name) => {
        if (!window.confirm(`Are you sure you want to permanently delete photographer "${name}"?`)) return;
        try {
            await organizerAPI.deletePhotographer(photographerId);
            addToast('Photographer deleted successfully', 'success');
            setPhotographers(prev => prev.filter(p => p.id !== photographerId));
        } catch (error) {
            console.error('Failed to delete photographer', error);
            addToast('Failed to delete photographer', 'error');
        }
    };

    // Add Organizer State
    const [showAddOrganizerModal, setShowAddOrganizerModal] = useState(false);
    const [isAddingOrganizer, setIsAddingOrganizer] = useState(false);
    const [newOrganizer, setNewOrganizer] = useState({ name: '', organization: '', email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);

    const handleCreateOrganizer = async (e) => {
        e.preventDefault();
        setIsAddingOrganizer(true);
        try {
            const data = {
                ...newOrganizer,
                role: 'organizer'
            };
            await organizerAPI.register(data);
            addToast('Organizer created successfully!', 'success');
            setShowAddOrganizerModal(false);
            setNewOrganizer({ name: '', organization: '', email: '', password: '' });
        } catch (error) {
            console.error('Failed to create organizer', error);
            addToast(error.message || 'Failed to create organizer', 'error');
        } finally {
            setIsAddingOrganizer(false);
        }
    };
    useEffect(() => {
        const loadEvents = async () => {
            try {
                // Get user from localStorage
                const localUserStr = localStorage.getItem('organizer_user');
                if (!localUserStr) {
                    // User not logged in, redirect to login
                    addToast('Please log in to view your events', 'error');
                    navigate('/organizer/login');
                    return;
                }

                const localUser = JSON.parse(localUserStr);
                if (!localUser.id) {
                    addToast('Invalid session. Please log in again.', 'error');
                    navigate('/organizer/login');
                    return;
                }

                // Fetch real events from API
                const result = await organizerAPI.getEvents(localUser.id);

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
                        cover_image: getFinalEventCover(event)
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
            minHeight: 'calc(100vh - 100px)',
            width: '100%',
            backgroundColor: '#FFFFFF',
            color: '#1E293B',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: '"Inter", -apple-system, system-ui, sans-serif',
            position: 'relative'
        }}>
            <style>{`
                html, body, #root {
                    background: #ffffff !important;
                }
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
                justifyContent: 'flex-end', // Moves Home to the right to clear space for the global Back button
                alignItems: 'center',
                height: '64px',
                padding: '0 2.5rem',
                backgroundColor: 'white',
                borderBottom: '1px solid #E2E8F0',
                zIndex: 20
            }}>
                {/* <div style={{ display: 'flex', alignItems: 'center' }}>
                    <img
                        src="/images/logo.png"
                        alt="Logo"
                        style={{
                            height: '45px',
                            width: 'auto',
                            objectFit: 'contain'
                        }}
                    />
                </div> */}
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
                        <div style={{ display: 'flex', borderRadius: '10px', border: '1.5px solid #F97316', padding: '3px', gap: '2px' }}>
                            {['all', 'active', 'completed'].map((status) => (
                                <motion.button
                                    key={status}
                                    onClick={() => setFilterStatus(status)}
                                    whileTap={{ scale: 0.88 }}
                                    style={{ padding: '6px 18px', borderRadius: '7px', border: 'none', backgroundColor: filterStatus === status ? '#F97316' : 'transparent', color: filterStatus === status ? 'white' : '#F97316', fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)', textTransform: 'capitalize' }}
                                >
                                    {status}
                                </motion.button>
                            ))}
                        </div>
                    </div> {/* Close oe-filter-left */}

                    {/* Action Buttons */}
                    <div className="oe-action-btns" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        {(user?.username === 'superadmin' || user?.email === 'superadmin@emc.com') && (
                            <>
                                <motion.button onClick={() => { setShowOrganizersModal(true); fetchOrganizers(); }} whileTap={{ scale: 0.92 }} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.75rem', backgroundColor: '#F1F5F9', border: '1.5px solid #E2E8F0', borderRadius: '100px', color: '#475569', fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#E2E8F0'; }} onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#F1F5F9'; }}>
                                    <Users size={18} /><span>View Organizers</span>
                                </motion.button>
                                <motion.button onClick={() => { setShowPhotographersModal(true); fetchPhotographers(); }} whileTap={{ scale: 0.92 }} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.75rem', backgroundColor: '#F1F5F9', border: '1.5px solid #E2E8F0', borderRadius: '100px', color: '#475569', fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#E2E8F0'; }} onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#F1F5F9'; }}>
                                    <Users size={18} /><span>View Photographers</span>
                                </motion.button>
                                <motion.button onClick={() => setShowAddOrganizerModal(true)} whileTap={{ scale: 0.92 }} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.75rem', backgroundColor: 'white', border: '1.5px solid #F97316', borderRadius: '100px', color: '#F97316', fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#FFF7ED'; }} onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'white'; }}>
                                    <UserPlus size={18} /><span>Add Organizer</span>
                                </motion.button>
                                <motion.button onClick={() => navigate('/organizer/add-photographer')} whileTap={{ scale: 0.92 }} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.75rem', backgroundColor: 'white', border: '1.5px solid #F97316', borderRadius: '100px', color: '#F97316', fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#FFF7ED'; }} onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'white'; }}>
                                    <UserPlus size={18} /><span>Add Photographer</span>
                                </motion.button>
                                <motion.button onClick={() => navigate('/create')} whileTap={{ scale: 0.92 }} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.75rem', backgroundColor: '#F97316', border: 'none', borderRadius: '100px', color: 'white', fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer', boxShadow: '0 10px 15px -3px rgba(249, 115, 22, 0.3)', transition: 'all 0.2s' }} onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#EA580C'; e.currentTarget.style.transform = 'translateY(-1px)'; }} onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#F97316'; e.currentTarget.style.transform = 'translateY(0)'; }}>
                                    <Plus size={20} /><span>New Event</span>
                                </motion.button>
                                <motion.button onClick={() => navigate('/organizer/payment')} whileTap={{ scale: 0.92 }} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.75rem', backgroundColor: 'white', border: '1.5px solid #F97316', borderRadius: '100px', color: '#F97316', fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#FFF7ED'; }} onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'white'; }}>
                                    <Plus size={18} /><span>Record Transaction</span>
                                </motion.button>
                                <motion.button onClick={() => { setShowTransactionsModal(true); fetchTransactions(); }} whileTap={{ scale: 0.92 }} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.75rem', backgroundColor: '#10B981', border: 'none', borderRadius: '100px', color: 'white', fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer', boxShadow: '0 10px 15px -3px rgba(16, 185, 129, 0.3)', transition: 'all 0.2s' }} onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#059669'; }} onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#10B981'; }}>
                                    <DollarSign size={20} /><span>Transactions</span>
                                </motion.button>
                            </>
                        )}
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
                                                    src={getFinalEventCover(event)}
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

                            {/* Add Organizer Modal */}
                            <AnimatePresence>
                                {showAddOrganizerModal && (
                                    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowAddOrganizerModal(false)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(4px)' }} />
                                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} style={{ backgroundColor: 'white', borderRadius: '24px', padding: '2.5rem', width: '90%', maxWidth: '500px', position: 'relative', zIndex: 101, boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
                                            <button onClick={() => setShowAddOrganizerModal(false)} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}><X size={24} /></button>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
                                                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#FFF7ED', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F97316' }}>
                                                    <UserPlus size={24} />
                                                </div>
                                                <div>
                                                    <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1E293B', margin: 0 }}>Add Organizer</h2>
                                                    <p style={{ color: '#64748B', fontSize: '0.9rem', margin: '4px 0 0' }}>Create a new organizational account.</p>
                                                </div>
                                            </div>
                                            <form onSubmit={handleCreateOrganizer} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', color: '#475569', marginBottom: '0.5rem' }}>Full Name</label>
                                                    <div style={{ position: 'relative' }}>
                                                        <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}><User size={18} /></div>
                                                        <input type="text" value={newOrganizer.name} onChange={(e) => setNewOrganizer({ ...newOrganizer, name: e.target.value })} required placeholder="Enter full name" style={{ width: '100%', padding: '0.875rem 1rem 0.875rem 2.8rem', borderRadius: '12px', border: '1.5px solid #E2E8F0', fontSize: '1rem', transition: 'all 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#F97316'} onBlur={(e) => e.target.style.borderColor = '#E2E8F0'} />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', color: '#475569', marginBottom: '0.5rem' }}>Organization Name</label>
                                                    <div style={{ position: 'relative' }}>
                                                        <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}><Home size={18} /></div>
                                                        <input type="text" value={newOrganizer.organization} onChange={(e) => setNewOrganizer({ ...newOrganizer, organization: e.target.value })} required placeholder="Enter organization name" style={{ width: '100%', padding: '0.875rem 1rem 0.875rem 2.8rem', borderRadius: '12px', border: '1.5px solid #E2E8F0', fontSize: '1rem', transition: 'all 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#F97316'} onBlur={(e) => e.target.style.borderColor = '#E2E8F0'} />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', color: '#475569', marginBottom: '0.5rem' }}>Email Address</label>
                                                    <div style={{ position: 'relative' }}>
                                                        <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}><Mail size={18} /></div>
                                                        <input type="email" value={newOrganizer.email} onChange={(e) => setNewOrganizer({ ...newOrganizer, email: e.target.value })} required placeholder="organizer@example.com" style={{ width: '100%', padding: '0.875rem 1rem 0.875rem 2.8rem', borderRadius: '12px', border: '1.5px solid #E2E8F0', fontSize: '1rem', transition: 'all 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#F97316'} onBlur={(e) => e.target.style.borderColor = '#E2E8F0'} />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', color: '#475569', marginBottom: '0.5rem' }}>Password</label>
                                                    <div style={{ position: 'relative' }}>
                                                        <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}><Lock size={18} /></div>
                                                        <input type={showPassword ? "text" : "password"} value={newOrganizer.password} onChange={(e) => setNewOrganizer({ ...newOrganizer, password: e.target.value })} required placeholder="Create a strong password" style={{ width: '100%', padding: '0.875rem 3rem 0.875rem 2.8rem', borderRadius: '12px', border: '1.5px solid #E2E8F0', fontSize: '1rem', transition: 'all 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#F97316'} onBlur={(e) => e.target.style.borderColor = '#E2E8F0'} />
                                                        <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                                        </button>
                                                    </div>
                                                </div>
                                                <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
                                                    <button type="button" onClick={() => setShowAddOrganizerModal(false)} style={{ flex: 1, padding: '0.875rem', backgroundColor: '#F1F5F9', color: '#475569', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '1rem', cursor: 'pointer', transition: 'background 0.2s' }} onMouseOver={(e) => e.target.style.backgroundColor = '#E2E8F0'} onMouseOut={(e) => e.target.style.backgroundColor = '#F1F5F9'}>Cancel</button>
                                                    <button type="submit" disabled={isAddingOrganizer} style={{ flex: 1, padding: '0.875rem', backgroundColor: '#F97316', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '1rem', cursor: isAddingOrganizer ? 'not-allowed' : 'pointer', opacity: isAddingOrganizer ? 0.7 : 1, transition: 'background 0.2s', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                                                        {isAddingOrganizer ? <div style={{ width: '20px', height: '20px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }} /> : 'Create Organizer'}
                                                    </button>
                                                </div>
                                            </form>
                                        </motion.div>
                                    </div>
                                )}
                            </AnimatePresence>

                            {/* View Organizers Modal */}
                            <AnimatePresence>
                                {showOrganizersModal && (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                                        <div onClick={() => setShowOrganizersModal(false)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(8px)' }} />

                                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} style={{ backgroundColor: '#F8FAFC', borderRadius: '24px', width: '100%', maxWidth: '900px', maxHeight: '85vh', position: 'relative', zIndex: 101, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
                                            <div style={{ background: 'white', padding: '1.5rem 2.5rem', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div>
                                                    <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1E293B', margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                        <Users size={24} color="#F97316" /> Registered Organizers
                                                    </h2>
                                                    <p style={{ color: '#64748B', fontSize: '0.9rem', margin: '4px 0 0' }}>Global list of all organizational users.</p>
                                                </div>
                                                <button onClick={() => setShowOrganizersModal(false)} style={{ background: '#F1F5F9', border: 'none', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={(e) => { e.currentTarget.style.background = '#E2E8F0'; e.currentTarget.style.color = '#1E293B'; }} onMouseOut={(e) => { e.currentTarget.style.background = '#F1F5F9'; e.currentTarget.style.color = '#64748B'; }}>
                                                    <X size={18} />
                                                </button>
                                            </div>

                                            <div style={{ flex: 1, overflowY: 'auto', padding: '2rem 2.5rem' }}>
                                                {loadingOrganizers ? (
                                                    <div style={{ padding: '4rem 0', textAlign: 'center' }}>
                                                        <div style={{ width: '48px', height: '48px', border: '4px solid #E2E8F0', borderTopColor: '#F97316', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1.5rem' }} />
                                                        <p style={{ color: '#64748B', fontWeight: '600' }}>Loading organizers...</p>
                                                    </div>
                                                ) : organizers.length > 0 ? (
                                                    <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px', overflow: 'hidden' }}>
                                                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                                            <thead>
                                                                <tr style={{ background: '#F1F5F9', borderBottom: '1px solid #E2E8F0' }}>
                                                                    <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#475569' }}>Name</th>
                                                                    <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#475569' }}>Organization</th>
                                                                    <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#475569' }}>Email & Username</th>
                                                                    <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#475569' }}>Joined</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {organizers.map((org, i) => (
                                                                    <tr key={org.id} style={{ borderBottom: i === organizers.length - 1 ? 'none' : '1px solid #F1F5F9' }}>
                                                                        <td style={{ padding: '1.25rem 1.5rem', fontWeight: '600', color: '#1E293B' }}>{org.full_name}</td>
                                                                        <td style={{ padding: '1.25rem 1.5rem', color: '#475569' }}>{org.organization || '—'}</td>
                                                                        <td style={{ padding: '1.25rem 1.5rem' }}>
                                                                            <div style={{ color: '#1E293B', fontWeight: '500' }}>{org.email}</div>
                                                                            <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>{org.username}</div>
                                                                        </td>
                                                                        <td style={{ padding: '1.25rem 1.5rem', color: '#64748B', fontSize: '0.9rem' }}>
                                                                            {new Date(org.created_at).toLocaleDateString()}
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <div style={{ padding: '6rem 0', textAlign: 'center', color: '#94A3B8' }}>
                                                        <Users size={48} color="#CBD5E1" style={{ margin: '0 auto 1.5rem' }} />
                                                        <h3 style={{ fontSize: '1.25rem', color: '#1E293B', marginBottom: '0.5rem', fontWeight: '700' }}>No Organizers Found</h3>
                                                        <p>Create an organizer to see them listed here.</p>
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* View Photographers Modal */}
                            <AnimatePresence>
                                {showPhotographersModal && (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                                        <div onClick={() => setShowPhotographersModal(false)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(8px)' }} />

                                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} style={{ backgroundColor: '#F8FAFC', borderRadius: '24px', width: '100%', maxWidth: '900px', maxHeight: '85vh', position: 'relative', zIndex: 101, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
                                            <div style={{ background: 'white', padding: '1.5rem 2.5rem', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div>
                                                    <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1E293B', margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                        <Users size={24} color="#F97316" /> Registered Photographers
                                                    </h2>
                                                    <p style={{ color: '#64748B', fontSize: '0.9rem', margin: '4px 0 0' }}>Global list of all photographer users.</p>
                                                </div>
                                                <button onClick={() => setShowPhotographersModal(false)} style={{ background: '#F1F5F9', border: 'none', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={(e) => { e.currentTarget.style.background = '#E2E8F0'; e.currentTarget.style.color = '#1E293B'; }} onMouseOut={(e) => { e.currentTarget.style.background = '#F1F5F9'; e.currentTarget.style.color = '#64748B'; }}>
                                                    <X size={18} />
                                                </button>
                                            </div>

                                            <div style={{ flex: 1, overflowY: 'auto', padding: '2rem 2.5rem' }}>
                                                {loadingPhotographers ? (
                                                    <div style={{ padding: '4rem 0', textAlign: 'center' }}>
                                                        <div style={{ width: '48px', height: '48px', border: '4px solid #E2E8F0', borderTopColor: '#F97316', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1.5rem' }} />
                                                        <p style={{ color: '#64748B', fontWeight: '600' }}>Loading photographers...</p>
                                                    </div>
                                                ) : photographers.length > 0 ? (
                                                    <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px', overflow: 'hidden' }}>
                                                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                                            <thead>
                                                                <tr style={{ background: '#F1F5F9', borderBottom: '1px solid #E2E8F0' }}>
                                                                    <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#475569' }}>ID</th>
                                                                    <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#475569' }}>Name / Org</th>
                                                                    <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#475569' }}>Email & Username</th>
                                                                    <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#475569', textAlign: 'center' }}>Actions</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {photographers.map((photographer, i) => (
                                                                    <tr key={photographer.id} style={{ borderBottom: i === photographers.length - 1 ? 'none' : '1px solid #F1F5F9' }}>
                                                                        <td style={{ padding: '1.25rem 1.5rem', color: '#64748B', fontWeight: '600' }}>#{photographer.id}</td>
                                                                        <td style={{ padding: '1.25rem 1.5rem' }}>
                                                                            <div style={{ fontWeight: '600', color: '#1E293B' }}>{photographer.full_name}</div>
                                                                            <div style={{ fontSize: '0.85rem', color: '#475569' }}>{photographer.organization || 'Freelance'}</div>
                                                                        </td>
                                                                        <td style={{ padding: '1.25rem 1.5rem' }}>
                                                                            <div style={{ color: '#1E293B', fontWeight: '500' }}>{photographer.email}</div>
                                                                            <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>{photographer.username}</div>
                                                                        </td>
                                                                        <td style={{ padding: '1.25rem 1.5rem', textAlign: 'center' }}>
                                                                            <button
                                                                                onClick={() => handleDeletePhotographer(photographer.id, photographer.full_name || photographer.email)}
                                                                                style={{
                                                                                    background: '#FEF2F2',
                                                                                    color: '#EF4444',
                                                                                    border: 'none',
                                                                                    padding: '0.5rem 1rem',
                                                                                    borderRadius: '8px',
                                                                                    cursor: 'pointer',
                                                                                    fontWeight: '600',
                                                                                    fontSize: '0.85rem',
                                                                                    display: 'inline-flex',
                                                                                    alignItems: 'center',
                                                                                    justifyContent: 'center',
                                                                                    gap: '0.4rem',
                                                                                    transition: 'all 0.2s'
                                                                                }}
                                                                                onMouseOver={(e) => { e.currentTarget.style.background = '#FEE2E2'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                                                                                onMouseOut={(e) => { e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.transform = 'none'; }}
                                                                            >
                                                                                <Trash2 size={14} /> Remove
                                                                            </button>
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <div style={{ padding: '6rem 0', textAlign: 'center', color: '#94A3B8' }}>
                                                        <Users size={48} color="#CBD5E1" style={{ margin: '0 auto 1.5rem' }} />
                                                        <h3 style={{ fontSize: '1.25rem', color: '#1E293B', marginBottom: '0.5rem', fontWeight: '700' }}>No Photographers Found</h3>
                                                        <p>Register a photographer to see them listed here.</p>
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Transaction History Modal */}
                            <AnimatePresence>
                                {showTransactionsModal && (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                                        <div onClick={() => setShowTransactionsModal(false)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(8px)' }} />

                                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} style={{ backgroundColor: '#F8FAFC', borderRadius: '24px', width: '100%', maxWidth: '1000px', maxHeight: '85vh', position: 'relative', zIndex: 101, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
                                            <div style={{ background: 'white', padding: '1.5rem 2.5rem', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div>
                                                    <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1E293B', margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                        <DollarSign size={24} color="#10B981" /> Global Transaction Ledger
                                                    </h2>
                                                    <p style={{ color: '#64748B', fontSize: '0.9rem', margin: '4px 0 0' }}>Comprehensive list of all platform events and their payment status.</p>
                                                </div>
                                                <button onClick={() => setShowTransactionsModal(false)} style={{ background: '#F1F5F9', border: 'none', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={(e) => { e.currentTarget.style.background = '#E2E8F0'; e.currentTarget.style.color = '#1E293B'; }} onMouseOut={(e) => { e.currentTarget.style.background = '#F1F5F9'; e.currentTarget.style.color = '#64748B'; }}>
                                                    <X size={18} />
                                                </button>
                                            </div>

                                            <div style={{ flex: 1, overflowY: 'auto', padding: '2rem 2.5rem' }}>
                                                {loadingTransactions ? (
                                                    <div style={{ padding: '4rem 0', textAlign: 'center' }}>
                                                        <div style={{ width: '48px', height: '48px', border: '4px solid #E2E8F0', borderTopColor: '#10B981', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1.5rem' }} />
                                                        <p style={{ color: '#64748B', fontWeight: '600' }}>Decrypting ledger...</p>
                                                    </div>
                                                ) : transactions.length > 0 ? (
                                                    <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px', overflow: 'hidden' }}>
                                                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                                            <thead>
                                                                <tr style={{ background: '#F1F5F9', borderBottom: '1px solid #E2E8F0' }}>
                                                                    <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Event Details</th>
                                                                    <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Billing Contact</th>
                                                                    <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Purchaser</th>
                                                                    <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>Amount</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {transactions.map((tx, i) => (
                                                                    <tr key={tx.id || i} style={{ borderBottom: i === transactions.length - 1 ? 'none' : '1px solid #F1F5F9', transition: 'background 0.2s' }} onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#F8FAFC'} onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'white'}>
                                                                        <td style={{ padding: '1.25rem 1.5rem' }}>
                                                                            <div style={{ fontWeight: '700', color: '#1E293B', marginBottom: '0.25rem' }}>{tx.event_name || 'Unnamed Event'}</div>
                                                                            <div style={{ fontSize: '0.8rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                                                <Clock size={12} /> {new Date(tx.created_at).toLocaleDateString()}
                                                                            </div>
                                                                        </td>
                                                                        <td style={{ padding: '1.25rem 1.5rem' }}>
                                                                            <div style={{ color: '#334155', fontWeight: '600' }}>{tx.billing_name || 'N/A'}</div>
                                                                            <div style={{ fontSize: '0.85rem', color: '#64748B' }}>{tx.billing_email || 'N/A'}</div>
                                                                        </td>
                                                                        <td style={{ padding: '1.25rem 1.5rem', color: '#475569' }}>
                                                                            <div style={{ fontWeight: '500' }}>{tx.event_owner || tx.organizer_name || 'N/A'}</div>
                                                                        </td>
                                                                        <td style={{ padding: '1.25rem 1.5rem', textAlign: 'right' }}>
                                                                            <div style={{ display: 'inline-flex', alignItems: 'center', padding: '0.5rem 1rem', background: '#ECFDF5', borderRadius: '100px', color: '#059669', fontWeight: '800', border: '1px solid #D1FAE5' }}>
                                                                                ₹{tx.amount || '0'}
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <div style={{ padding: '6rem 0', textAlign: 'center', color: '#94A3B8' }}>
                                                        <DollarSign size={48} color="#CBD5E1" style={{ margin: '0 auto 1.5rem' }} />
                                                        <h3 style={{ fontSize: '1.25rem', color: '#1E293B', marginBottom: '0.5rem', fontWeight: '700' }}>No Transactions Yet</h3>
                                                        <p>As events are created, their payments will be recorded here.</p>
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
    );
};

export default AdminDashboard;
