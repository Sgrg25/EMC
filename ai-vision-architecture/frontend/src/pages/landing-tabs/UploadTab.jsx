import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const PhoneMockup = '/images/event_upload_phone_mockup.png';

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

function UploadTab({ isAnimating = false, handleInteraction, showLoginHint }) {
    const fileInputRef = useRef(null);

    const disabledStyle = { cursor: 'not-allowed' };

    return (
        <div className="setup-grid">
            <motion.div className="setup-image-box" {...slideInLeft}>
                <img src={PhoneMockup} alt="Phone upload mockup" />
                <h3>Upload your Event Photos Instantly.</h3>
                <p>Add photos into albums for better organization.</p>
            </motion.div>

            <motion.div
                className="event-form"
                {...slideInRight}
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '20px',
                    minHeight: '220px',
                    position: 'relative'
                }}
                onClick={handleInteraction}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: 'none' }}
                />
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="56"
                    height="56"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#f5821f"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); handleInteraction(); }}
                    style={{
                        padding: '10px 32px',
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
                    Upload Photos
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
            </motion.div>
        </div>
    );
}

export default UploadTab;
