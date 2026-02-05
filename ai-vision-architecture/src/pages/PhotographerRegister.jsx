import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, User, Building, ArrowRight, Camera } from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';

const PhotographerRegister = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        organization: '',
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

        try {
            const { organizerAPI } = await import('../services/api.js');
            // Reusing organizer registration for generic user creation
            const result = await organizerAPI.register(formData);

            if (result.status === 'success') {
                alert('Profile Created! Please login.');
                navigate('/photographer/login');
            } else {
                throw new Error(result.message || 'Registration failed');
            }
        } catch (error) {
            console.error(error);
            alert(error.message || "Registration failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="landing-page">
            <HeroBackground />
            <div className="container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 0', position: 'relative', zIndex: 10 }}>
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="registration-card"
                    style={{ maxWidth: '500px', width: '100%' }}
                >
                    <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                        <div style={{
                            display: 'inline-flex',
                            padding: '1rem',
                            borderRadius: '50%',
                            background: 'hsl(var(--secondary))',
                            marginBottom: '1.5rem',
                            border: '1px solid hsl(var(--border))'
                        }}>
                            <Camera size={32} className="text-primary" />
                        </div>
                        <h2 className="section-title" style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>
                            Join the Network
                        </h2>
                        <p className="hero-description" style={{ fontSize: '0.9rem' }}>
                            Register as a specialized media contributor
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="form">
                        <div className="form-group">
                            <label className="form-label">Full Name</label>
                            <div style={{ position: 'relative' }}>
                                <User size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                <input
                                    type="text"
                                    name="name"
                                    className="form-input"
                                    style={{ paddingLeft: '3rem' }}
                                    placeholder="Jane Lens"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Studio / Agency</label>
                            <div style={{ position: 'relative' }}>
                                <Building size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                <input
                                    type="text"
                                    name="organization"
                                    className="form-input"
                                    style={{ paddingLeft: '3rem' }}
                                    placeholder="Freelance / Studio X"
                                    value={formData.organization}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Email Address</label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                <input
                                    type="email"
                                    name="email"
                                    className="form-input"
                                    style={{ paddingLeft: '3rem' }}
                                    placeholder="jane@photos.com"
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
                                    placeholder="Create a strong password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn-primary"
                            style={{ width: '100%', justifyContent: 'center' }}
                            disabled={loading}
                        >
                            {loading ? 'Processing...' : 'Register Profile'}
                        </button>
                    </form>

                    <div style={{ marginTop: '2rem', textAlign: 'center', borderTop: '1px solid hsl(var(--border))', paddingTop: '1.5rem' }}>
                        <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.9rem' }}>
                            Already have an account?{' '}
                            <Link to="/photographer/login" style={{ color: 'hsl(var(--foreground))', fontWeight: 'bold' }}>
                                Login Here
                            </Link>
                        </p>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default PhotographerRegister;
