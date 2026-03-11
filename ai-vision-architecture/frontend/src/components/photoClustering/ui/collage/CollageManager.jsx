import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Stage, Layer, Image as KonvaImage, Transformer, Rect } from 'react-konva';
import useImage from 'use-image';
import { X, Download, Layout, LayoutGrid, Layers, ArrowLeft, Loader2, BringToFront, SendToBack, Trash2, Maximize, PlusSquare } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { saveAs } from 'file-saver';
import { useToast } from '../../../../context/ToastContext';
import { motion } from 'framer-motion';

const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;

const TOKENS = {
    colors: {
        primary: '#6366F1',
        primaryHover: '#4F46E5',
        background: '#F8FAFC',
        surface: '#FFFFFF',
        border: '#E2E8F0',
        text: '#1E293B',
        textDim: '#64748B',
    }
};

const URLImage = ({ imageElem, shapeProps, isSelected, onSelect, onChange }) => {
    const shapeRef = useRef();
    const trRef = useRef();
    
    // Bypass CORS caching issues
    const safeUrl = imageElem.url.includes('?') ? `${imageElem.url}&cors_t=${Date.now()}` : `${imageElem.url}?cors_t=${Date.now()}`;
    const [image] = useImage(safeUrl, 'anonymous');

    useEffect(() => {
        if (isSelected && trRef.current) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected]);

    return (
        <React.Fragment>
            <KonvaImage
                onClick={onSelect}
                onTap={onSelect}
                ref={shapeRef}
                {...shapeProps}
                image={image}
                draggable
                onDragEnd={(e) => {
                    onChange({
                        ...shapeProps,
                        x: e.target.x(),
                        y: e.target.y(),
                    });
                }}
                onTransformEnd={(e) => {
                    const node = shapeRef.current;
                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    node.scaleX(1);
                    node.scaleY(1);
                    onChange({
                        ...shapeProps,
                        x: node.x(),
                        y: node.y(),
                        rotation: node.rotation(),
                        // Retain original crop ratio via transform
                        width: Math.max(5, node.width() * scaleX),
                        height: Math.max(5, node.height() * scaleY),
                    });
                }}
            />
            {isSelected && (
                <Transformer
                    ref={trRef}
                    keepRatio={true} // Essential for photos
                    boundBoxFunc={(oldBox, newBox) => {
                        if (newBox.width < 20 || newBox.height < 20) {
                            return oldBox;
                        }
                        return newBox;
                    }}
                />
            )}
        </React.Fragment>
    );
};


const CollageManager = ({ initialPhotos = [], onClose, backLabel = "Back" }) => {
    const [images, setImages] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [isExporting, setIsExporting] = useState(false);
    const [scale, setScale] = useState(0.5); // Dynamic zoom scale for the viewer
    const [gap, setGap] = useState(20);
    const stageRef = useRef(null);
    const containerRef = useRef(null);
    const { addToast } = useToast();

    // Auto layout functions
    const applyGridLayout = useCallback((cols, gapSize) => {
        if (images.length === 0) return;
        const totalGapX = (cols + 1) * gapSize;
        const widthPerCell = (CANVAS_WIDTH - totalGapX) / cols;
        const rows = Math.ceil(images.length / cols);
        const totalGapY = (rows + 1) * gapSize;
        const heightPerCell = (CANVAS_HEIGHT - totalGapY) / Math.max(rows, 1);

        const newImages = images.map((img, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            return {
                ...img,
                x: gapSize + col * (widthPerCell + gapSize),
                y: gapSize + row * (heightPerCell + gapSize),
                width: widthPerCell,
                height: heightPerCell,
                rotation: 0
            };
        });
        setImages(newImages);
        setSelectedId(null);
    }, [images]);

    const handleAutoLayoutSelected = (layoutType) => {
        if (layoutType === 'grid2') applyGridLayout(2, gap);
        else if (layoutType === 'grid3') applyGridLayout(3, gap);
        else if (layoutType === 'grid4') applyGridLayout(4, gap);
        // Additional creative layouts could be added here
    };

    // Load initial photos into grid3 by default on mount
    useEffect(() => {
        const initialValid = initialPhotos.filter(p => !!p).slice(0, 12); // Limit for sane initial grid
        const cols = 3;
        const gapSize = 20;
        const totalGapX = (cols + 1) * gapSize;
        const widthPerCell = (CANVAS_WIDTH - totalGapX) / cols;
        const rows = Math.ceil(initialValid.length / cols);
        const totalGapY = (rows + 1) * gapSize;
        const heightPerCell = (CANVAS_HEIGHT - totalGapY) / Math.max(rows, 1);

        const loadedImages = initialValid.map((url, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            return {
                id: uuidv4(),
                url: typeof url === 'string' ? url : (url.photo_url || url.url),
                x: gapSize + col * (widthPerCell + gapSize),
                y: gapSize + row * (heightPerCell + gapSize),
                width: widthPerCell,
                height: heightPerCell,
                rotation: 0,
            };
        });
        setImages(loadedImages);
    }, [initialPhotos]);

    // Fit canvas scale to window perfectly
    useEffect(() => {
        const resize = () => {
            if (!containerRef.current) return;
            const containerWidth = containerRef.current.clientWidth;
            const containerHeight = containerRef.current.clientHeight;
            // Pad by 40px
            const scaleW = (containerWidth - 80) / CANVAS_WIDTH;
            const scaleH = (containerHeight - 80) / CANVAS_HEIGHT;
            setScale(Math.min(scaleW, scaleH));
        };
        resize();
        window.addEventListener('resize', resize);
        return () => window.removeEventListener('resize', resize);
    }, []);

    // Selection helpers
    const checkDeselect = (e) => {
        const clickedOnEmpty = e.target === e.target.getStage();
        if (clickedOnEmpty) setSelectedId(null);
    };

    // Keyboard deletions
    useEffect(() => {
        const onKey = (e) => {
            if ((e.key === 'Backspace' || e.key === 'Delete') && selectedId) {
                setImages(imgs => imgs.filter(img => img.id !== selectedId));
                setSelectedId(null);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [selectedId]);


    // Layer manipulation logic
    const bringToFront = () => {
        if (!selectedId) return;
        const items = images.slice();
        const item = items.find(i => i.id === selectedId);
        const index = items.indexOf(item);
        if (index < items.length - 1) {
            items.splice(index, 1);
            items.push(item);
            setImages(items);
        }
    };
    
    const sendToBack = () => {
        if (!selectedId) return;
        const items = images.slice();
        const item = items.find(i => i.id === selectedId);
        const index = items.indexOf(item);
        if (index > 0) {
            items.splice(index, 1);
            items.unshift(item);
            setImages(items);
        }
    };

    const handleDelete = () => {
        if (!selectedId) return;
        setImages(images.filter(img => img.id !== selectedId));
        setSelectedId(null);
    }

    const handleExport = () => {
        if (!stageRef.current) return;
        setIsExporting(true);
        setSelectedId(null); // Clear selection rings for export

        // Provide brief delay for transformer rings to vanish
        setTimeout(() => {
            try {
                // Native Konva high-res export (bypassing any DOM css issues)
                const dataURL = stageRef.current.toDataURL({ 
                    pixelRatio: 2, 
                    mimeType: 'image/jpeg', 
                    quality: 1 
                });
                saveAs(dataURL, `Photo-Collage-${Date.now()}.jpg`);
                addToast("Collage exported successfully!", "success");
            } catch (err) {
                console.error("Export failed:", err);
                addToast("Failed to export. Ensure all images have loaded successfully.", "error");
            } finally {
                setIsExporting(false);
            }
        }, 150);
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
                        <h2 style={{ fontSize: '1.25rem', fontWeight: '700', margin: 0, color: TOKENS.colors.text }}>Interactive Canvas Editor</h2>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button
                        onClick={handleExport}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '0.5rem',
                            padding: '0.6rem 1.25rem', borderRadius: '8px',
                            background: `linear-gradient(135deg, ${TOKENS.colors.primary} 0%, ${TOKENS.colors.primaryHover} 100%)`,
                            border: 'none', color: 'white', fontWeight: '600', cursor: 'pointer',
                            boxShadow: '0 4px 6px -1px rgba(79, 70, 229, 0.2)',
                            fontSize: '0.9rem',
                        }}
                    >
                        {isExporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                        {isExporting ? 'Exporting HD...' : 'Export High-Res JPG'}
                    </button>
                </div>
            </header>

            {/* Main Editor Content */}
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

                {/* Left Sidebar Toolbar */}
                <div style={{
                    width: '300px', background: TOKENS.colors.surface, borderRight: `1px solid ${TOKENS.colors.border}`,
                    padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2rem',
                    zIndex: 20, flexShrink: 0
                }}>
                    
                    {/* Object Controls Tools */}
                    <div>
                        <h3 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: TOKENS.colors.textDim, marginBottom: '1rem', fontWeight: '700' }}>Active Photo Tools</h3>
                        
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <button onClick={bringToFront} disabled={!selectedId} style={{ flex: 1, ...btnStyle(!!selectedId) }}>
                                <BringToFront size={16} /> Front
                            </button>
                            <button onClick={sendToBack} disabled={!selectedId} style={{ flex: 1, ...btnStyle(!!selectedId) }}>
                                <SendToBack size={16} /> Back
                            </button>
                        </div>
                        <button onClick={handleDelete} disabled={!selectedId} style={{ width: '100%', marginTop: '0.5rem', background: selectedId ? '#FEE2E2' : '#F1F5F9', color: selectedId ? '#EF4444' : '#94A3B8', border: 'none', padding: '0.75rem', borderRadius: '8px', cursor: selectedId ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: '600' }}>
                            <Trash2 size={16} /> Delete Photo
                        </button>
                        {!selectedId && <p style={{ fontSize: '0.75rem', color: TOKENS.colors.textDim, marginTop: '0.75rem', textAlign: 'center' }}>Click a photo on the canvas to select it for editing.</p>}
                    </div>

                    <hr style={{ border: 'none', borderTop: `1px solid ${TOKENS.colors.border}` }} />
                    
                    {/* Auto Layout Setters */}
                    <div>
                        <h3 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: TOKENS.colors.textDim, marginBottom: '1rem', fontWeight: '700' }}>Auto-Grid Layouts</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                            <button className="layout-btn" onClick={() => handleAutoLayoutSelected('grid2')} style={layoutBtnStyle}>
                                <Layout size={20} /> 2 Col
                            </button>
                            <button className="layout-btn" onClick={() => handleAutoLayoutSelected('grid3')} style={layoutBtnStyle}>
                                <LayoutGrid size={20} /> 3 Col
                            </button>
                        </div>

                        <div style={{ marginTop: '1.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                                <h3 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: TOKENS.colors.textDim, margin: 0, fontWeight: '700' }}>Generation Gap</h3>
                                <span style={{ fontSize: '0.8rem', fontWeight: '600', color: TOKENS.colors.primary }}>{gap}px</span>
                            </div>
                            <input type="range" min="0" max="150" value={gap} onChange={(e) => setGap(parseInt(e.target.value))} style={{ width: '100%', accentColor: TOKENS.colors.primary, cursor: 'pointer' }} />
                        </div>
                        <p style={{ fontSize: '0.7rem', color: TOKENS.colors.textDim, marginTop: '0.75rem', lineHeight: 1.4 }}>Tip: Once photos are generated onto the Canvas, you can freely drag, resize, and rotate them!</p>
                    </div>
                </div>

                {/* Canvas Area wrapper */}
                <div ref={containerRef} style={{
                    flex: 1, backgroundColor: '#E2E8F0',
                    backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
                    backgroundSize: '20px 20px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    position: 'relative', overflow: 'hidden'
                }}>
                    
                    {/* Visual Canvas Drop Shadow Box */}
                    <div style={{
                        width: CANVAS_WIDTH * scale, height: CANVAS_HEIGHT * scale,
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                        backgroundColor: 'white',
                        position: 'relative'
                    }}>
                        {/* React Konva Stage */}
                        <Stage
                            width={CANVAS_WIDTH}
                            height={CANVAS_HEIGHT}
                            onMouseDown={checkDeselect}
                            onTouchStart={checkDeselect}
                            ref={stageRef}
                            style={{ 
                                transform: `scale(${scale})`, 
                                transformOrigin: 'top left',
                                cursor: selectedId ? 'move' : 'default'
                            }}
                        >
                            <Layer>
                                {/* Fixed white paper background ensures transparent photos don't bleed visually */}
                                <Rect
                                    x={0}
                                    y={0}
                                    width={CANVAS_WIDTH}
                                    height={CANVAS_HEIGHT}
                                    fill="white"
                                />

                                {images.map((img, i) => (
                                    <URLImage
                                        key={img.id}
                                        imageElem={img}
                                        shapeProps={img}
                                        isSelected={img.id === selectedId}
                                        onSelect={() => setSelectedId(img.id)}
                                        onChange={(newAttrs) => {
                                            const imgs = images.slice();
                                            imgs[i] = newAttrs;
                                            setImages(imgs);
                                        }}
                                    />
                                ))}
                            </Layer>
                        </Stage>
                    </div>

                    <div style={{ position: 'absolute', bottom: '2rem', right: '2rem', background: 'white', padding: '0.5rem 1rem', borderRadius: '30px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', fontSize: '0.8rem', fontWeight: '600', color: TOKENS.colors.textDim, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Maximize size={15} color={TOKENS.colors.primary} /> 
                        Poster Size ({(CANVAS_WIDTH * scale).toFixed(0)} x {(CANVAS_HEIGHT * scale).toFixed(0)} display)
                    </div>
                </div>
            </div>
        </div>
    );
};

// Generic button styles helper
const btnStyle = (active) => ({
    padding: '0.6rem', background: active ? '#EEF2FF' : '#F8FAFC', color: active ? '#4F46E5' : '#64748B',
    border: `1px solid ${active ? '#C7D2FE' : '#E2E8F0'}`, borderRadius: '6px', fontSize: '0.8rem',
    fontWeight: '600', cursor: active ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem'
});

const layoutBtnStyle = {
    padding: '1rem', background: 'white', border: '1px solid #E2E8F0', borderRadius: '8px',
    color: '#475569', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer', display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: '0.75rem'
};

export default CollageManager;
