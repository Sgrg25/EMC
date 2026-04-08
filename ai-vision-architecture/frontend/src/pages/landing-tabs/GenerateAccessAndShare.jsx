import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const EventPhoto = '/images/WhatsApp Image 2026-03-26 at 1.52.03 PM.jpeg';

const slideInLeft = {
    initial: { opacity: 0, x: -50 },
    whileInView: { opacity: 1, x: 0 },
    viewport: { once: true },
    transition: { duration: 0.7, ease: 'easeOut' },
};

const slideInRight = {
    initial: { opacity: 0, x: 50 },
    whileInView: { opacity: 1, x: 0 },
    viewport: { once: true },
    transition: { duration: 0.7, ease: 'easeOut' },
};

function GenerateAccessAndShare({ isAnimating = false, handleInteraction, showLoginHint }) {
    const [link, setLink] = useState('');
    const [qrVisible, setQrVisible] = useState(false);

    const disabledStyle = { cursor: 'not-allowed' };

    return (
        <div className="setup-grid">
            <motion.div className="setup-image-box" {...slideInLeft}>
                <img src={EventPhoto} alt="Event materials" />
                <h3>Generate Access and Share QR code</h3>
                <p>Share a secure link so guests can instantly find their photos.</p>
            </motion.div>

            <motion.div {...slideInRight} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="event-form" style={{ display: 'flex', flexDirection: 'column', gap: '14px', position: 'relative' }} onClick={handleInteraction}>
                    <div>
                        <h3 style={{ fontFamily: 'Sora, sans-serif', fontSize: '1.6rem', fontWeight: '700', margin: '0 0 6px', color: '#232323' }}>
                            Share Your Event
                        </h3>
                        <p style={{ color: '#666', fontSize: '1rem', margin: '0 0 14px', lineHeight: '1.4' }}>
                            Share Your Event Link Or QR Code With Attendees.
                        </p>
                    </div>
                    <input
                        type="text"
                        placeholder="Https://Eventabc.Com/Abc"
                        value=""
                        readOnly
                        onFocus={handleInteraction}
                        style={{
                            width: '100%',
                            padding: '10px 14px',
                            border: '1.5px solid #ddd',
                            borderRadius: '8px',
                            fontSize: '0.95rem',
                            outline: 'none',
                            fontFamily: 'inherit',
                            backgroundColor: '#f0f0f0',
                            ...disabledStyle
                        }}
                    />
                    <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); handleInteraction(); }}
                        style={{
                            width: '100%',
                            padding: '10px',
                            background: '#f5821f',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '999px',
                            fontWeight: '700',
                            fontSize: '1rem',
                            fontFamily: 'inherit',
                            ...disabledStyle,
                        }}
                    >
                        Share Link
                    </button>
                    <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); handleInteraction(); }}
                        style={{
                            width: '100%',
                            padding: '10px',
                            background: '#fff',
                            color: '#f5821f',
                            border: '1.5px solid #f5821f',
                            borderRadius: '999px',
                            fontWeight: '700',
                            fontSize: '1rem',
                            fontFamily: 'inherit',
                            ...disabledStyle,
                        }}
                    >
                        Cancel
                    </button>
                    <AnimatePresence>
                        {showLoginHint && (
                            <motion.div
                                className="form-login-hint"
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            >
                                Please login as a Organizer or contact the team from the form below!
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {qrVisible && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '1.4rem', color: '#666' }}>↓</span>
                        <svg width="130" height="130" viewBox="0 0 130 130" xmlns="http://www.w3.org/2000/svg"
                            style={{ border: '2px solid #ddd', padding: '8px', borderRadius: '10px', background: '#fff' }}>
                            <rect width="130" height="130" fill="white"/>
                            {/* Top-left finder */}
                            <rect x="10" y="10" width="34" height="34" fill="black" rx="3"/>
                            <rect x="15" y="15" width="24" height="24" fill="white" rx="2"/>
                            <rect x="20" y="20" width="14" height="14" fill="black" rx="1"/>
                            {/* Top-right finder */}
                            <rect x="86" y="10" width="34" height="34" fill="black" rx="3"/>
                            <rect x="91" y="15" width="24" height="24" fill="white" rx="2"/>
                            <rect x="96" y="20" width="14" height="14" fill="black" rx="1"/>
                            {/* Bottom-left finder */}
                            <rect x="10" y="86" width="34" height="34" fill="black" rx="3"/>
                            <rect x="15" y="91" width="24" height="24" fill="white" rx="2"/>
                            <rect x="20" y="96" width="14" height="14" fill="black" rx="1"/>
                            {/* Data modules */}
                            <rect x="52" y="10" width="6" height="6" fill="black"/>
                            <rect x="62" y="10" width="6" height="6" fill="black"/>
                            <rect x="74" y="10" width="6" height="6" fill="black"/>
                            <rect x="52" y="20" width="6" height="6" fill="black"/>
                            <rect x="68" y="16" width="6" height="6" fill="black"/>
                            <rect x="74" y="20" width="6" height="6" fill="black"/>
                            <rect x="10" y="52" width="6" height="6" fill="black"/>
                            <rect x="22" y="52" width="6" height="6" fill="black"/>
                            <rect x="16" y="60" width="6" height="6" fill="black"/>
                            <rect x="52" y="52" width="6" height="6" fill="black"/>
                            <rect x="64" y="52" width="6" height="6" fill="black"/>
                            <rect x="58" y="60" width="6" height="6" fill="black"/>
                            <rect x="70" y="54" width="6" height="6" fill="black"/>
                            <rect x="80" y="52" width="6" height="6" fill="black"/>
                            <rect x="90" y="60" width="6" height="6" fill="black"/>
                            <rect x="100" y="52" width="6" height="6" fill="black"/>
                            <rect x="110" y="58" width="6" height="6" fill="black"/>
                            <rect x="52" y="86" width="6" height="6" fill="black"/>
                            <rect x="64" y="80" width="6" height="6" fill="black"/>
                            <rect x="58" y="90" width="6" height="6" fill="black"/>
                            <rect x="72" y="86" width="6" height="6" fill="black"/>
                            <rect x="80" y="80" width="6" height="6" fill="black"/>
                            <rect x="92" y="86" width="6" height="6" fill="black"/>
                            <rect x="104" y="90" width="6" height="6" fill="black"/>
                            <rect x="98" y="80" width="6" height="6" fill="black"/>
                            <rect x="110" y="98" width="6" height="6" fill="black"/>
                            <rect x="98" y="104" width="6" height="6" fill="black"/>
                        </svg>
                    </div>
                )}
            </motion.div>
        </div>
    );
}

export default GenerateAccessAndShare;
