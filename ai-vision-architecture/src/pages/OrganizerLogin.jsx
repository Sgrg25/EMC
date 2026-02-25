import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Lock, Mail, ArrowRight, ShieldCheck } from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import TypingText from '../components/TypingText';
import { useToast } from '../context/ToastContext';

const OrganizerLogin = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [loading, setLoading] = useState(false);
    const { addToast } = useToast();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        addToast("Authenticating credentials...", "processing");

        try {
            const { organizerAPI } = await import('../services/api.js');
            const result = await organizerAPI.login(formData);

            if (result.status === 'success') {
                // Store user session (simple LS for POC)
                localStorage.setItem('organizer_user', JSON.stringify(result.user));
                addToast("Authentication Successful. Access Granted.", "success");

                const searchParams = new URLSearchParams(location.search);
                const redirectUrl = searchParams.get('redirect') || '/organizer/dashboard';
                setTimeout(() => navigate(redirectUrl), 500);
            } else {
                throw new Error(result.message || 'Login failed');
            }
        } catch (error) {
            console.error(error);
            addToast(error.message || "Authentication Failed. Access Denied.", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="landing-page">
            <HeroBackground />
            <div className="container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 10 }}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="registration-card"
                    style={{ maxWidth: '450px', width: '100%' }}
                >
                    <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 200, damping: 15 }}
                            style={{
                                display: 'inline-flex',
                                padding: '1rem',
                                borderRadius: '50%',
                                background: 'hsl(var(--secondary))',
                                marginBottom: '1.5rem',
                                border: '1px solid hsl(var(--border))'
                            }}
                        >
                            <ShieldCheck size={32} className="text-primary" />
                        </motion.div>
                        <h2 className="section-title" style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>
                            Organizer Access
                        </h2>
                        <p className="hero-description" style={{ fontSize: '0.9rem' }}>
                            Secure portal for event management and distribution
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="form">
                        <div className="form-group">
                            <label className="form-label">Email Address</label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                <input
                                    type="email"
                                    name="email"
                                    className="form-input"
                                    style={{ paddingLeft: '3rem' }}
                                    placeholder="organizer@company.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Password</label>
                            <div style={{ position: 'relative' }}>
                                <Lock size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                <input
                                    type="password"
                                    name="password"
                                    className="form-input"
                                    style={{ paddingLeft: '3rem' }}
                                    placeholder="••••••••"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn-primary"
                            style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}
                            disabled={loading}
                        >
                            {loading ? (
                                'Authenticating...'
                            ) : (
                                <>
                                    Connect to Dashboard <ArrowRight size={18} style={{ marginLeft: '0.5rem' }} />
                                </>
                            )}
                        </button>
                    </form>

                    <div style={{ marginTop: '2rem', textAlign: 'center', borderTop: '1px solid hsl(var(--border))', paddingTop: '1.5rem' }}>
                        <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.9rem' }}>
                            New to the platform?{' '}
                            <Link to="/organizer/register" style={{ color: 'hsl(var(--foreground))', fontWeight: 'bold' }}>
                                Register Organization
                            </Link>
                        </p>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default OrganizerLogin;
