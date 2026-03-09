import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Layout, Grid, Image as ImageIcon, Download, Share2, Layers, Maximize, ArrowLeft, Loader2 } from 'lucide-react';
import { toPng } from 'html-to-image';
import { saveAs } from 'file-saver';
import { useToast } from '../../../../context/ToastContext';

const TOKENS = {
    colors: {
        primary: '#6366F1', // Indigo-500
        primaryHover: '#4F46E5', // Indigo-600
        background: '#F8FAFC', // Slate-50
        surface: '#FFFFFF',
        border: '#E2E8F0', // Slate-200
        text: '#1E293B', // Slate-800
        textDim: '#64748B', // Slate-500
        success: '#10B981', // Emerald-500
        danger: '#EF4444' // Red-500
    }
};

const LAYOUTS = [
    { id: 'grid-2', label: '2 Column', icon: Grid, columns: 2 },
    { id: 'grid-3', label: '3 Column', icon: Grid, columns: 3 },
    { id: 'grid-4', label: '4 Column', icon: Grid, columns: 4 },
    { id: 'masonry', label: 'Masonry', icon: Layers, isMasonry: true },
    { id: 'featured', label: 'Featured', icon: Layout, isFeatured: true },
];

const CollageImage = ({ url }) => {
    const [error, setError] = useState(false);
    return (
        <img 
            src={url} 
            crossOrigin={error ? null : "anonymous"} 
            onError={() => {
                if (!error) {
                    console.warn("Collage: CORS load failed, retrying without crossOrigin", url.substring(0, 50));
                    setError(true);
                }
            }}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
            alt="" 
        />
    );
};

const CollageManager = ({ initialPhotos = [], onClose, backLabel = "Back" }) => {
    const [selectedLayoutId, setSelectedLayoutId] = useState('grid-3');
    const [photos, setPhotos] = useState([]);
    const [gap, setGap] = useState(16);
    const [isExporting, setIsExporting] = useState(false);
    const { addToast } = useToast();
    const collageRef = useRef(null);

    // Load images
    useEffect(() => {
        // Just use the URLs directly for now, filter out invalid ones if needed
        setPhotos(initialPhotos.filter(p => !!p));
    }, [initialPhotos]);

    const activeLayout = LAYOUTS.find(l => l.id === selectedLayoutId) || LAYOUTS[0];

    // Real export function using html-to-image
    const handleExport = async () => {
        if (!collageRef.current || isExporting) return;

        setIsExporting(true);
        try {
            // Remove sizing constraints to capture full canvas
            const originalMaxHeight = collageRef.current.style.maxHeight;
            const originalMaxWidth = collageRef.current.style.maxWidth;
            const originalOverflow = collageRef.current.style.overflow;
            const originalHeight = collageRef.current.style.height;
            const originalWidth = collageRef.current.style.width;

            // Get the true scroll dimensions before changing styles
            const scrollHeight = collageRef.current.scrollHeight;
            const scrollWidth = collageRef.current.scrollWidth;

            // Force the container to expand to its full scroll size
            collageRef.current.style.maxHeight = 'none';
            collageRef.current.style.maxWidth = 'none';
            collageRef.current.style.overflow = 'visible';
            collageRef.current.style.height = `${scrollHeight}px`;
            collageRef.current.style.width = `${scrollWidth}px`;

            // Allow DOM to update
            await new Promise(r => setTimeout(r, 150));

            const dataUrl = await toPng(collageRef.current, {
                quality: 1.0,
                pixelRatio: 2, // High quality export
                backgroundColor: '#ffffff',
                cacheBust: true,
                skipFonts: true, // Fix for font security errors
                width: scrollWidth, // Explicitly tell html-to-image the target width
                height: scrollHeight, // Explicitly tell html-to-image the target height
                style: {
                    transform: 'none', // Prevent transform scaling issues
                    margin: 0
                }
            });

            // Restore original constraints
            collageRef.current.style.maxHeight = originalMaxHeight;
            collageRef.current.style.maxWidth = originalMaxWidth;
            collageRef.current.style.overflow = originalOverflow;
            collageRef.current.style.height = originalHeight;
            collageRef.current.style.width = originalWidth;

            saveAs(dataUrl, `collage-${new Date().getTime()}.png`);
            addToast('Collage exported successfully!', 'success');
        } catch (error) {
            console.error('Failed to export collage:', error);
            addToast("Failed to export collage. This might be due to image security restrictions.", 'error');
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 2000,
            background: TOKENS.colors.background,
            display: 'flex', flexDirection: 'column',
            fontFamily: '"Inter", -apple-system, sans-serif',
            color: TOKENS.colors.text,
            overflow: 'hidden'
        }}>
            {/* Header */}
            <header style={{
                padding: '1rem',
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(12px)',
                borderBottom: `1px solid ${TOKENS.colors.border}`,
                display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center',
                gap: '0.75rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                zIndex: 10,
                flexShrink: 0
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'white', border: `1px solid ${TOKENS.colors.border}`,
                            color: TOKENS.colors.text, cursor: 'pointer',
                            display: 'flex', alignItems: 'center', gap: '0.5rem',
                            fontSize: '0.9rem', fontWeight: '600',
                            padding: '0.5rem 1rem', borderRadius: '8px',
                            transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = '#F1F5F9'}
                        onMouseLeave={e => e.currentTarget.style.background = 'white'}
                    >
                        <ArrowLeft size={18} /> {backLabel}
                    </button>
                    <div style={{ width: '1px', height: '24px', background: TOKENS.colors.border }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{
                            width: '32px', height: '32px', borderRadius: '8px',
                            background: '#EEF2FF', color: TOKENS.colors.primary,
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                            <Layers size={18} />
                        </div>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: '700', margin: 0, color: TOKENS.colors.text }}>Collage Creator</h2>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button
                        onClick={handleExport}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '0.5rem',
                            padding: '0.6rem 1.25rem', borderRadius: '8px',
                            background: `linear-gradient(135deg, ${TOKENS.colors.primary} 0%, ${TOKENS.colors.primaryHover} 100%)`,
                            border: 'none',
                            color: 'white', fontWeight: '600', cursor: 'pointer',
                            boxShadow: '0 4px 6px -1px rgba(79, 70, 229, 0.2)',
                            fontSize: '0.9rem',
                            transition: 'transform 0.1s'
                        }}
                        onMouseDown={e => e.currentTarget.style.transform = 'scale(0.97)'}
                        onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
                    >
                        {isExporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                        {isExporting ? 'Exporting...' : 'Export Image'}
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <div className="collage-main-content" style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

                {/* Sidebar Controls */}
                <div className="collage-sidebar" style={{
                    background: TOKENS.colors.surface,
                    padding: '1.5rem',
                    overflowY: 'auto',
                    display: 'flex', flexDirection: 'column', gap: '2rem',
                    zIndex: 20,
                    flexShrink: 0
                }}>
                    <div>
                        <h3 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: TOKENS.colors.textDim, marginBottom: '1rem', fontWeight: '700' }}>Layout Style</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                            {LAYOUTS.map(layout => (
                                <button
                                    key={layout.id}
                                    onClick={() => setSelectedLayoutId(layout.id)}
                                    style={{
                                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem',
                                        padding: '1.25rem', borderRadius: '12px',
                                        background: selectedLayoutId === layout.id ? '#EEF2FF' : 'white',
                                        border: `2px solid ${selectedLayoutId === layout.id ? TOKENS.colors.primary : TOKENS.colors.border}`,
                                        color: selectedLayoutId === layout.id ? TOKENS.colors.primary : TOKENS.colors.textDim,
                                        cursor: 'pointer', transition: 'all 0.2s',
                                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                                    }}
                                >
                                    <layout.icon size={24} />
                                    <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>{layout.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                            <h3 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: TOKENS.colors.textDim, margin: 0, fontWeight: '700' }}>Grid Gap</h3>
                            <span style={{ fontSize: '0.8rem', fontWeight: '600', color: TOKENS.colors.primary }}>{gap}px</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="60"
                            value={gap}
                            onChange={(e) => setGap(parseInt(e.target.value))}
                            style={{
                                width: '100%',
                                accentColor: TOKENS.colors.primary,
                                height: '6px',
                                borderRadius: '3px',
                                cursor: 'pointer'
                            }}
                        />
                    </div>

                    <div style={{ flex: 1 }}>
                        <h3 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: TOKENS.colors.textDim, marginBottom: '1rem', fontWeight: '700' }}>Selected Photos ({photos.length})</h3>
                        <div style={{
                            display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem',
                            background: '#F1F5F9', padding: '0.75rem', borderRadius: '12px'
                        }}>
                            {photos.slice(0, 15).map((url, i) => (
                                <div key={i} style={{ aspectRatio: '1', borderRadius: '6px', overflow: 'hidden', border: '1px solid white', boxShadow: '0 1px 2px rgba(0,0,0,0.1)', backgroundColor: '#1E293B' }}>
                                    <CollageImage url={url} />
                                </div>
                            ))}
                            {photos.length > 15 && (
                                <div style={{ aspectRatio: '1', borderRadius: '6px', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: '600', color: TOKENS.colors.textDim, border: `1px dashed ${TOKENS.colors.border}` }}>
                                    +{photos.length - 15}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Preview Area */}
                <div style={{
                    flex: 1,
                    background: '#F1F5F9', // Slightly darker slate for canvas background
                    backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                    padding: '3rem',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    overflow: 'auto',
                    position: 'relative'
                }}>
                    <div
                        ref={collageRef}
                        style={{
                            background: 'white',
                            padding: '1.5rem',
                            borderRadius: '2px', // Classic photo border feel
                            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                            maxWidth: '100%',
                            maxHeight: '100%',
                            overflow: 'visible', // Allow shadows
                            width: 'fit-content',
                            transition: 'all 0.3s ease'
                        }}
                    >
                        <div style={{
                            display: 'grid',
                            gap: `${gap}px`,
                            backgroundColor: 'white', // Ensure gap is white 
                            // Dynamic grid logic - using max-width for responsiveness
                            ...(activeLayout.isMasonry
                                ? { gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gridAutoRows: '150px', maxWidth: '100%', width: '100%' }
                                : activeLayout.isFeatured
                                    ? { gridTemplateColumns: 'repeat(3, 1fr)', gridTemplateRows: 'repeat(2, minmax(150px, 240px))', maxWidth: '100%', width: '100%' }
                                    : { gridTemplateColumns: `repeat(${activeLayout.columns}, 1fr)`, maxWidth: '100%', width: '100%' }
                            )
                        }}>
                            {photos.slice(0, 9).map((url, i) => { // Limit to 9 for now for better preview
                                // Featured layout logic
                                const isFeaturedItem = activeLayout.isFeatured && i === 0;
                                const style = isFeaturedItem
                                    ? { gridColumn: 'span 2', gridRow: 'span 2', height: '100%' }
                                    : { height: activeLayout.isFeatured ? '100%' : '300px' };

                                return (
                                    <motion.div
                                        key={i}
                                        layoutId={`photo-${i}`}
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ duration: 0.4 }}
                                        style={{
                                            position: 'relative',
                                            overflow: 'hidden',
                                            backgroundColor: '#1E293B',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            ...style
                                        }}
                                    >
                                        <CollageImage url={url} />
                                    </motion.div>
                                );
                            })}
                        </div>
                    </div>

                    <div style={{ position: 'absolute', bottom: '2rem', right: '2rem', background: 'white', padding: '0.5rem 1rem', borderRadius: '30px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', fontSize: '0.8rem', fontWeight: '500', color: TOKENS.colors.textDim, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Maximize size={14} /> Preview Mode
                    </div>
                </div>

            </div>
        </div>
    );
};

export default CollageManager;
