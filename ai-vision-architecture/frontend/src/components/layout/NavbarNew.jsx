import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Camera, Home, Play, ChevronRight, Zap } from 'lucide-react';

const Navbar = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    // Handle scroll effect
    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Close mobile menu on route change
    useEffect(() => {
        setIsOpen(false);
    }, [location.pathname]);

    // Navigation Items
    const navItems = [
        { path: '#key', label: 'Key' },
        { path: '#how-it-works', label: 'How it works' },
        { path: '#features', label: 'Features' },
        { path: '#testimonials', label: 'Testimonials' },
        { path: '#faqs', label: 'FAQ\'s' },
        { path: '#contact', label: 'Contact Us' },
    ];

    const [isLoggedIn, setIsLoggedIn] = useState(false);

    useEffect(() => {
        const user = localStorage.getItem('organizer_user');
        setIsLoggedIn(!!user);
    }, [location.pathname]);

    const handleLogout = () => {
        localStorage.removeItem('organizer_user');
        setIsLoggedIn(false);
        navigate('/');
    };

    return (
        <header className={`navbar-fixed ${scrolled ? 'scrolled' : ''}`}>
            <div className="navbar-container">
                <div className="navbar-content">
                    {/* Logo Area */}
                    <div
                        className="navbar-brand"
                        onClick={() => navigate('/')}
                    >
                        <div className="brand-logo-custom">
                            <Camera color="white" size={32} strokeWidth={2.5} />
                            <span style={{ marginLeft: '10px', color: 'white', fontWeight: '800', fontSize: '1.5rem', letterSpacing: '-0.02em' }}>Aiden</span>
                        </div>
                    </div>

                    {/* Desktop Navigation */}
                    <nav className="navbar-desktop-nav">
                        {navItems.map((item) => (
                            <a
                                key={item.path}
                                href={item.path}
                                className="nav-link-custom"
                            >
                                {item.label}
                            </a>
                        ))}
                        
                        {isLoggedIn ? (
                            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                <button 
                                    onClick={() => {
                                        const uStr = localStorage.getItem('organizer_user');
                                        let dest = '/organizer/events';
                                        if (uStr) {
                                            const u = JSON.parse(uStr);
                                            if (u.role === 'admin' || u.username === 'superadmin' || u.email === 'superadmin@emc.com') {
                                                dest = '/admin/dashboard';
                                            }
                                        }
                                        navigate(dest);
                                    }}
                                    className="nav-link-custom"
                                    style={{ background: 'rgba(255,255,255,0.1)', padding: '0.6rem 1.2rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.2)' }}
                                >
                                    Dashboard
                                </button>
                                <button 
                                    onClick={handleLogout}
                                    style={{ background: '#F97316', color: 'white', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}
                                >
                                    Logout
                                </button>
                            </div>
                        ) : (
                            <button 
                                onClick={() => navigate('/organizer/login')}
                                style={{ background: '#F97316', color: 'white', border: 'none', padding: '0.6rem 2rem', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', boxShadow: '0 4px 14px 0 rgba(249, 115, 22, 0.39)' }}
                            >
                                Organizer Login
                            </button>
                        )}
                    </nav>

                    {/* Mobile Menu Button */}
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className="navbar-mobile-toggle"
                        aria-label="Toggle menu"
                    >
                        {isOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>
            </div>

            {/* Mobile Navigation Menu */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="navbar-mobile-menu"
                    >
                        <div className="mobile-menu-content">
                            {navItems.map((item) => (
                                <a
                                    key={item.path}
                                    href={item.path}
                                    className="mobile-nav-link-custom"
                                    onClick={() => setIsOpen(false)}
                                >
                                    <div className="flex items-center gap-3">
                                        {item.label}
                                    </div>
                                    <ChevronRight size={16} className="chevron" />
                                </a>
                            ))}
                            
                            {isLoggedIn ? (
                                <>
                                    <a
                                        href="#dashboard"
                                        className="mobile-nav-link-custom"
                                        onClick={(e) => { 
                                            e.preventDefault();
                                            const uStr = localStorage.getItem('organizer_user');
                                            let dest = '/organizer/events';
                                            if (uStr) {
                                                const u = JSON.parse(uStr);
                                                if (u.role === 'admin' || u.username === 'superadmin' || u.email === 'superadmin@emc.com') {
                                                    dest = '/admin/dashboard';
                                                }
                                            }
                                            navigate(dest); 
                                            setIsOpen(false); 
                                        }}
                                        style={{ color: '#F97316', fontWeight: '700' }}
                                    >
                                        <div className="flex items-center gap-3">Dashboard</div>
                                        <ChevronRight size={16} />
                                    </a>
                                    <button
                                        onClick={handleLogout}
                                        className="mobile-nav-link-custom"
                                        style={{ border: 'none', background: 'transparent', width: '100%', textAlign: 'left', cursor: 'pointer', color: '#EF4444' }}
                                    >
                                        <div className="flex items-center gap-3">Logout</div>
                                    </button>
                                </>
                            ) : (
                                <a
                                    href="/organizer/login"
                                    className="mobile-nav-link-custom"
                                    onClick={(e) => { e.preventDefault(); navigate('/organizer/login'); setIsOpen(false); }}
                                    style={{ background: '#F97316', color: 'white', marginTop: '1rem', borderRadius: '10px', border: 'none' }}
                                >
                                    <div className="flex items-center gap-3">Organizer Login</div>
                                </a>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <style>
                {`
                .navbar-fixed {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    z-index: 1000;
                    transition: all 0.3s ease;
                    height: 90px;
                    background: transparent;
                }
                
                .navbar-fixed.scrolled {
                    background: rgba(0, 0, 0, 0.4);
                    backdrop-filter: blur(10px);
                    height: 70px;
                }

                .navbar-container {
                    max-width: 1400px;
                    margin: 0 auto;
                    padding: 0 4rem;
                    height: 100%;
                }

                .navbar-content {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    height: 100%;
                }

                .navbar-brand {
                    display: flex;
                    align-items: center;
                    cursor: pointer;
                }

                .brand-logo-custom {
                    display: flex;
                    align-items: center;
                    filter: drop-shadow(0 0 8px rgba(0,0,0,0.2));
                }

                .navbar-desktop-nav {
                    display: none;
                    align-items: center;
                    gap: 3rem;
                }

                @media (min-width: 768px) {
                    .navbar-desktop-nav {
                        display: flex;
                    }
                }

                .nav-link-custom {
                    font-size: 1.15rem;
                    font-weight: 500;
                    color: white;
                    text-decoration: none;
                    transition: all 0.2s ease;
                    text-shadow: 0 2px 4px rgba(0,0,0,0.3);
                }

                .nav-link-custom:hover {
                    opacity: 0.8;
                }

                .navbar-mobile-toggle {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 0.5rem;
                    border: none;
                    background: transparent;
                    color: white;
                    cursor: pointer;
                }

                @media (min-width: 768px) {
                    .navbar-mobile-toggle {
                        display: none;
                    }
                }

                .navbar-mobile-menu {
                    background: rgba(0, 0, 0, 0.9);
                    backdrop-filter: blur(10px);
                    position: absolute;
                    top: 100%;
                    left: 0;
                    right: 0;
                }

                .mobile-nav-link-custom {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 1rem;
                    color: white;
                    text-decoration: none;
                    border-bottom: 1px solid rgba(255,255,255,0.1);
                }
                `}
            </style>
        </header>
    );
};

export default Navbar;
