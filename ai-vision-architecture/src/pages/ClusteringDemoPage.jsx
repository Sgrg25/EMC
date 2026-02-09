import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Camera, Calendar, ArrowRight, Users, Check, Activity, Server, Zap } from 'lucide-react';
import '../landing.css';
import { useToast } from '../context/ToastContext';

const ClusteringDemoPage = () => {
    const navigate = useNavigate();
    const { addToast } = useToast();

    const handleDemoLogin = (persona) => {
        if (persona === 'organizer') {
            localStorage.setItem('organizer_user', JSON.stringify({
                id: 1,
                name: 'Demo Organizer',
                email: 'demo@neelitech.com',
                role: 'organizer'
            }));
            navigate('/organizer/events');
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

                        <div className="demo-feature-list">
                            <div className="demo-feature-item">
                                <div className="demo-feature-icon">
                                    <Check size={18} strokeWidth={3} />
                                </div>
                                <span>Real-time FaceNet Vector Embeddings</span>
                            </div>
                            {/* <div className="demo-feature-item">
                                <div className="demo-feature-icon">
                                    <Check size={18} strokeWidth={3} />
                                </div>
                                <span>Distributed DBSCAN Clustering</span>
                            </div> */}
                            <div className="demo-feature-item">
                                <div className="demo-feature-icon">
                                    <Check size={18} strokeWidth={3} />
                                </div>
                                <span>Privacy-First Data Handling</span>
                            </div>
                        </div>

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
                            transition={{ delay: 0.1 }}
                            onClick={() => handleDemoLogin('organizer')}
                            className="demo-card card-organizer"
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

                        {/* Photographer Card */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            onClick={() => handleDemoLogin('photographer')}
                            className="demo-card card-photographer"
                        >
                            <div className="card-icon-wrapper">
                                <Camera size={32} strokeWidth={1.5} />
                            </div>
                            <h3 className="card-title">Photographer</h3>
                            <p className="card-text">
                                High-speed upload interface with quality checks.
                            </p>
                            <div className="card-action">
                                Start Session <ArrowRight size={18} />
                            </div>
                        </motion.div>

                        {/* Attendee Card */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            onClick={() => handleDemoLogin('attendee')}
                            className="demo-card card-attendee"
                        >
                            <div className="card-icon-wrapper">
                                <Users size={32} strokeWidth={1.5} />
                            </div>
                            <h3 className="card-title">Attendee Portal</h3>
                            <p className="card-text">
                                Log in to view your personalized gallery.
                            </p>
                            <div className="card-action">
                                Login / Find Photos <ArrowRight size={18} />
                            </div>
                        </motion.div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ClusteringDemoPage;
