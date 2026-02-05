import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, User, Building, Camera, ArrowLeft } from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import { useToast } from '../context/ToastContext';

const AddPhotographer = () => {
    const navigate = useNavigate();
    const { addToast } = useToast();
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
            // Using generic register for now, but specifying role
            const result = await organizerAPI.register({ ...formData, role: 'photographer' });

            if (result.status === 'success') {
                addToast('Photographer added successfully!', 'success');
                navigate('/organizer/events');
            } else {
                throw new Error(result.message || 'Failed to add photographer');
            }
        } catch (error) {
            console.error(error);
            addToast(error.message || "Failed to add photographer", "error");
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
                    style={{ maxWidth: '500px', width: '100%', position: 'relative' }}
                >
                    <button
                        onClick={() => navigate('/organizer/events')}
                        style={{
                            position: 'absolute',
                            top: '1.5rem',
                            left: '1.5rem',
                            background: 'transparent',
                            border: 'none',
                            color: 'hsl(var(--muted-foreground))',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                        }}
                    >
                        <ArrowLeft size={20} />
                        Back
                    </button>

                    <div style={{ textAlign: 'center', marginBottom: '2rem', marginTop: '1rem' }}>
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
                            Add Photographer
                        </h2>
                        <p className="hero-description" style={{ fontSize: '0.9rem' }}>
                            Create a new photographer account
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
                                    placeholder="Enter full name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Organization / Studio</label>
                            <div style={{ position: 'relative' }}>
                                <Building size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                <input
                                    type="text"
                                    name="organization"
                                    className="form-input"
                                    style={{ paddingLeft: '3rem' }}
                                    placeholder="Enter organization"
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
                                    placeholder="Enter email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Temporary Password</label>
                            <div style={{ position: 'relative' }}>
                                <Lock size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))' }} />
                                <input
                                    type="password"
                                    name="password"
                                    className="form-input"
                                    style={{ paddingLeft: '3rem' }}
                                    placeholder="Create temporary password"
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
                            {loading ? 'Adding...' : 'Add Photographer'}
                        </button>
                    </form>
                </motion.div>
            </div>
        </div>
    );
};

export default AddPhotographer;
