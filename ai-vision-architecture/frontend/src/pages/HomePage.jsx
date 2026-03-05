import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
    Camera,
    Users,
    Shield,
    Zap,
    Clock,
    Upload,
    ArrowRight,
    QrCode,
    UserCheck,
    Image,
    Send,
    CheckCircle,
    HardHat
} from 'lucide-react';

function HomePage() {
    // Two primary demo use cases from BRD
    const demos = [
        {
            id: 'event-photography',
            title: 'Event Photography',
            subtitle: 'AI-Powered Photo Distribution',
            description: 'Automate photo collection, facial recognition, and distribution for weddings, birthdays, and corporate events.',
            icon: Camera,
            color: 'var(--color-primary)',
            path: '/event-registration',
            steps: [
                { icon: QrCode, label: 'Register Event' },
                { icon: UserCheck, label: 'Attendee Selfie' },
                { icon: Upload, label: 'Upload Photos' },
                { icon: Image, label: 'AI Matching' },
                { icon: Send, label: 'Auto Distribute' }
            ]
        },
        {
            id: 'smart-attendance',
            title: 'Smart Attendance',
            subtitle: 'Touchless Check-in System',
            description: 'Automated employee attendance tracking using facial recognition. Eliminates manual timesheets.',
            icon: Users,
            color: 'var(--color-accent)',
            path: '/attendance',
            steps: [
                { icon: UserCheck, label: 'Employee Onboard' },
                { icon: Camera, label: 'Facial Scan' },
                { icon: CheckCircle, label: 'Check-in/out' },
                { icon: Clock, label: 'Auto Timesheet' },
                { icon: Send, label: 'Payroll Ready' }
            ]
        }
    ];

    // Features from BRD
    const features = [
        {
            icon: Camera,
            title: 'AI-Powered Recognition',
            description: 'Advanced facial recognition to identify attendees across thousands of photos.'
        },
        {
            icon: Shield,
            title: 'Privacy Compliant',
            description: 'GDPR-compliant with explicit consent, secure storage, and automatic data deletion.'
        },
        {
            icon: Zap,
            title: 'Fast Processing',
            description: 'Photos matched and distributed within 1-2 days after event completion.'
        },
        {
            icon: Clock,
            title: 'Real-time Tracking',
            description: 'Live progress monitoring with instant notifications via email or WhatsApp.'
        }
    ];

    return (
        <motion.div
            className="page"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
        >
            {/* Hero Section */}
            <div className="page-header" style={{ textAlign: 'center', marginBottom: '3rem' }}>
                <motion.div
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    style={{
                        display: 'inline-block',
                        padding: '0.5rem 1rem',
                        background: 'rgba(0, 255, 136, 0.1)',
                        border: '1px solid var(--color-primary)',
                        borderRadius: '20px',
                        marginBottom: '1.5rem',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.875rem',
                        color: 'var(--color-primary)'
                    }}
                >
                    POC FOR EMC
                </motion.div>

                <motion.h1
                    className="page-title"
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    style={{ fontSize: '3.5rem', marginBottom: '1rem' }}
                >
                    AI Vision Solutions
                </motion.h1>
                <motion.p
                    className="page-description"
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    style={{ margin: '0 auto', fontSize: '1.25rem', maxWidth: '700px' }}
                >
                    Facial recognition systems for automated event photography,
                    attendance tracking, and workplace safety compliance.
                </motion.p>
            </div>

            {/* Stats Grid */}
            <div className="stats-grid" style={{ marginBottom: '4rem' }}>
                <motion.div className="stat-card" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.4 }}>
                    <div className="stat-value">99.2%</div>
                    <div className="stat-label">Recognition Accuracy</div>
                </motion.div>
                <motion.div className="stat-card" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.5 }}>
                    <div className="stat-value">&lt;2min</div>
                    <div className="stat-label">Processing Time</div>
                </motion.div>
                <motion.div className="stat-card" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.6 }}>
                    <div className="stat-value">100%</div>
                    <div className="stat-label">Data Privacy</div>
                </motion.div>
                <motion.div className="stat-card" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.7 }}>
                    <div className="stat-value">2-4</div>
                    <div className="stat-label">Days Retention</div>
                </motion.div>
            </div>

            {/* Demo Showcase Section */}
            <section style={{ marginBottom: '4rem' }}>
                <h2 style={{
                    fontSize: '2rem',
                    fontWeight: '800',
                    marginBottom: '2rem',
                    textAlign: 'center',
                    fontFamily: 'var(--font-mono)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em'
                }}>
                    <span style={{ color: 'var(--color-primary)' }}>//</span> Live Demos
                </h2>

                <div className="grid grid-2">
                    {demos.map((demo, index) => {
                        const Icon = demo.icon;
                        return (
                            <motion.div
                                key={demo.id}
                                initial={{ y: 30, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.8 + index * 0.15 }}
                            >
                                <div className="card" style={{
                                    height: '100%',
                                    position: 'relative',
                                    overflow: 'hidden'
                                }}>
                                    {/* Accent bar */}
                                    <div style={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        right: 0,
                                        height: '4px',
                                        background: demo.color
                                    }} />

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                                        <div style={{
                                            width: '48px',
                                            height: '48px',
                                            borderRadius: '12px',
                                            background: `${demo.color}20`,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                        }}>
                                            <Icon size={24} style={{ color: demo.color }} />
                                        </div>
                                        <div>
                                            <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: demo.color }}>
                                                {demo.title}
                                            </h3>
                                            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-dim)' }}>
                                                {demo.subtitle}
                                            </p>
                                        </div>
                                    </div>

                                    <p style={{ color: 'var(--color-text-dim)', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                                        {demo.description}
                                    </p>

                                    {/* Flow Steps */}
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.25rem',
                                        marginBottom: '1.5rem',
                                        overflowX: 'auto',
                                        padding: '0.5rem 0'
                                    }}>
                                        {demo.steps.map((step, stepIndex) => {
                                            const StepIcon = step.icon;
                                            return (
                                                <React.Fragment key={stepIndex}>
                                                    <div style={{
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        alignItems: 'center',
                                                        gap: '0.5rem',
                                                        minWidth: '70px'
                                                    }}>
                                                        <div style={{
                                                            width: '36px',
                                                            height: '36px',
                                                            borderRadius: '8px',
                                                            background: 'var(--color-bg)',
                                                            border: '1px solid var(--color-border)',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center'
                                                        }}>
                                                            <StepIcon size={16} style={{ color: demo.color }} />
                                                        </div>
                                                        <span style={{
                                                            fontSize: '0.7rem',
                                                            color: 'var(--color-text-dim)',
                                                            textAlign: 'center',
                                                            fontFamily: 'var(--font-mono)'
                                                        }}>
                                                            {step.label}
                                                        </span>
                                                    </div>
                                                    {stepIndex < demo.steps.length - 1 && (
                                                        <ArrowRight size={14} style={{ color: 'var(--color-border)', flexShrink: 0 }} />
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}
                                    </div>

                                    <Link to={demo.path}>
                                        <button className="btn btn-primary" style={{ width: '100%' }}>
                                            <Icon size={18} />
                                            Try Demo
                                        </button>
                                    </Link>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>

                {/* PPE Detection Teaser */}
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 1.1 }}
                    style={{ marginTop: '2rem' }}
                >
                    <div className="card" style={{
                        background: 'var(--color-bg)',
                        border: '2px dashed var(--color-border)',
                        textAlign: 'center',
                        padding: '2rem'
                    }}>
                        <HardHat size={32} style={{ color: 'var(--color-warning)', marginBottom: '1rem' }} />
                        <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '0.5rem' }}>
                            PPE Detection System
                        </h3>
                        <p style={{ color: 'var(--color-text-dim)', fontSize: '0.9rem' }}>
                            Workplace safety compliance monitoring with automated alerts — Coming Soon
                        </p>
                    </div>
                </motion.div>
            </section>

            {/* Features Section */}
            <section style={{ marginBottom: '4rem' }}>
                <h2 style={{
                    fontSize: '1.5rem',
                    fontWeight: '700',
                    marginBottom: '2rem',
                    textAlign: 'center'
                }}>
                    Key Capabilities
                </h2>
                <div className="feature-grid">
                    {features.map((feature, index) => {
                        const Icon = feature.icon;
                        return (
                            <motion.div
                                key={feature.title}
                                className="feature-card"
                                initial={{ y: 20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 1.2 + index * 0.1 }}
                            >
                                <Icon className="feature-icon" />
                                <h3 className="feature-title">{feature.title}</h3>
                                <p className="feature-description">{feature.description}</p>
                            </motion.div>
                        );
                    })}
                </div>
            </section>

            {/* CTA Section */}
            <section style={{
                padding: '3rem',
                background: 'var(--color-surface)',
                borderRadius: '16px',
                border: '1px solid var(--color-border)',
                textAlign: 'center'
            }}>
                <h2 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '1rem' }}>
                    Ready to Get Started?
                </h2>
                <p style={{ color: 'var(--color-text-dim)', marginBottom: '2rem', fontSize: '1.125rem' }}>
                    Create your first event and experience AI-driven photo management.
                </p>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <Link to="/event-registration">
                        <button className="btn btn-primary">
                            <Camera size={20} />
                            Create Event
                        </button>
                    </Link>
                    <Link to="/attendance">
                        <button className="btn btn-secondary">
                            <Users size={20} />
                            Try Attendance
                        </button>
                    </Link>
                </div>
            </section>
        </motion.div>
    );
}

export default HomePage;
