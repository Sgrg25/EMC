import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const LaptopPhoto = '/images/WhatsApp Image 2026-03-26 at 1.47.37 PM.jpeg';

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

const GalleryIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2"/>
        <circle cx="8.5" cy="8.5" r="1.5"/>
        <polyline points="21 15 16 10 5 21"/>
    </svg>
);

const ShareIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="18" cy="5" r="3"/>
        <circle cx="6" cy="12" r="3"/>
        <circle cx="18" cy="19" r="3"/>
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
    </svg>
);

const DownloadIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
);

function ViewGallery({ isAnimating = false, handleInteraction, showLoginHint }) {
    const navigate = useNavigate();

    const disabledStyle = { cursor: 'not-allowed' };

    const btnBase = {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        padding: '10px 24px',
        borderRadius: '999px',
        fontWeight: '700',
        fontSize: '1rem',
        cursor: 'pointer',
        fontFamily: 'inherit',
        width: '100%',
    };

    return (
        <div className="setup-grid">
            <motion.div className="setup-image-box" {...slideInLeft}>
                <img src={LaptopPhoto} alt="Gallery browsing on laptop" />
                <h3>View Your Gallery</h3>
                <p>Browse, Share, download!!</p>
            </motion.div>

            <motion.div
                className="event-form"
                {...slideInRight}
                style={{ display: 'flex', flexDirection: 'column', gap: '14px', justifyContent: 'center', position: 'relative' }}
                onClick={handleInteraction}
            >
                <div>
                    <h3 style={{ fontFamily: 'Sora, sans-serif', fontSize: '1.6rem', fontWeight: '700', margin: '0 0 8px', color: '#232323' }}>
                        View Your Gallery
                    </h3>
                    <p style={{ color: '#666', fontSize: '1rem', margin: '0 0 18px', lineHeight: '1.5' }}>
                        Browse your photos in a gallery, make a collage of your memories, and download them anytime.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); handleInteraction(); }}
                    style={{ ...btnBase, background: '#f5821f', color: '#fff', border: 'none', ...disabledStyle }}
                >
                    <GalleryIcon /> View Gallery
                </button>

                <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); handleInteraction(); }}
                    style={{ ...btnBase, background: '#fff', color: '#f5821f', border: '1.5px solid #f5821f', ...disabledStyle }}
                >
                    <ShareIcon /> Share Photo
                </button>

                <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); handleInteraction(); }}
                    style={{ ...btnBase, background: '#fff', color: '#f5821f', border: '1.5px solid #f5821f', ...disabledStyle }}
                >
                    <DownloadIcon /> Download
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

export default ViewGallery;
