import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
    Calendar, MapPin, Plus, ChevronRight,
    Image as ImageIcon, Users, Clock, Settings,
    Search, Filter, UserPlus
} from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import { organizerAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import AILoader from '../components/ui/AILoader';

const OrganizerEventsPage = () => {
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [loading, setLoading] = useState(true);
    const [events, setEvents] = useState([]);
    const [filter, setFilter] = useState('all'); // all, active, past

    useEffect(() => {
        const loadEvents = async () => {
            try {
                // Get user from localStorage
                const userStr = localStorage.getItem('organizer_user');
                const user = userStr ? JSON.parse(userStr) : { id: 1 };

                // Fetch real events from API
                const result = await organizerAPI.getEvents(user.id);

                if (result && result.status === 'success' && result.events) {
                    // Map backend fields to frontend expected format
                    const mappedEvents = result.events.map((event, idx) => ({
                        id: event.id,
                        name: event.name,
                        date: event.date,
                        location: event.location,
                        status: event.status || 'active',
                        total_photos: event.photo_count || 0,
                        processed_photos: event.face_count || 0, // faces detected = processed
                        attendees: event.attendee_count || 0,
                        cover_image: `https://images.unsplash.com/photo-${[
                            '1492684223066-81342ee5ff30', // Event
                            '1501281668745-f7f57925c3b4', // Festival
                            '1540575861501-7ad058138a0a', // Conference
                            '1511578314322-379afb476865', // Tech
                            '1505373877841-8d25f7d46678', // Concert
                            '1475721027187-40247339488c'  // Gala
                        ][idx % 6]}?auto=format&fit=crop&q=80&w=800`
                    }));
                    setEvents(mappedEvents);
                } else {
                    // No events found, show empty state
                    setEvents([]);
                }
                setLoading(false);
            } catch (err) {
                console.error("Failed to load events", err);
                addToast("Failed to load event data", "error");
                setEvents([]); // Show empty state on error
                setLoading(false);
            }
        };

        loadEvents();
    }, []);

    const filteredEvents = events.filter(e => {
        if (filter === 'all') return true;
        return e.status === filter;
    });

    return (
        <div className="landing-page">
            <HeroBackground />

            {/* Loader removed for instant access */}

            <div className="container" style={{ position: 'relative', zIndex: 10, paddingTop: '6rem', minHeight: '100vh' }}>

                {/* Header */}
                <div style={{ marginBottom: '4rem' }}>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="hero-badge"
                        style={{
                            width: '100%',
                            display: 'flex',
                            justifyContent: 'center',
                            letterSpacing: '0.2em',
                            textTransform: 'uppercase',
                            background: 'hsl(var(--secondary))',
                            color: '#fff',
                            marginBottom: '2rem'
                        }}
                    >
                        Dashboard
                    </motion.div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2rem' }}>
                        <motion.h1
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.1 }}
                            style={{
                                fontSize: '4rem',
                                fontWeight: '700',
                                marginTop: '1rem',
                                letterSpacing: '-0.04em',
                                color: 'hsl(var(--foreground))',
                                lineHeight: '1.1'
                            }}
                        >
                            My Events
                        </motion.h1>
                        <motion.button
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.2 }}
                            whileHover={{ scale: 1.05, boxShadow: '0 0 25px hsl(var(--primary) / 0.5)' }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => navigate('/organizer/add-photographer')}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                background: 'hsl(var(--primary))',
                                color: 'hsl(var(--primary-foreground))',
                                border: 'none',
                                padding: '0.8rem 1.5rem',
                                borderRadius: '8px',
                                fontWeight: '700',
                                fontSize: '0.9rem',
                                cursor: 'pointer',
                                letterSpacing: '0.05em',
                                textTransform: 'uppercase',
                                fontFamily: 'Space Mono, monospace',
                                boxShadow: '0 0 15px hsl(var(--primary) / 0.3)',
                                marginBottom: '0.5rem'
                            }}
                        >
                            <UserPlus size={18} strokeWidth={2.5} />
                            Add Photographer
                        </motion.button>
                    </div>
                </div>

                {/* Filters */}
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '3rem' }}>
                    {['all', 'active', 'past'].map((f, i) => (
                        <motion.button
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.2 + (i * 0.1) }}
                            key={f}
                            onClick={() => setFilter(f)}
                            style={{
                                padding: '0.6rem 2rem',
                                border: filter === f ? '2px solid #000' : '2px solid transparent',
                                background: filter === f ? '#000' : 'hsl(var(--secondary))',
                                color: filter === f ? '#fff' : 'hsl(var(--foreground))',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                fontSize: '0.875rem',
                                fontWeight: '700',
                                textTransform: 'uppercase',
                                fontFamily: 'Space Mono, monospace'
                            }}
                        >
                            {f}
                        </motion.button>
                    ))}
                </div>

                {/* Events Grid */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: '2.5rem',
                    paddingBottom: '4rem',
                    alignItems: 'stretch',
                    width: '100%'
                }}>
                    {/* Primary Create Event Card */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.1 }}
                        onClick={() => navigate('/event-registration')}
                        style={{
                            background: 'rgba(255, 255, 255, 0.03)',
                            backdropFilter: 'blur(12px)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            borderRadius: '16px',
                            padding: '1.5rem',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textAlign: 'center',
                            gap: '0.75rem',
                            minHeight: '200px',
                            transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                            position: 'relative',
                            overflow: 'hidden'
                        }}
                        whileHover={{
                            transform: 'translateY(-5px)',
                            background: 'rgba(255, 255, 255, 0.06)',
                            borderColor: 'hsl(var(--primary) / 0.5)',
                            boxShadow: '0 0 30px hsl(var(--primary) / 0.1)'
                        }}
                    >
                        <div style={{
                            width: '60px',
                            height: '60px',
                            background: 'hsl(var(--background))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'hsl(var(--foreground))',
                            border: '1px solid hsl(var(--border))'
                        }}>
                            <Plus size={32} />
                        </div>
                        <div>
                            <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.5rem', color: 'hsl(var(--foreground))' }}>Create New Event</h3>
                            <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '1rem', maxWidth: '240px' }}>
                                Start capturing and processing photos with AI.
                            </p>
                        </div>
                        {/* <div style={{
                            padding: '0.5rem 1rem',
                            background: 'black',
                            color: 'hsl(var(--primary-foreground))',
                            border: '1px solid hsl(var(--border))',
                            fontWeight: '800',
                            fontSize: '0.75rem',
                            fontFamily: 'Space Mono, monospace'
                        }}>
                            CREATE EVENT
                        </div> */}
                    </motion.div>

                    <AnimatePresence>
                        {filteredEvents.map((event, index) => (
                            <motion.div
                                key={event.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                layout
                                transition={{ delay: index * 0.1, duration: 0.4 }}
                                onClick={() => navigate(`/organizer/event/${event.id}/dashboard`)}
                                className="cyber-card"
                                style={{
                                    padding: '1.25rem',
                                    cursor: 'pointer',
                                    minHeight: '260px',
                                    display: 'flex',
                                    flexDirection: 'column'
                                }}
                            >
                                <div className="neural-aura" />
                                <div className="cyber-corner-tr" />
                                <div className="cyber-corner-bl" />

                                {/* Event Cover Image */}
                                <div className="cyber-image-container">
                                    <div className="cyber-image-mask" />
                                    <div className="cyber-image-overlay" />
                                    <img src={event.cover_image} alt={event.name} />
                                </div>

                                {/* Status Pulse */}
                                <div style={{
                                    position: 'absolute', top: '1rem', right: '1rem',
                                    display: 'flex', alignItems: 'center', gap: '8px',
                                    zIndex: 10
                                }}>
                                    {event.status === 'active' && <div className="cyber-status-pulse" />}
                                    <span style={{
                                        fontSize: '0.6rem', fontWeight: '900',
                                        fontFamily: 'Space Mono, monospace',
                                        color: event.status === 'active' ? '#38bdf8' : 'rgba(255,255,255,0.3)',
                                        letterSpacing: '0.2em'
                                    }}>
                                        {event.status.toUpperCase()}
                                    </span>
                                </div>

                                <h3 style={{
                                    fontSize: '1.5rem',
                                    fontWeight: '900',
                                    marginBottom: '0.75rem',
                                    color: '#fff',
                                    fontFamily: 'Space Mono, monospace',
                                    letterSpacing: '-0.02em',
                                    textShadow: '0 0 10px rgba(56, 189, 248, 0.3)'
                                }}>
                                    {event.name.toUpperCase()}
                                </h3>

                                <div style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.75rem',
                                    color: 'hsl(var(--muted-foreground))',
                                    fontSize: '0.9rem',
                                    marginBottom: '0.5rem' /* Aggressively reduced */
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <Calendar size={16} /> {event.date}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <MapPin size={16} /> {event.location}
                                    </div>
                                </div>

                                {/* Link Action */}
                                {/* Stats Footer - Neumorphic Accents */}
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr',
                                    gap: '0.75rem',
                                    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                                    paddingTop: '1rem',
                                    marginTop: 'auto'
                                }}>
                                    <div style={{
                                        display: 'flex', alignItems: 'center', gap: '10px',
                                        background: 'rgba(255, 255, 255, 0.02)',
                                        padding: '0.6rem', borderRadius: '12px',
                                        border: '1px solid rgba(255, 255, 255, 0.03)'
                                    }}>
                                        <ImageIcon size={18} color="hsl(var(--primary) / 0.8)" />
                                        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
                                            <span style={{ color: 'hsl(var(--foreground))', fontSize: '1.1rem', fontWeight: '800', fontFamily: 'Space Mono, monospace' }}>{event.total_photos}</span>
                                            <span style={{ fontSize: '0.55rem', color: 'hsl(var(--muted-foreground) / 0.6)', fontWeight: '700' }}>PHOTOS</span>
                                        </div>
                                    </div>
                                    <div style={{
                                        display: 'flex', alignItems: 'center', gap: '10px',
                                        background: 'rgba(255, 255, 255, 0.02)',
                                        padding: '0.6rem', borderRadius: '12px',
                                        border: '1px solid rgba(255, 255, 255, 0.03)'
                                    }}>
                                        <Users size={18} color="hsl(var(--primary) / 0.8)" />
                                        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
                                            <span style={{ color: 'hsl(var(--foreground))', fontSize: '1.1rem', fontWeight: '800', fontFamily: 'Space Mono, monospace' }}>{event.processed_photos}</span>
                                            <span style={{ fontSize: '0.55rem', color: 'hsl(var(--muted-foreground) / 0.6)', fontWeight: '700' }}>FACES</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Scan Line Hover Effect Override (matches feature-card sweep) */}
                                < style dangerouslySetInnerHTML={{
                                    __html: `
                                    .event-card-sweep::after {
                                        content: '';
                                        position: absolute;
                                        top: 0;
                                        left: -100%;
                                        width: 50%;
                                        height: 100%;
                                        background: linear-gradient(to right, transparent 0%, rgba(6, 182, 212, 0.1) 50%, transparent 100%);
                                        transform: skewX(-25deg);
                                        pointer-events: none;
                                        transition: left 0.75s ease-in-out;
                                    }
                                    .event-card-sweep:hover::after {
                                        left: 200%;
                                    }
                                `}} />
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            </div>
        </div >
    );
};

export default OrganizerEventsPage;
