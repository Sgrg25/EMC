import React, { useState, useEffect, useRef, useCallback, forwardRef } from 'react';
import HTMLFlipBook from 'react-pageflip';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowLeft, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';

/* ─── Page Component (forwardRef required by react-pageflip) ─── */
const Page = forwardRef(({ photo, index, total, type, eventName }, ref) => {

    /* Cover */
    if (type === 'cover') {
        return (
            <div ref={ref} style={{ width: '100%', height: '100%', background: 'transparent' }}>
                <div style={{
                    width: '100%', height: '100%',
                    background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #020617 100%)',
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center',
                    position: 'relative', overflow: 'hidden',
                }}>
                    <h1 style={{
                        fontSize: '1.5rem', fontWeight: '700', color: 'rgba(255,255,255,0.7)',
                        textAlign: 'center', margin: 0, letterSpacing: '-0.01em',
                        lineHeight: '1.5', width: '100%',
                    }}>Your Moments in<br /><span style={{ color: 'rgba(255,255,255,0.95)', fontWeight: '800' }}>{eventName || 'This Event'}</span></h1>
                </div>
            </div>
        );
    }

    /* Back Cover */
    if (type === 'back') {
        return (
            <div ref={ref} style={{ width: '100%', height: '100%', background: 'transparent' }}>
                <div style={{
                    width: '100%', height: '100%',
                    background: 'linear-gradient(135deg, #020617 0%, #1E293B 50%, #0F172A 100%)',
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center',
                }}>
                    <div style={{
                        fontSize: '0.55rem', letterSpacing: '0.3em', textTransform: 'uppercase',
                        color: 'rgba(255,255,255,0.25)', fontWeight: '600', marginBottom: '0.5rem',
                    }}>The End</div>
                    <h2 style={{
                        fontSize: '1.2rem', fontWeight: '700', color: 'rgba(255,255,255,0.6)',
                        margin: 0,
                    }}>Thank You</h2>
                </div>
            </div>
        );
    }

    /* Photo Page — edge-to-edge */
    return (
        <div ref={ref} style={{
            width: '100%', height: '100%',
            background: '#0a0a0a',
            position: 'relative', overflow: 'hidden',
        }}>
            <img
                src={photo}
                alt={`Photo ${index + 1}`}
                style={{
                    width: '100%', height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                }}
            />
            {/* Subtle page number at bottom */}
            <div style={{
                position: 'absolute', bottom: '0.6rem', right: '0.8rem',
                fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)',
                fontWeight: '500', letterSpacing: '0.05em',
                textShadow: '0 1px 4px rgba(0,0,0,0.8)',
                pointerEvents: 'none',
            }}>
                {index + 1} / {total}
            </div>
        </div>
    );
});

Page.displayName = 'Page';

/* ─── Main Flipbook Manager ─── */
const FlipbookManager = ({ initialPhotos = [], onClose, backLabel = "Back", eventName = "" }) => {
    const [photos, setPhotos] = useState([]);
    const bookRef = useRef(null);
    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [isReady, setIsReady] = useState(false);
    const [dimensions, setDimensions] = useState({ width: 500, height: 400 });

    useEffect(() => {
        const filtered = initialPhotos.filter(p => !!p);
        setPhotos(filtered);
        setTotalPages(filtered.length + 2);
    }, [initialPhotos]);

    /* Calculate landscape book size to fill screen */
    useEffect(() => {
        const calc = () => {
            const topBar = 48;
            const bottomBar = 40;
            const vPad = 20;
            const hPad = 140; // room for nav arrows

            const availH = window.innerHeight - topBar - bottomBar - vPad;
            const availW = window.innerWidth - hPad;

            // Landscape: each page is wider than tall (4:3 per page)
            // The book shows one page at a time in portrait mode
            // We want landscape ratio ~4:3 per single page
            const pageRatio = 4 / 3; // width / height
            let pageH = availH;
            let pageW = pageH * pageRatio;

            // If the single page is too wide for half the screen, constrain
            if (pageW > availW / 1.2) {
                pageW = availW / 1.2;
                pageH = pageW / pageRatio;
            }

            pageW = Math.max(300, Math.min(pageW, 900));
            pageH = Math.max(220, Math.min(pageH, 700));

            setDimensions({ width: Math.round(pageW), height: Math.round(pageH) });
        };

        calc();
        window.addEventListener('resize', calc);
        return () => window.removeEventListener('resize', calc);
    }, []);

    const onFlip = useCallback((e) => setCurrentPage(e.data), []);
    const onInit = useCallback(() => setIsReady(true), []);
    const goNext = () => bookRef.current?.pageFlip()?.flipNext();
    const goPrev = () => bookRef.current?.pageFlip()?.flipPrev();

    /* Keyboard */
    useEffect(() => {
        const handleKey = (e) => {
            if (e.key === 'ArrowRight') goNext();
            else if (e.key === 'ArrowLeft') goPrev();
            else if (e.key === 'Escape') onClose?.();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [onClose]);

    const progress = totalPages > 1 ? currentPage / (totalPages - 1) : 0;

    /* Loading */
    if (photos.length === 0) {
        return (
            <div style={{
                position: 'fixed', inset: 0, zIndex: 2000,
                background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
                <Loader2 size={36} color="#6366F1" style={{ animation: 'flipbook-spin 1.5s linear infinite' }} />
                    <p style={{ color: '#94A3B8', marginTop: '1rem', fontSize: '0.9rem' }}>Loading your moments…</p>
            </div>
        );
    }

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 2000,
            background: '#000',
            display: 'flex', flexDirection: 'column',
            fontFamily: '"Inter", -apple-system, sans-serif',
            color: 'white', overflow: 'hidden',
        }}>

            {/* ═══ Minimal top bar ═══ */}
            <div style={{
                height: '48px', flexShrink: 0,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '0 1.25rem',
                background: 'rgba(0,0,0,0.6)',
                backdropFilter: 'blur(12px)',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                zIndex: 10,
            }}>
                <button
                    onClick={onClose}
                    style={{
                        background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)',
                        color: 'rgba(255,255,255,0.7)', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: '0.35rem',
                        fontSize: '0.82rem', fontWeight: '600',
                        padding: '0.35rem 0.8rem', borderRadius: '6px',
                        transition: 'all 0.2s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.15)'; e.currentTarget.style.color = 'white'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'rgba(255,255,255,0.7)'; }}
                >
                    <ArrowLeft size={15} /> {backLabel}
                </button>

                {/* Progress */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{
                        fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)',
                        fontWeight: '500', fontVariantNumeric: 'tabular-nums',
                    }}>
                        {currentPage + 1} / {totalPages}
                    </span>
                    <div style={{
                        width: '100px', height: '2px', borderRadius: '1px',
                        background: 'rgba(255,255,255,0.1)', overflow: 'hidden',
                    }}>
                        <div style={{
                            width: `${progress * 100}%`, height: '100%',
                            background: 'linear-gradient(90deg, #6366F1, #818CF8)',
                            transition: 'width 0.4s ease',
                            borderRadius: '1px',
                        }} />
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)',
                            cursor: 'pointer', padding: '0.3rem', borderRadius: '4px',
                            display: 'flex', transition: 'color 0.2s',
                        }}
                        onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
                        onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.4)'}
                    >
                        <X size={18} />
                    </button>
                </div>
            </div>

            {/* ═══ Book area ═══ */}
            <div style={{
                flex: 1, position: 'relative',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                overflow: 'hidden',
            }}>
                {/* The flipbook */}
                <div style={{
                    filter: 'drop-shadow(0 20px 50px rgba(0,0,0,0.5))',
                }}>
                    <HTMLFlipBook
                        ref={bookRef}
                        width={dimensions.width}
                        height={dimensions.height}
                        size="fixed"
                        minWidth={300}
                        maxWidth={900}
                        minHeight={220}
                        maxHeight={700}
                        maxShadowOpacity={0.5}
                        showCover={true}
                        mobileScrollSupport={true}
                        onFlip={onFlip}
                        onInit={onInit}
                        drawShadow={true}
                        flippingTime={600}
                        usePortrait={false}
                        startZIndex={0}
                        autoSize={false}
                        clickEventForward={false}
                        useMouseEvents={true}
                        swipeDistance={20}
                        showPageCorners={true}
                        disableFlipByClick={false}
                        className="flipbook-landscape"
                    >
                        <Page type="cover" total={photos.length} eventName={eventName} />
                        {photos.map((photo, idx) => (
                            <Page key={idx} photo={photo} index={idx} total={photos.length} type="photo" />
                        ))}
                        <Page type="back" total={photos.length} eventName={eventName} />
                    </HTMLFlipBook>
                </div>

                {/* Nav: Previous */}
                <button
                    onClick={goPrev}
                    disabled={currentPage === 0}
                    aria-label="Previous page"
                    style={{
                        position: 'absolute', left: 'clamp(0.5rem, 1.5vw, 1.5rem)',
                        top: '50%', transform: 'translateY(-50%)',
                        width: '44px', height: '44px', borderRadius: '50%',
                        background: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: 'white',
                        cursor: currentPage === 0 ? 'default' : 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.2s',
                        opacity: currentPage === 0 ? 0.2 : 0.7,
                    }}
                    onMouseEnter={e => {
                        if (currentPage !== 0) {
                            e.currentTarget.style.opacity = '1';
                            e.currentTarget.style.background = 'rgba(255,255,255,0.15)';
                        }
                    }}
                    onMouseLeave={e => {
                        e.currentTarget.style.opacity = currentPage === 0 ? '0.2' : '0.7';
                        e.currentTarget.style.background = 'rgba(255,255,255,0.08)';
                    }}
                >
                    <ChevronLeft size={22} />
                </button>

                {/* Nav: Next */}
                <button
                    onClick={goNext}
                    disabled={currentPage >= totalPages - 1}
                    aria-label="Next page"
                    style={{
                        position: 'absolute', right: 'clamp(0.5rem, 1.5vw, 1.5rem)',
                        top: '50%', transform: 'translateY(-50%)',
                        width: '44px', height: '44px', borderRadius: '50%',
                        background: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: 'white',
                        cursor: currentPage >= totalPages - 1 ? 'default' : 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.2s',
                        opacity: currentPage >= totalPages - 1 ? 0.2 : 0.7,
                    }}
                    onMouseEnter={e => {
                        if (currentPage < totalPages - 1) {
                            e.currentTarget.style.opacity = '1';
                            e.currentTarget.style.background = 'rgba(255,255,255,0.15)';
                        }
                    }}
                    onMouseLeave={e => {
                        e.currentTarget.style.opacity = currentPage >= totalPages - 1 ? '0.2' : '0.7';
                        e.currentTarget.style.background = 'rgba(255,255,255,0.08)';
                    }}
                >
                    <ChevronRight size={22} />
                </button>
            </div>

            {/* ═══ Bottom: page dots ═══ */}
            <div style={{
                height: '40px', flexShrink: 0,
                display: 'flex', justifyContent: 'center', alignItems: 'center',
                gap: '5px',
            }}>
                {Array.from({ length: Math.min(totalPages, 24) }).map((_, i) => {
                    const isActive = i === currentPage;
                    return (
                        <div
                            key={i}
                            style={{
                                width: isActive ? '20px' : '5px',
                                height: '5px',
                                borderRadius: '3px',
                                background: isActive ? '#6366F1' : 'rgba(255,255,255,0.15)',
                                transition: 'all 0.3s ease',
                                cursor: 'pointer',
                            }}
                            onClick={() => bookRef.current?.pageFlip()?.flip(i)}
                        />
                    );
                })}
                {totalPages > 24 && (
                    <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.3)', marginLeft: '6px' }}>
                        +{totalPages - 24}
                    </span>
                )}
            </div>

            {/* Hint */}
            <AnimatePresence>
                {isReady && currentPage === 0 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ delay: 1.5, duration: 0.6 }}
                        style={{
                            position: 'absolute', bottom: '3.5rem', left: '50%', transform: 'translateX(-50%)',
                            background: 'rgba(255,255,255,0.08)',
                            border: '1px solid rgba(255,255,255,0.08)',
                            backdropFilter: 'blur(10px)',
                            padding: '0.35rem 1rem',
                            borderRadius: '20px',
                            fontSize: '0.72rem',
                            color: 'rgba(255,255,255,0.4)',
                            display: 'flex', alignItems: 'center', gap: '0.35rem',
                            pointerEvents: 'none',
                        }}
                    >
                        <ChevronRight size={12} /> Drag or click to flip
                    </motion.div>
                )}
            </AnimatePresence>

            <style>{`
                @keyframes flipbook-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                .flipbook-landscape { margin: 0 auto; }
            `}</style>
        </div>
    );
};

export default FlipbookManager;
