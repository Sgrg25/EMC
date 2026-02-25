import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Calendar, ArrowRight, Users, Check, Activity, Server, Zap, X } from 'lucide-react';
import '../landing.css';
import { useToast } from '../context/ToastContext';

// Import the video file
import demoVideo from '../../videos/EMC.mp4';

const ClusteringDemoPage = () => {
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [showVideo, setShowVideo] = useState(false);

    const handleDemoLogin = (persona) => {
        if (persona === 'organizer') {
            navigate('/organizer/login');
        } else if (persona === 'photographer') {
            navigate('/photographer/login');
        } else if (persona === 'attendee') {
            navigate('/attendee/login');
        }
    };

    return (
        <div className="demo-page-light">
            <div className="ambient-bg">
                <div className="ambient-blob blob-1" />
                <div className="ambient-blob blob-2" />
            </div>

            <div className="demo-container">
                <div className="demo-split-layout">
                    {/* Left Side: Content & Context */}
                    <div className="demo-content-side">
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="demo-badge"
                        >
                            <span className="demo-badge-dot" />
                            LIVE DEMO ENVIRONMENT
                        </motion.div>

                        <h1 className="demo-title-large">
                            Event Photography<br />
                            <span>Clustering Suite</span>
                        </h1>

                        <p className="demo-description">
                            Experience the complete AI pipeline from ingestion to retrieval.
                            Select a persona to enter the secure environment and test our
                            proprietary clustering algorithms in real-time.
                        </p>

                        <div style={{ display: 'flex', justifyContent: 'flex-start', width: '100%', marginTop: '2rem', marginBottom: '2rem' }}>
                            <motion.button
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                whileHover={{
                                    scale: 1.05,
                                    y: -2,
                                    boxShadow: '0 10px 25px -5px rgba(79, 70, 229, 0.25), 0 8px 10px -6px rgba(79, 70, 229, 0.1)'
                                }}
                                whileTap={{ scale: 0.95 }}
                                transition={{ delay: 0.3, type: 'spring', stiffness: 400, damping: 17 }}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '0.75rem',
                                    padding: '0.875rem 2.5rem',
                                    borderRadius: '9999px',
                                    border: 'none',
                                    background: 'linear-gradient(135deg, #4F46E5 0%, #4338CA 100%)',
                                    color: 'white',
                                    fontWeight: '600',
                                    fontSize: '0.95rem',
                                    cursor: 'pointer',
                                    boxShadow: '0 4px 14px 0 rgba(79, 70, 229, 0.39)',
                                    overflow: 'hidden'
                                }}
                                onClick={() => setShowVideo(true)}
                            >
                                <motion.div
                                    animate={{ opacity: [1, 0.5, 1] }}
                                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                                >
                                    <Zap size={18} fill="currentColor" color="currentColor" />
                                </motion.div>
                                <span style={{ letterSpacing: '0.02em' }}>Simulate Event</span>
                            </motion.button>
                        </div>

                        {/* <div className="demo-feature-list">
                            <div className="demo-feature-item">
                                <div className="demo-feature-icon">
                                    <Check size={18} strokeWidth={3} />
                                </div>
                                <span>Real-time FaceNet Vector Embeddings</span>
                            </div>
                            <div className="demo-feature-item">
                                <div className="demo-feature-icon">
                                    <Check size={18} strokeWidth={3} />
                                </div>
                                <span>Binary K-Means Clustering</span>
                            </div> 
                            <div className="demo-feature-item">
                                <div className="demo-feature-icon">
                                    <Check size={18} strokeWidth={3} />
                                </div>
                                <span>Privacy-First Data Handling</span>
                            </div>
                        </div> */}

                        {/* <div className="demo-status-panel">
                            <div className="status-item">
                                <span className="status-label">System Status</span>
                                <span className="status-value">
                                    <span className="status-dot" /> Online
                                </span>
                            </div>
                            <div className="status-item">
                                <span className="status-label">Active Nodes</span>
                                <span className="status-value">
                                    <Server size={14} /> 3/3
                                </span>
                            </div>
                            <div className="status-item">
                                <span className="status-label">Model Latency</span>
                                <span className="status-value">
                                    <Zap size={14} /> &lt;100ms
                                </span>
                            </div>
                        </div> */}
                    </div>

                    {/* Right Side: Action Cards */}
                    <div className="demo-cards-side">
                        {/* Organizer Card - Full Width */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            whileHover={{
                                y: -6,
                                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)'
                            }}
                            transition={{ delay: 0.1, duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                            onClick={() => handleDemoLogin('organizer')}
                            className="demo-card card-organizer"
                            style={{
                                border: 'none',
                                backgroundColor: 'white',
                                borderRadius: '1rem',
                                padding: '2.5rem',
                                cursor: 'pointer'
                            }}
                        >
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="card-title">Organizer Portal</h3>
                                    <p className="card-text mb-0">
                                        Manage events, monitor live ingestion, and view cluster analytics.
                                    </p>
                                </div>
                                <div className="card-icon-wrapper mb-0 ml-4 shrink-0">
                                    <Calendar size={28} strokeWidth={1.5} />
                                </div>
                            </div>
                            <div className="card-action mt-6">
                                Launch Console <ArrowRight size={18} />
                            </div>
                        </motion.div>

                    </div>
                </div>
            </div>

            {/* Subtle Attendee Icon (Bottom Left) */}
            <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 }}
                style={{
                    position: 'fixed',
                    bottom: '1.5rem',
                    left: '1.5rem',
                    zIndex: 100
                }}
            >
                <button
                    onClick={() => handleDemoLogin('attendee')}
                    title="Attendee Portal"
                    style={{
                        width: '3.5rem',
                        height: '3.5rem',
                        borderRadius: '1.25rem',
                        backgroundColor: 'white',
                        border: '1px solid #E2E8F0',
                        color: '#64748B',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                        transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => {
                        e.currentTarget.style.backgroundColor = '#F8FAFC';
                        e.currentTarget.style.color = '#4F46E5';
                        e.currentTarget.style.borderColor = '#CBD5E1';
                        e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseOut={(e) => {
                        e.currentTarget.style.backgroundColor = 'white';
                        e.currentTarget.style.color = '#64748B';
                        e.currentTarget.style.borderColor = '#E2E8F0';
                        e.currentTarget.style.transform = 'translateY(0)';
                    }}
                >
                    <Users size={24} strokeWidth={1.5} />
                </button>
            </motion.div>
            {/* Video Modal */}
            <AnimatePresence>
                {showVideo && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        style={{
                            position: 'fixed',
                            inset: 0,
                            zIndex: 9999,
                            backgroundColor: 'rgba(15, 23, 42, 0.9)',
                            backdropFilter: 'blur(8px)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '2rem'
                        }}
                        onClick={() => setShowVideo(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            style={{
                                position: 'relative',
                                width: '100%',
                                maxWidth: '1000px',
                                aspectRatio: '16/9',
                                backgroundColor: 'black',
                                borderRadius: '16px',
                                overflow: 'hidden',
                                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                onClick={() => setShowVideo(false)}
                                style={{
                                    position: 'absolute',
                                    top: '1rem',
                                    right: '1rem',
                                    zIndex: 10,
                                    background: 'rgba(0, 0, 0, 0.5)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '50%',
                                    width: '40px',
                                    height: '40px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    transition: 'background 0.2s'
                                }}
                                onMouseOver={(e) => e.currentTarget.style.background = 'rgba(0, 0, 0, 0.8)'}
                                onMouseOut={(e) => e.currentTarget.style.background = 'rgba(0, 0, 0, 0.5)'}
                            >
                                <X size={24} />
                            </button>

                            <video
                                src={demoVideo}
                                controls
                                autoPlay
                                style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover'
                                }}
                            />
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ClusteringDemoPage;
