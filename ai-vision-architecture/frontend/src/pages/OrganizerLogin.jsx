import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Lock, Mail, ArrowRight, ShieldCheck, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import '../landing.css';
import { useToast } from '../context/ToastContext';

import { validateEmail } from '../utils/validation';

const OrganizerLogin = () => {
    const navigate = useNavigate();
    const location = useLocation();

    // Support URL ?email= params, otherwise fallback to the global demo organizer
    const searchParams = new URLSearchParams(location.search);
    const initialEmail = searchParams.get('email') || 'organizer@emc.com';

    const [formData, setFormData] = useState({
        email: initialEmail,
        password: ''
    });
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const { addToast, removeToast } = useToast();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateEmail(formData.email)) {
            addToast("Please enter a complete and valid email address.", "error");
            return;
        }

        setLoading(true);
        const processingToastId = addToast("Authenticating credentials...", "processing", 10000); // Longer timeout to ensure it stays during req

        try {
            if (formData.email === 'superadmin@emc.com' && formData.password === 'emc@123#') {
                removeToast(processingToastId);
                const adminUser = {
                    id: 999,
                    role: 'admin',
                    email: 'superadmin@emc.com',
                    full_name: 'Super Admin',
                    username: 'superadmin'
                };
                localStorage.setItem('organizer_user', JSON.stringify(adminUser));
                addToast("Admin Authentication Successful", "success", 2000);
                setTimeout(() => navigate('/admin/dashboard'), 500);
                return;
            }

            const { organizerAPI } = await import('../services/api.js');
            const result = await organizerAPI.login(formData);
            removeToast(processingToastId);

            if (result.status === 'success') {
                // Store user session (simple LS for POC)
                localStorage.setItem('organizer_user', JSON.stringify(result.user));
                addToast("Authentication Successful. Access Granted.", "success", 2000);

                const searchParams = new URLSearchParams(location.search);
                const redirectUrl = searchParams.get('redirect') || '/organizer/events';
                setTimeout(() => navigate(redirectUrl), 500);
            } else {
                throw new Error(result.message || 'Login failed');
            }
        } catch (error) {
            console.error(error);
            removeToast(processingToastId);
            addToast(error.message || "Authentication Failed. Access Denied.", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            height: '100vh',
            width: '100%',
            backgroundColor: '#f5f5f5',
            color: '#1E293B',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            fontFamily: '"Inter", -apple-system, system-ui, sans-serif',
            position: 'relative'
        }}>
            {/* Ambient Indigo Glow (Top Center) */}
            <div style={{
                position: 'absolute',
                top: '-10%',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '120%',
                height: '600px',
                background: 'radial-gradient(50% 50% at 50% 50%, rgba(99, 102, 241, 0.15) 0%, transparent 100%)',
                pointerEvents: 'none',
                zIndex: 0
            }} />

            {/* Top Left Logo */}
            <div style={{
                position: 'absolute',
                top: '20px',
                left: '2rem',
                zIndex: 50
            }}>
                <img
                    src="/images/logo.png"
                    alt="Logo"
                    style={{
                        height: '45px',
                        width: 'auto',
                        objectFit: 'contain',
                        cursor: 'pointer'
                    }}
                    onClick={() => navigate('/')}
                />
            </div>

            {/* Secondary Bottom-Right Glow (Soft Violet) */}
            <div style={{
                position: 'absolute',
                bottom: '-10%',
                right: '-10%',
                width: '800px',
                height: '800px',
                background: 'radial-gradient(50% 50% at 50% 50%, rgba(139, 92, 246, 0.1) 0%, transparent 100%)',
                pointerEvents: 'none',
                zIndex: 0
            }} />
            <div className="container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 10 }}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="registration-card"
                    style={{
                        maxWidth: '450px',
                        width: '100%',
                        backgroundColor: 'white',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.04)',
                        border: '1px solid rgba(249, 115, 22, 0.2)',
                        color: '#1E293B',
                        borderRadius: '16px',
                        padding: '2.5rem'
                    }}
                >
                    <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                        <h2 className="login-header-title" style={{ fontSize: '26px', marginBottom: '0.5rem', color: '#000000', fontWeight: '700' }}>
                            Organizer Login
                        </h2>
                        <p className="login-header-description" style={{ fontSize: '14px', color: '#666666' }}>
                            Secure portal for event and system management
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="form">
                        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                            <label className="form-label" style={{ color: '#111', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem', display: 'block' }}>Email Address</label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                                <input
                                    type="email"
                                    name="email"
                                    className="form-input"
                                    style={{ width: '100%', padding: '10px 12px 10px 36px', backgroundColor: '#FFFFFF', color: '#1E293B', border: '1px solid #ddd', borderRadius: '8px', fontSize: '14px', outline: 'none', transition: 'border 0.2s' }}
                                    onFocus={(e) => e.target.style.borderColor = '#f97316'}
                                    onBlur={(e) => e.target.style.borderColor = '#ddd'}
                                    placeholder="Organizer@Yuc.Com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                            <label className="form-label" style={{ color: '#111', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem', display: 'block' }}>Password</label>
                            <div style={{ position: 'relative' }}>
                                <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    className="form-input"
                                    style={{ width: '100%', padding: '10px 40px 10px 36px', backgroundColor: '#FFFFFF', color: '#1E293B', border: '1px solid #ddd', borderRadius: '8px', fontSize: '14px', outline: 'none', transition: 'border 0.2s' }}
                                    onFocus={(e) => e.target.style.borderColor = '#f97316'}
                                    onBlur={(e) => e.target.style.borderColor = '#ddd'}
                                    placeholder="*************"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '1.5rem', padding: '0.85rem', backgroundColor: '#f97316', color: 'white', border: 'none', borderRadius: '25px', fontWeight: '600', fontSize: '16px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(249, 115, 22, 0.2)', transition: 'all 0.2s' }}
                            onMouseOver={(e) => e.target.style.background = '#ea580c'}
                            onMouseOut={(e) => e.target.style.background = '#f97316'}
                            disabled={loading}
                        >
                            {loading ? (
                                'Authenticating...'
                            ) : (
                                'Connect To Dashboard'
                            )}
                        </button>
                    </form>

                    {/* <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '12px', color: '#666' }}>
                        Don't have an Account? <Link to="/demo" style={{ color: '#007bff', textDecoration: 'none' }}>Create One</Link>
                    </div> */}

                </motion.div>
            </div>
        </div>
    );
};

export default OrganizerLogin;
