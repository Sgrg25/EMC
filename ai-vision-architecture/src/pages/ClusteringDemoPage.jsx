import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Camera, Calendar, ArrowRight, Brain, Aperture, Users } from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import { useToast } from '../context/ToastContext';
import AILoader from '../components/ui/AILoader';

import TypingText from '../components/TypingText';

const ClusteringDemoPage = () => {
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [loading, setLoading] = React.useState(false);
    const [targetPersona, setTargetPersona] = React.useState('');

    const handleDemoLogin = (persona) => {
        // Instant navigation without artificial delay
        if (persona === 'organizer') {
            localStorage.setItem('organizer_user', JSON.stringify({
                id: 1,
                name: 'Demo Organizer',
                email: 'demo@neelitech.com',
                role: 'organizer'
            }));
            navigate('/organizer/events');
        } else if (persona === 'photographer') {
            localStorage.setItem('photographer_user', JSON.stringify({
                id: 1,
                name: 'Satya Paul',
                email: 'lens@neelitech.com',
                role: 'photographer'
            }));
            navigate('/photographer/dashboard');
        } else if (persona === 'attendee') {
            navigate('/event/11');
        }
    };

    return (
        <div className="landing-page" style={{ minHeight: '100vh', color: 'var(--color-text)', position: 'relative' }}>
            <HeroBackground />

            {/* Loader removed for instant navigation */}

            <div className="container" style={{
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                zIndex: 10,
                padding: '4rem 2rem'
            }}>
                <div style={{ textAlign: 'center', marginBottom: '5rem', maxWidth: '800px' }}>
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        style={{
                            display: 'inline-block',
                            margin: '0 auto 1.5rem',
                            padding: '0.5rem 1rem',
                            borderRadius: '9999px',
                            background: 'rgba(56, 189, 248, 0.1)',
                            border: '1px solid rgba(56, 189, 248, 0.2)',
                            color: 'var(--color-primary)',
                            fontSize: '0.75rem',
                            fontWeight: '600',
                            letterSpacing: '0.05em'
                        }}
                    >
                        LIVE DEMO ENVIRONMENT
                    </motion.div>

                    <h1 style={{
                        fontSize: '3.5rem',
                        fontWeight: '800',
                        marginBottom: '1.5rem',
                        letterSpacing: '-0.03em',
                        lineHeight: 1.1,
                        background: 'linear-gradient(135deg, #fff 0%, #94a3b8 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        textShadow: '0 20px 40px rgba(0,0,0,0.2)'
                    }}>
                        Event Photography<br />
                        <span style={{ color: 'var(--color-primary)', WebkitTextFillColor: 'initial' }}>Clustering Suite</span>
                    </h1>

                    <p style={{
                        fontSize: '1.25rem',
                        color: 'var(--color-text-dim)',
                        lineHeight: 1.6,
                        maxWidth: '600px',
                        margin: '0 auto',
                        fontWeight: '400'
                    }}>
                        Experience the complete AI pipeline from ingestion to retrieval.
                        Select a persona to enter the secure environment.
                    </p>
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                    width: '100%',
                    gap: '2rem',
                    maxWidth: '1100px'
                }}>
                    {/* Organizer Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        onClick={() => handleDemoLogin('organizer')}
                        className="card"
                        style={{
                            cursor: 'pointer',
                            padding: '2rem',
                            display: 'flex',
                            flexDirection: 'column',
                            height: '100%',
                            background: 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)',
                            border: '1px solid var(--color-border)',
                            backdropFilter: 'blur(10px)'
                        }}
                        whileHover={{ y: -5, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.3)', borderColor: 'rgba(255,255,255,0.1)' }}
                    >
                        <div style={{
                            width: '56px', height: '56px',
                            background: 'rgba(56, 189, 248, 0.1)',
                            borderRadius: '16px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            marginBottom: '1rem',
                            color: 'var(--color-primary)'
                        }}>
                            <Calendar size={28} strokeWidth={1.5} />
                        </div>
                        <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--color-text)' }}>Organizer</h3>
                        <p style={{ color: 'var(--color-text-dim)', lineHeight: 1.6, fontSize: '0.95rem', flex: 1 }}>
                            Orchestrate events and monitor AI clustering performance in real-time.
                        </p>
                        <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', color: 'var(--color-primary)', fontWeight: '600', fontSize: '0.9rem' }}>
                            Start Session <ArrowRight size={16} style={{ marginLeft: '6px' }} />
                        </div>
                    </motion.div>

                    {/* Photographer Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        onClick={() => handleDemoLogin('photographer')}
                        className="card"
                        style={{
                            cursor: 'pointer',
                            padding: '2.5rem',
                            display: 'flex',
                            flexDirection: 'column',
                            height: '100%',
                            background: 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)',
                            border: '1px solid var(--color-border)',
                            backdropFilter: 'blur(10px)'
                        }}
                        whileHover={{ y: -5, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.3)', borderColor: 'rgba(255,255,255,0.1)' }}
                    >
                        <div style={{
                            width: '56px', height: '56px',
                            background: 'rgba(129, 140, 248, 0.1)',
                            borderRadius: '16px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            marginBottom: '1.5rem',
                            color: 'var(--color-accent)'
                        }}>
                            <Camera size={28} strokeWidth={1.5} />
                        </div>
                        <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--color-text)' }}>Photographer</h3>
                        <p style={{ color: 'var(--color-text-dim)', lineHeight: 1.6, fontSize: '0.95rem', flex: 1 }}>
                            High-speed upload interface with real-time vector embedding feedback.
                        </p>
                        <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', color: 'var(--color-accent)', fontWeight: '600', fontSize: '0.9rem' }}>
                            Start Session <ArrowRight size={16} style={{ marginLeft: '6px' }} />
                        </div>
                    </motion.div>

                    {/* Attendee Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        onClick={() => handleDemoLogin('attendee')}
                        className="card"
                        style={{
                            cursor: 'pointer',
                            padding: '2.5rem',
                            display: 'flex',
                            flexDirection: 'column',
                            height: '100%',
                            background: 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)',
                            border: '1px solid var(--color-border)',
                            backdropFilter: 'blur(10px)'
                        }}
                        whileHover={{ y: -5, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.3)', borderColor: 'rgba(255,255,255,0.1)' }}
                    >
                        <div style={{
                            width: '56px', height: '56px',
                            background: 'rgba(16, 185, 129, 0.1)',
                            borderRadius: '16px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            marginBottom: '1.5rem',
                            color: '#10b981'
                        }}>
                            <Users size={28} strokeWidth={1.5} />
                        </div>
                        <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--color-text)' }}>Attendee</h3>
                        <p style={{ color: 'var(--color-text-dim)', lineHeight: 1.6, fontSize: '0.95rem', flex: 1 }}>
                            Instant face retrieval and personalized gallery experience.
                        </p>
                        <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', color: '#10b981', fontWeight: '600', fontSize: '0.9rem' }}>
                            Start Session <ArrowRight size={16} style={{ marginLeft: '6px' }} />
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default ClusteringDemoPage;
