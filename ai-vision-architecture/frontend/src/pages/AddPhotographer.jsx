import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, User, Building, Camera, ArrowLeft, Home, XCircle, CheckCircle2 } from 'lucide-react';
import '../landing.css';
import { useToast } from '../context/ToastContext';

// --- Shared Components (Mature SaaS) ---

const ValidationErrorOverlay = ({ message, onClose }) => (
    <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(4px)',
            zIndex: 9999,
            display: 'flex',
            justifyContent: 'flex-end',
            padding: '2.5rem'
        }}
    >
        <motion.div
            initial={{ x: 50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            style={{
                backgroundColor: 'white',
                borderRadius: '24px',
                padding: '1.5rem 2rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1.5rem',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                border: '1px solid #FEE2E2',
                maxWidth: '420px',
                height: 'fit-content',
                position: 'relative',
                marginTop: '1rem'
            }}
        >
            <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#FEE2E2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#EF4444',
                flexShrink: 0
            }}>
                <XCircle size={36} strokeWidth={2.5} />
            </div>
            <div style={{ flex: 1 }}>
                <h3 style={{
                    color: '#EF4444',
                    fontSize: '1.5rem',
                    fontWeight: '800',
                    margin: '0 0 4px 0',
                    fontFamily: '"Outfit", sans-serif'
                }}>Error</h3>
                <p style={{
                    color: '#64748B',
                    fontSize: '1.05rem',
                    fontWeight: '600',
                    margin: 0,
                    lineHeight: '1.4'
                }}>{message || "Please Fill All The Details"}</p>
            </div>
        </motion.div>
    </motion.div>
);

const SuccessOverlay = ({ message, onClose }) => (
    <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(4px)',
            zIndex: 9999,
            display: 'flex',
            justifyContent: 'flex-end',
            padding: '2.5rem'
        }}
    >
        <motion.div
            initial={{ x: 50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            style={{
                backgroundColor: 'white',
                borderRadius: '24px',
                padding: '1.5rem 2rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1.5rem',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                border: '1px solid #DCFCE7',
                maxWidth: '420px',
                height: 'fit-content',
                position: 'relative',
                marginTop: '1rem'
            }}
        >
            <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#DCFCE7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#22C55E',
                flexShrink: 0
            }}>
                <CheckCircle2 size={36} strokeWidth={2.5} />
            </div>
            <div style={{ flex: 1 }}>
                <h3 style={{
                    color: '#22C55E',
                    fontSize: '1.5rem',
                    fontWeight: '800',
                    margin: '0 0 4px 0',
                    fontFamily: '"Outfit", sans-serif'
                }}>Success</h3>
                <p style={{
                    color: '#64748B',
                    fontSize: '1.05rem',
                    fontWeight: '600',
                    margin: 0,
                    lineHeight: '1.4'
                }}>{message || "Photographer Added Successfully"}</p>
            </div>
        </motion.div>
    </motion.div>
);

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
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validation
        if (!formData.name || !formData.organization || !formData.email || !formData.password) {
            setError("Please Fill The Data");
            return;
        }

        setLoading(true);
        setError(null);
        setSuccess(false);

        try {
            const { organizerAPI } = await import('../services/api.js');
            const result = await organizerAPI.register({ ...formData, role: 'photographer' });

            if (result.status === 'success') {
                setSuccess(true);
                setTimeout(() => {
                    navigate('/organizer/events');
                }, 2000);
            } else {
                throw new Error(result.message || 'Failed to add photographer');
            }
        } catch (err) {
            console.error(err);
            setError(err.message || "Failed to add photographer");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <AnimatePresence>
                {error && <ValidationErrorOverlay message={error} onClose={() => setError(null)} />}
                {success && <SuccessOverlay onClose={() => setSuccess(false)} />}
            </AnimatePresence>
            <div style={{
                minHeight: '100vh',
                width: '100%',
                backgroundColor: '#FFFFFF',
                color: '#1E293B',
                display: 'flex',
                flexDirection: 'column',
                fontFamily: '"Inter", -apple-system, system-ui, sans-serif',
                position: 'relative',
                overflowX: 'hidden'
            }}>
                {/* Top Most Header with Logo and Home */}
                <header style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1.5rem 2.5rem',
                    backgroundColor: 'white',
                    zIndex: 20
                }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                        <img
                            src="/images/logo.png"
                            alt="Logo"
                            style={{
                                height: '45px',
                                width: 'auto',
                                objectFit: 'contain'
                            }}
                        />
                    </div>
                    <button
                        onClick={() => navigate('/')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            backgroundColor: '#F97316',
                            color: 'white',
                            padding: '0.6rem 1.25rem',
                            borderRadius: '10px',
                            border: 'none',
                            fontWeight: '700',
                            fontSize: '0.9rem',
                            cursor: 'pointer',
                            boxShadow: '0 4px 6px -1px rgba(249, 115, 22, 0.2)',
                            transition: 'all 0.2s'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#EA580C'}
                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#F97316'}
                    >
                        <Home size={18} /> Home
                    </button>
                </header>

                <div style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    padding: '2rem',
                    backgroundColor: '#FFFFFF',
                    position: 'relative'
                }}>
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        style={{
                            width: '100%',
                            maxWidth: '640px',
                            backgroundColor: 'white',
                            borderRadius: '24px',
                            border: '1.5px solid #FED7AA',
                            padding: '3.5rem',
                            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
                            position: 'relative'
                        }}
                    >
                        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                            <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: '1.5rem',
                                color: '#F97316'
                            }}>
                                <Camera size={48} strokeWidth={2.5} />
                            </div>
                            <h2 style={{ fontSize: '2.2rem', fontWeight: '800', color: '#1E293B', marginBottom: '0.5rem', fontFamily: '"Outfit", sans-serif' }}>
                                Add Photographer
                            </h2>
                            <p style={{ color: '#64748B', fontSize: '1rem', fontWeight: '600' }}>
                                Create A Account For A Staff Member To Upload Event Photos.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>
                                    Full Name *
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <User size={20} style={{ position: 'absolute', left: '1.1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                    <input
                                        type="text"
                                        name="name"
                                        placeholder="Enter full name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        style={{ width: '100%', padding: '1.1rem 1.1rem 1.1rem 3.2rem', borderRadius: '12px', border: '1.5px solid #E2E8F0', fontSize: '1rem', background: '#fff', outline: 'none', transition: 'all 0.2s' }}
                                        onFocus={(e) => { e.target.style.borderColor = '#F97316'; e.target.style.boxShadow = '0 0 0 4px rgba(249,115,22,0.1)'; }}
                                        onBlur={(e) => { e.target.style.borderColor = '#E2E8F0'; e.target.style.boxShadow = 'none'; }}
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>
                                    Organization / Studio *
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <Building size={20} style={{ position: 'absolute', left: '1.1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                    <input
                                        type="text"
                                        name="organization"
                                        placeholder="Enter organization"
                                        value={formData.organization}
                                        onChange={handleChange}
                                        style={{ width: '100%', padding: '1.1rem 1.1rem 1.1rem 3.2rem', borderRadius: '12px', border: '1.5px solid #E2E8F0', fontSize: '1rem', background: '#fff', outline: 'none', transition: 'all 0.2s' }}
                                        onFocus={(e) => { e.target.style.borderColor = '#F97316'; e.target.style.boxShadow = '0 0 0 4px rgba(249,115,22,0.1)'; }}
                                        onBlur={(e) => { e.target.style.borderColor = '#E2E8F0'; e.target.style.boxShadow = 'none'; }}
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>
                                    Email Address *
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <Mail size={20} style={{ position: 'absolute', left: '1.1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                    <input
                                        type="email"
                                        name="email"
                                        placeholder="Enter email address"
                                        value={formData.email}
                                        onChange={handleChange}
                                        style={{ width: '100%', padding: '1.1rem 1.1rem 1.1rem 3.2rem', borderRadius: '12px', border: '1.5px solid #E2E8F0', fontSize: '1rem', background: '#fff', outline: 'none', transition: 'all 0.2s' }}
                                        onFocus={(e) => { e.target.style.borderColor = '#F97316'; e.target.style.boxShadow = '0 0 0 4px rgba(249,115,22,0.1)'; }}
                                        onBlur={(e) => { e.target.style.borderColor = '#E2E8F0'; e.target.style.boxShadow = 'none'; }}
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>
                                    Temporary Password *
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <Lock size={20} style={{ position: 'absolute', left: '1.1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                    <input
                                        type="password"
                                        name="password"
                                        placeholder="Create a temporary password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        style={{ width: '100%', padding: '1.1rem 1.1rem 1.1rem 3.2rem', borderRadius: '12px', border: '1.5px solid #E2E8F0', fontSize: '1rem', background: '#fff', outline: 'none', transition: 'all 0.2s' }}
                                        onFocus={(e) => { e.target.style.borderColor = '#F97316'; e.target.style.boxShadow = '0 0 0 4px rgba(249,115,22,0.1)'; }}
                                        onBlur={(e) => { e.target.style.borderColor = '#E2E8F0'; e.target.style.boxShadow = 'none'; }}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '2rem', marginTop: '1rem', justifyContent: 'center' }}>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    style={{
                                        minWidth: '200px',
                                        padding: '1rem 2rem',
                                        borderRadius: '100px',
                                        backgroundColor: '#F97316',
                                        color: 'white',
                                        border: 'none',
                                        fontWeight: '700',
                                        fontSize: '1.1rem',
                                        cursor: loading ? 'not-allowed' : 'pointer',
                                        boxShadow: '0 10px 15px -3px rgba(249, 115, 22, 0.3)',
                                        transition: 'all 0.2s',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '0.75rem'
                                    }}
                                    onMouseOver={(e) => { if (!loading) e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 15px 20px -5px rgba(249, 115, 22, 0.4)'; }}
                                    onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(249, 115, 22, 0.3)'; }}
                                >
                                    {loading ? 'Creating...' : 'Add Photographer'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => navigate('/organizer/events')}
                                    style={{
                                        minWidth: '200px',
                                        padding: '1rem 2rem',
                                        borderRadius: '100px',
                                        backgroundColor: 'white',
                                        color: '#F97316',
                                        border: '2px solid #F97316',
                                        fontWeight: '700',
                                        fontSize: '1.1rem',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s'
                                    }}
                                    onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#FFF7ED'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                                    onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'white'; e.currentTarget.style.transform = 'translateY(0)'; }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            </div>
        </>
    );
};

export default AddPhotographer;