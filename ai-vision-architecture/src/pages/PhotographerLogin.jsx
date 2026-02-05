import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Camera } from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import TypingText from '../components/TypingText';
import { useToast } from '../context/ToastContext';
import AILoader from '../components/ui/AILoader';

const PhotographerLogin = () => {
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        // addToast("Verifying media credentials...", "processing");

        try {
            const { photographerAPI } = await import('../services/api.js');
            const result = await photographerAPI.login(formData);

            if (result.status === 'success') {
                localStorage.setItem('photographer_user', JSON.stringify(result.user));
                addToast("Credentials Verified. Access Granted.", "success");
                setTimeout(() => navigate('/photographer/dashboard'), 500);
            } else {
                throw new Error(result.message || 'Login failed');
            }
        } catch (error) {
            console.error(error);
            addToast(error.message || "Access Denied. Invalid Credentials.", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="landing-page">
            <HeroBackground />

            <AILoader
                active={loading}
                text="VERIFYING CREDENTIALS"
                subtext="Checking media database authorization..."
            />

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
                            <Camera size={32} className="text-primary" />
                        </motion.div>
                        <h2 className="section-title" style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>
                            Photographer Access
                        </h2>
                        <p className="hero-description" style={{ fontSize: '0.9rem' }}>
                            Upload high-res assets to the event cloud
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="form">
                        <div className="form-group">
                            <label className="form-label">Email or Username</label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                <input
                                    type="text"
                                    name="email"
                                    className="form-input"
                                    style={{ paddingLeft: '3rem' }}
                                    placeholder="Enter email or username"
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
                                    Open Upload Interface <ArrowRight size={18} style={{ marginLeft: '0.5rem' }} />
                                </>
                            )}
                        </button>
                    </form>

                    <div style={{ marginTop: '2rem', textAlign: 'center', borderTop: '1px solid hsl(var(--border))', paddingTop: '1.5rem' }}>
                        <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.9rem' }}>
                            First time here?{' '}
                            <Link to="/photographer/register" style={{ color: 'hsl(var(--foreground))', fontWeight: 'bold' }}>
                                Create Photographer Profile
                            </Link>
                        </p>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default PhotographerLogin;
