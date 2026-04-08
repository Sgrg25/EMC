import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Stage, Layer, Image as KonvaImage, Transformer, Rect, Text as KonvaText } from 'react-konva';
import {
    Download, Layout, LayoutGrid, Layers, ArrowLeft, Loader2,
    BringToFront, SendToBack, Trash2, Maximize,
    Square, RectangleHorizontal, RectangleVertical, RotateCcw, Crop, Palette,
    ChevronUp, ChevronDown, Images, Settings2
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { saveAs } from 'file-saver';
import { useToast } from '../../../../context/ToastContext';
import COLLAGE_TEMPLATES from './collageTemplates';

const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;

const TOKENS = {
    colors: {
        primary: '#6366F1',
        primaryHover: '#4F46E5',
        primaryLight: '#EEF2FF',
        background: '#F8FAFC',
        surface: '#FFFFFF',
        border: '#E2E8F0',
        text: '#1E293B',
        textDim: '#64748B',
        danger: '#EF4444',
        dangerLight: '#FEE2E2',
    }
};

// ─── Responsive breakpoint hook ────────────────────────────────────────────
const useBreakpoint = () => {
    const [bp, setBp] = useState(() => ({
        isMobile: window.innerWidth < 640,
        isTablet: window.innerWidth >= 640 && window.innerWidth < 1024,
        isDesktop: window.innerWidth >= 1024,
        width: window.innerWidth,
    }));

    useEffect(() => {
        const update = () => {
            const w = window.innerWidth;
            setBp({
                isMobile: w < 640,
                isTablet: w >= 640 && w < 1024,
                isDesktop: w >= 1024,
                width: w,
            });
        };
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);

    return bp;
};

// ─── constrainDragBox ───────────────────────────────────────────────────────
const constrainDragBox = (pos, node) => {
    if (!node) return pos;
    const stage = node.getStage();
    const scale = stage ? stage.scaleX() : 1;
    const MIN_VISIBLE = 50 * scale;

    const bw = node.width() * Math.abs(node.scaleX()) * scale;
    const bh = node.height() * Math.abs(node.scaleY()) * scale;

    return {
        x: Math.max(-bw + MIN_VISIBLE, Math.min(pos.x, CANVAS_WIDTH * scale - MIN_VISIBLE)),
        y: Math.max(-bh + MIN_VISIBLE, Math.min(pos.y, CANVAS_HEIGHT * scale - MIN_VISIBLE)),
    };
};

// ─── TemplatePreview ────────────────────────────────────────────────────────
const TemplatePreview = ({ template, onClick, isActive }) => {
    const previewW = 110;
    const previewH = previewW * (template.height / template.width);
    const sx = previewW / template.width;
    const sy = previewH / template.height;

    return (
        <div
            role="button"
            tabIndex={0}
            aria-pressed={isActive}
            aria-label={`Apply template: ${template.name}`}
            onClick={onClick}
            onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && onClick()}
            style={{
                cursor: 'pointer',
                border: isActive
                    ? `2px solid ${TOKENS.colors.primary}`
                    : `2px solid ${TOKENS.colors.border}`,
                borderRadius: 8,
                overflow: 'hidden',
                transition: 'all 0.15s',
                background: 'white',
                boxShadow: isActive ? '0 0 0 2px rgba(99,102,241,0.2)' : 'none',
            }}
        >
            <Stage width={previewW} height={previewH} style={{ display: 'block' }}>
                <Layer>
                    <Rect x={0} y={0} width={previewW} height={previewH} fill="white" />
                    {template.layers.map((layer, i) => {
                        if (layer.type === 'image') {
                            return (
                                <Rect
                                    key={i}
                                    x={layer.x * sx} y={layer.y * sy}
                                    width={layer.width * sx} height={layer.height * sy}
                                    fill="#E2E8F0" stroke="#CBD5E1" strokeWidth={0.5} cornerRadius={2}
                                />
                            );
                        }
                        if (layer.type === 'text') {
                            return (
                                <KonvaText
                                    key={i}
                                    x={layer.x * sx} y={layer.y * sy}
                                    text={layer.text}
                                    fontSize={Math.max(5, (layer.fontSize || 16) * sx)}
                                    fill={layer.fill || '#1E293B'}
                                    fontStyle={layer.fontStyle || 'normal'}
                                />
                            );
                        }
                        return null;
                    })}
                </Layer>
            </Stage>
            <div style={{
                padding: '3px 6px',
                fontSize: '0.6rem',
                fontWeight: 700,
                color: TOKENS.colors.text,
                textAlign: 'center',
                borderTop: `1px solid #F1F5F9`,
            }}>
                {template.name}
            </div>
        </div>
    );
};

// ─── fetchImageSafe ─────────────────────────────────────────────────────────
const fetchImageSafe = async (imageUrl) => {
    const busted = imageUrl.includes('?')
        ? `${imageUrl}&cors_t=${Date.now()}`
        : `${imageUrl}?cors_t=${Date.now()}`;

    try {
        const res = await fetch(busted, { mode: 'cors' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.blob();
    } catch {
        try {
            const r1 = await fetch(`https://corsproxy.io/?url=${encodeURIComponent(imageUrl)}`);
            if (!r1.ok) throw new Error(`Proxy1 ${r1.status}`);
            return await r1.blob();
        } catch {
            const r2 = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(imageUrl)}`);
            if (!r2.ok) throw new Error(`Proxy2 ${r2.status}`);
            return await r2.blob();
        }
    }
};

// ─── URLImage ───────────────────────────────────────────────────────────────
const URLImage = ({ imageElem, shapeProps, isSelected, onSelect, onChange, onLoaded }) => {
    const shapeRef = useRef();
    const trRef = useRef();
    const [image, setImage] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const shapePropsRef = useRef(shapeProps);
    useEffect(() => { shapePropsRef.current = shapeProps; });
    const onChangeRef = useRef(onChange);
    useEffect(() => { onChangeRef.current = onChange; });
    const onLoadedRef = useRef(onLoaded);
    useEffect(() => { onLoadedRef.current = onLoaded; });

    useEffect(() => {
        let isMounted = true;
        let objectUrl = null;

        const loadImg = async () => {
            setIsLoading(true);
            try {
                const blob = await fetchImageSafe(imageElem.url);
                if (!isMounted) return;

                objectUrl = window.URL.createObjectURL(blob);
                const img = new window.Image();
                img.crossOrigin = 'anonymous';
                img.src = objectUrl;

                img.onload = () => {
                    if (!isMounted) return;
                    setTimeout(() => {
                        if (objectUrl) { window.URL.revokeObjectURL(objectUrl); objectUrl = null; }
                    }, 500);

                    setImage(img);
                    setIsLoading(false);
                    onLoadedRef.current?.(imageElem.id);

                    const sp = shapePropsRef.current;
                    if (!sp.naturalWidth) {
                        const nW = img.naturalWidth || 1;
                        const nH = img.naturalHeight || 1;
                        const imgRatio = nW / nH;
                        const containerW = sp.width || 300;
                        const containerH = sp.height || 300;
                        const containerRatio = containerW / containerH;

                        let fitW, fitH;
                        if (imgRatio > containerRatio) {
                            fitW = containerW; fitH = containerW / imgRatio;
                        } else {
                            fitH = containerH; fitW = containerH * imgRatio;
                        }

                        const xOffset = (containerW - fitW) / 2;
                        const yOffset = (containerH - fitH) / 2;

                        onChangeRef.current({
                            ...sp,
                            naturalWidth: nW, naturalHeight: nH,
                            origWidth: Math.max(50, fitW),
                            origHeight: Math.max(50, fitH),
                            x: (sp.x || 0) + xOffset,
                            y: (sp.y || 0) + yOffset,
                            width: Math.max(50, fitW),
                            height: Math.max(50, fitH),
                        });
                    }
                };

                img.onerror = () => { if (isMounted) setIsLoading(false); };
            } catch (err) {
                console.error('Failed to load image:', err);
                if (isMounted) setIsLoading(false);
            }
        };

        loadImg();
        return () => {
            isMounted = false;
            if (objectUrl) { window.URL.revokeObjectURL(objectUrl); objectUrl = null; }
        };
    }, [imageElem.url, imageElem.id]);

    useEffect(() => {
        if (isSelected && trRef.current && image) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected, image]);

    if (!image) {
        return (
            <>
                <Rect
                    {...shapeProps}
                    fill={isLoading ? '#F1F5F9' : '#FEE2E2'}
                    stroke="#CBD5E1" strokeWidth={2} dash={[8, 6]}
                />
                <KonvaText
                    x={shapeProps.x}
                    y={shapeProps.y + shapeProps.height / 2 - 10}
                    width={shapeProps.width}
                    align="center"
                    text={isLoading ? 'Loading…' : 'Failed to load'}
                    fontSize={14}
                    fill="#94A3B8"
                />
            </>
        );
    }

    return (
        <>
            <KonvaImage
                onClick={onSelect}
                onTap={onSelect}
                ref={shapeRef}
                {...shapeProps}
                image={image}
                draggable
                dragBoundFunc={pos => constrainDragBox(pos, shapeRef.current)}
                onDragEnd={e => onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() })}
                onTransformEnd={() => {
                    const node = shapeRef.current;
                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    node.scaleX(1); node.scaleY(1);
                    const newW = Math.max(5, node.width() * scaleX);
                    const newH = Math.max(5, node.height() * scaleY);
                    const MIN = 50;
                    onChange({
                        ...shapeProps,
                        x: Math.max(-newW + MIN, Math.min(node.x(), CANVAS_WIDTH - MIN)),
                        y: Math.max(-newH + MIN, Math.min(node.y(), CANVAS_HEIGHT - MIN)),
                        rotation: node.rotation(),
                        width: newW, height: newH,
                    });
                }}
            />
            {isSelected && (
                <Transformer
                    ref={trRef}
                    keepRatio={false}
                    boundBoxFunc={(old, nw) => (nw.width < 20 || nw.height < 20 ? old : nw)}
                />
            )}
        </>
    );
};

// ─── URLText ────────────────────────────────────────────────────────────────
const URLText = ({ shapeProps, isSelected, onSelect, onChange }) => {
    const shapeRef = useRef();
    const trRef = useRef();

    useEffect(() => {
        if (isSelected && trRef.current && shapeRef.current) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected]);

    return (
        <>
            <KonvaText
                ref={shapeRef}
                x={shapeProps.x} y={shapeProps.y}
                text={shapeProps.text}
                fontSize={shapeProps.fontSize || 24}
                fontStyle={shapeProps.fontStyle || 'normal'}
                fill={shapeProps.fill || '#1E293B'}
                width={shapeProps.width}
                align={shapeProps.align || 'left'}
                rotation={shapeProps.rotation || 0}
                draggable
                dragBoundFunc={pos => constrainDragBox(pos, shapeRef.current)}
                onClick={onSelect}
                onTap={onSelect}
                onDragEnd={e => onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() })}
                onTransformEnd={() => {
                    const node = shapeRef.current;
                    const scaleX = node.scaleX();
                    node.scaleX(1); node.scaleY(1);
                    const newW = Math.max(40, (shapeProps.width || 200) * scaleX);
                    const MIN = 50;
                    onChange({
                        ...shapeProps,
                        x: Math.max(-newW + MIN, Math.min(node.x(), CANVAS_WIDTH - MIN)),
                        y: Math.max(-node.height() + MIN, Math.min(node.y(), CANVAS_HEIGHT - MIN)),
                        rotation: node.rotation(),
                        width: newW,
                    });
                }}
            />
            {isSelected && (
                <Transformer
                    ref={trRef}
                    enabledAnchors={['middle-left', 'middle-right']}
                    boundBoxFunc={(old, nw) => (nw.width < 40 ? old : nw)}
                />
            )}
        </>
    );
};

// ─── MobileDrawer ───────────────────────────────────────────────────────────
// Collapsible bottom panel for mobile/tablet
const MobileDrawer = ({ isOpen, onToggle, title, icon, children }) => (
    <div style={{
        background: TOKENS.colors.surface,
        borderTop: `1px solid ${TOKENS.colors.border}`,
        flexShrink: 0,
        transition: 'all 0.25s ease',
        overflow: 'hidden',
        maxHeight: isOpen ? 320 : 0,
    }}>
        <button
            onClick={onToggle}
            style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 16px',
                background: isOpen ? TOKENS.colors.primaryLight : TOKENS.colors.surface,
                border: 'none',
                borderBottom: isOpen ? `1px solid ${TOKENS.colors.border}` : 'none',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: isOpen ? TOKENS.colors.primary : TOKENS.colors.textDim,
                transition: 'all 0.2s',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                zIndex: 1,
            }}
        >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {icon}
                {title}
            </span>
            {isOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </button>
        <div style={{
            padding: '12px 16px',
            overflowY: 'auto',
            maxHeight: 280,
        }}>
            {children}
        </div>
    </div>
);

// ─── CollageManager ─────────────────────────────────────────────────────────
const CollageManager = ({ initialPhotos = [], onClose, backLabel = 'Back' }) => {
    const [images, setImages] = useState([]);
    const [availablePhotos, setAvailablePhotos] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [isExporting, setIsExporting] = useState(false);
    const [scale, setScale] = useState(0.5);
    const [gap, setGap] = useState(20);
    const [activeLayoutCols, setActiveLayoutCols] = useState(null);
    const [loadedIds, setLoadedIds] = useState(new Set());

    // Mobile UI state
    const [mobileTab, setMobileTab] = useState('photos'); // 'photos' | 'tools'
    const [drawerOpen, setDrawerOpen] = useState(true);

    const stageRef = useRef(null);
    const containerRef = useRef(null);
    const isMountedRef = useRef(true);
    const { addToast } = useToast();
    const bp = useBreakpoint();

    useEffect(() => () => { isMountedRef.current = false; }, []);

    // ── allLoaded ─────────────────────────────────────────────────────────
    const allLoaded = images
        .filter(i => i.type !== 'text' && i.url)
        .every(i => loadedIds.has(i.id));

    const handleLoaded = useCallback((id) => {
        setLoadedIds(prev => new Set([...prev, id]));
    }, []);

    // ── Grid layout ───────────────────────────────────────────────────────
    const applyGridLayout = useCallback((cols, gapSize, currentImages) => {
        if (currentImages.length === 0) return currentImages;
        const totalGapX = (cols + 1) * gapSize;
        const widthPerCell = (CANVAS_WIDTH - totalGapX) / cols;
        const rows = Math.ceil(currentImages.length / cols);
        const totalGapY = (rows + 1) * gapSize;
        const heightPerCell = (CANVAS_HEIGHT - totalGapY) / Math.max(rows, 1);

        return currentImages.map((img, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            let drawW = widthPerCell, drawH = heightPerCell;

            if (img.naturalWidth && img.naturalHeight) {
                const imgRatio = img.naturalWidth / img.naturalHeight;
                const cellRatio = widthPerCell / heightPerCell;
                if (imgRatio > cellRatio) { drawH = widthPerCell / imgRatio; }
                else { drawW = heightPerCell * imgRatio; }
            }

            const xOff = (widthPerCell - drawW) / 2;
            const yOff = (heightPerCell - drawH) / 2;
            return {
                ...img,
                x: gapSize + col * (widthPerCell + gapSize) + xOff,
                y: gapSize + row * (heightPerCell + gapSize) + yOff,
                width: Math.max(10, drawW),
                height: Math.max(10, drawH),
                rotation: 0,
            };
        });
    }, []);

    const handleAutoLayoutSelected = (layoutType) => {
        const cols = layoutType === 'grid3' ? 3 : layoutType === 'grid4' ? 4 : 2;
        setActiveLayoutCols(cols);
        setImages(prev => applyGridLayout(cols, gap, prev));
        setSelectedId(null);
    };

    // ── Load initial photos ───────────────────────────────────────────────
    useEffect(() => {
        const seen = new Set();
        const deduped = initialPhotos
            .filter(Boolean)
            .map(url => ({
                id: uuidv4(),
                url: typeof url === 'string' ? url : (url.photo_url || url.url),
            }))
            .filter(p => {
                if (seen.has(p.url)) return false;
                seen.add(p.url);
                return true;
            });
        setAvailablePhotos(deduped);
        setImages([]);
    }, [initialPhotos]);

    // ── Fit canvas scale ──────────────────────────────────────────────────
    useEffect(() => {
        const resize = () => {
            if (!containerRef.current) return;
            const w = containerRef.current.clientWidth;
            const h = containerRef.current.clientHeight;
            const s = Math.max(0.08, Math.min(
                (w - (bp.isMobile ? 16 : 48)) / CANVAS_WIDTH,
                (h - (bp.isMobile ? 16 : 48)) / CANVAS_HEIGHT,
            ));
            setScale(s);
        };
        // Small delay for layout to stabilise
        const t = setTimeout(resize, 50);
        window.addEventListener('resize', resize);
        return () => { clearTimeout(t); window.removeEventListener('resize', resize); };
    }, [bp.isMobile]);

    // ── Deselect on empty stage ───────────────────────────────────────────
    const checkDeselect = (e) => {
        if (e.target === e.target.getStage()) setSelectedId(null);
    };

    // ── Keyboard delete ───────────────────────────────────────────────────
    useEffect(() => {
        const onKey = (e) => {
            const tag = document.activeElement?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            if ((e.key === 'Backspace' || e.key === 'Delete') && selectedId) {
                setImages(imgs => imgs.filter(img => img.id !== selectedId));
                setSelectedId(null);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [selectedId]);

    // ── Layer ops ─────────────────────────────────────────────────────────
    const bringToFront = () => {
        if (!selectedId) return;
        setImages(prev => {
            const items = prev.slice();
            const idx = items.findIndex(i => i.id === selectedId);
            if (idx < items.length - 1) { const [it] = items.splice(idx, 1); items.push(it); }
            return items;
        });
    };

    const sendToBack = () => {
        if (!selectedId) return;
        setImages(prev => {
            const items = prev.slice();
            const idx = items.findIndex(i => i.id === selectedId);
            if (idx > 0) { const [it] = items.splice(idx, 1); items.unshift(it); }
            return items;
        });
    };

    const handleDelete = () => {
        if (!selectedId) return;
        setImages(prev => prev.filter(img => img.id !== selectedId));
        setSelectedId(null);
    };

    // ── Toggle photo ──────────────────────────────────────────────────────
    const togglePhoto = (photo) => {
        const exists = images.find(img => img.id === photo.id);
        if (exists) {
            setImages(images.filter(img => img.id !== photo.id));
            if (selectedId === photo.id) setSelectedId(null);
        } else {
            const sx = (Math.random() * 100) - 50;
            const sy = (Math.random() * 100) - 50;
            setImages(prev => [...prev, {
                id: photo.id, url: photo.url,
                x: CANVAS_WIDTH / 2 - 150 + sx,
                y: CANVAS_HEIGHT / 2 - 150 + sy,
                width: 300, height: 300, rotation: 0,
            }]);
            setSelectedId(photo.id);
            setActiveLayoutCols(null);
        }
    };

    // ── Apply template ────────────────────────────────────────────────────
    const applyTemplate = (template) => {
        const imageSlots = template.layers.filter(l => l.type === 'image');
        const textSlots = template.layers.filter(l => l.type === 'text');

        const newImages = imageSlots.map((slot, i) => {
            const photo = availablePhotos[i % Math.max(availablePhotos.length, 1)];
            if (!photo) return null;
            return {
                id: photo.id, url: photo.url,
                x: slot.x, y: slot.y,
                width: slot.width, height: slot.height,
                rotation: 0, isTemplateSlot: true,
            };
        }).filter(Boolean);

        const textImages = textSlots.map(slot => ({
            id: uuidv4(), type: 'text',
            text: slot.text, fontSize: slot.fontSize || 24,
            fontStyle: slot.fontStyle || 'normal', fill: slot.fill || '#1E293B',
            x: slot.x, y: slot.y, width: slot.width || 400,
            align: slot.align || 'left', rotation: 0,
        }));

        setImages([...newImages, ...textImages]);
        setSelectedId(null);
        setActiveLayoutCols(null);
    };

    // ── Crop ──────────────────────────────────────────────────────────────
    const applyCrop = (ratioType) => {
        if (!selectedId) return;
        setImages(prev => {
            const items = prev.slice();
            const idx = items.findIndex(i => i.id === selectedId);
            if (idx === -1) return prev;

            const img = { ...items[idx] };
            if (!img.naturalWidth || !img.naturalHeight) return prev;

            const { naturalWidth: nW, naturalHeight: nH } = img;
            let crop, newW = img.width, newH = img.height;

            if (ratioType === 'reset') {
                crop = undefined;
                newW = img.origWidth || img.width;
                newH = img.origHeight || img.height;
            } else {
                const ratioMap = { square: 1, portrait: 4 / 5, landscape: 16 / 9 };
                const targetRatio = ratioMap[ratioType] ?? 1;
                const imageRatio = nW / nH;
                let cropW, cropH;
                if (imageRatio > targetRatio) {
                    cropW = nH * targetRatio; cropH = nH;
                } else {
                    cropH = nW / targetRatio; cropW = nW;
                }
                crop = { x: (nW - cropW) / 2, y: (nH - cropH) / 2, width: cropW, height: cropH };
                newH = img.width / targetRatio;
            }

            items[idx] = { ...img, crop, width: newW, height: newH };
            return items;
        });
        setActiveLayoutCols(null);
    };

    // ── Export ────────────────────────────────────────────────────────────
    const handleExport = () => {
        if (!stageRef.current) return;
        if (!allLoaded) {
            addToast('Please wait for all images to finish loading before exporting.', 'warning');
            return;
        }
        setIsExporting(true);
        setSelectedId(null);

        setTimeout(() => {
            if (!isMountedRef.current) return;
            try {
                const dataURL = stageRef.current.toDataURL({
                    pixelRatio: 2, mimeType: 'image/jpeg', quality: 1,
                });
                const byteString = atob(dataURL.split(',')[1]);
                const ab = new ArrayBuffer(byteString.length);
                const ia = new Uint8Array(ab);
                for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
                saveAs(new Blob([ab], { type: 'image/jpeg' }), `Photo-Collage-${Date.now()}.jpg`);
                addToast('Collage exported successfully!', 'success');
            } catch (err) {
                console.error('Export failed:', err);
                addToast('Export failed. Ensure all images have loaded and try again.', 'error');
            } finally {
                if (isMountedRef.current) setIsExporting(false);
            }
        }, 150);
    };

    const loadingCount = images.filter(i => i.type !== 'text' && i.url && !loadedIds.has(i.id)).length;
    const photoCount = images.filter(i => i.type !== 'text').length;
    const hasImages = images.length > 0;

    // ── Sidebar content (shared between desktop and mobile) ───────────────
    const PhotosPanel = () => (
        <div>
            <p style={{
                fontSize: '0.72rem', color: TOKENS.colors.textDim,
                marginBottom: 10, fontWeight: 600,
            }}>
                {photoCount}/{availablePhotos.length} selected — tap to toggle
            </p>
            <div style={{
                display: 'grid',
                gridTemplateColumns: bp.isMobile
                    ? 'repeat(auto-fill, minmax(64px, 1fr))'
                    : 'repeat(3, 1fr)',
                gap: 8,
            }}>
                {availablePhotos.map((photo, index) => {
                    const isAdded = images.some(img => img.id === photo.id);
                    return (
                        <div
                            key={photo.id}
                            role="checkbox"
                            aria-checked={isAdded}
                            aria-label={`Photo ${index + 1}`}
                            tabIndex={0}
                            onClick={() => togglePhoto(photo)}
                            onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && togglePhoto(photo)}
                            style={{
                                aspectRatio: '1',
                                borderRadius: 8,
                                overflow: 'hidden',
                                cursor: 'pointer',
                                border: isAdded
                                    ? `2px solid ${TOKENS.colors.primary}`
                                    : `2px solid transparent`,
                                opacity: isAdded ? 1 : 0.55,
                                transition: 'all 0.12s',
                                backgroundImage: `url(${photo.url})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                boxShadow: isAdded ? '0 0 0 2px rgba(99,102,241,0.25)' : 'none',
                                minHeight: 56,
                            }}
                        />
                    );
                })}
            </div>
        </div>
    );

    const ToolsPanel = () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: bp.isDesktop ? 24 : 16 }}>
            {/* Auto-Grid */}
            <div>
                <SectionHead>Auto-Grid Layout</SectionHead>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <LayoutBtn onClick={() => handleAutoLayoutSelected('grid2')} disabled={!hasImages}>
                        <Layout size={16} /> 2 Col
                    </LayoutBtn>
                    <LayoutBtn onClick={() => handleAutoLayoutSelected('grid3')} disabled={!hasImages}>
                        <LayoutGrid size={16} /> 3 Col
                    </LayoutBtn>
                </div>

                <div style={{ marginTop: 14 }}>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                    }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: TOKENS.colors.textDim }}>
                            Gap
                        </span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: TOKENS.colors.primary }}>
                            {gap}px
                        </span>
                    </div>
                    <input
                        type="range" min="0" max="150" value={gap}
                        disabled={!activeLayoutCols}
                        title={!activeLayoutCols ? 'Apply a grid layout first' : ''}
                        onChange={e => {
                            const g = parseInt(e.target.value);
                            setGap(g);
                            if (activeLayoutCols) setImages(prev => applyGridLayout(activeLayoutCols, g, prev));
                        }}
                        style={{
                            width: '100%',
                            accentColor: TOKENS.colors.primary,
                            cursor: activeLayoutCols ? 'pointer' : 'not-allowed',
                            opacity: activeLayoutCols ? 1 : 0.4,
                        }}
                    />
                </div>
            </div>

            <hr style={hrStyle} />

            {/* Templates */}
            <div>
                <SectionHead icon={<Palette size={12} />}>Design Templates</SectionHead>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: bp.isMobile
                        ? 'repeat(auto-fill, minmax(100px, 1fr))'
                        : '1fr 1fr',
                    gap: 8,
                }}>
                    {COLLAGE_TEMPLATES.map(t => (
                        <TemplatePreview
                            key={t.id}
                            template={t}
                            onClick={() => applyTemplate(t)}
                            isActive={false}
                        />
                    ))}
                </div>
            </div>

            <hr style={hrStyle} />

            {/* Layer / Delete */}
            <div style={{
                opacity: hasImages ? 1 : 0.4,
                pointerEvents: hasImages ? 'auto' : 'none',
            }}>
                <SectionHead>Layering</SectionHead>
                <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                    <ActionBtn onClick={bringToFront} disabled={!selectedId} style={{ flex: 1 }}>
                        <BringToFront size={14} /> Front
                    </ActionBtn>
                    <ActionBtn onClick={sendToBack} disabled={!selectedId} style={{ flex: 1 }}>
                        <SendToBack size={14} /> Back
                    </ActionBtn>
                </div>
                <button
                    onClick={handleDelete}
                    disabled={!selectedId}
                    style={{
                        width: '100%',
                        padding: '8px',
                        background: selectedId ? TOKENS.colors.dangerLight : '#F1F5F9',
                        color: selectedId ? TOKENS.colors.danger : '#94A3B8',
                        border: 'none',
                        borderRadius: 8,
                        cursor: selectedId ? 'pointer' : 'not-allowed',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        gap: 6, fontWeight: 700, fontSize: '0.82rem',
                        transition: 'all 0.15s',
                    }}
                >
                    <Trash2 size={15} /> Delete
                </button>

                {/* Crop */}
                <div style={{ marginTop: 14, opacity: selectedId ? 1 : 0.4, pointerEvents: selectedId ? 'auto' : 'none' }}>
                    <SectionHead icon={<Crop size={12} />}>Crop Shape</SectionHead>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        {[
                            { type: 'square', label: '1:1', icon: <Square size={13} /> },
                            { type: 'portrait', label: '4:5', icon: <RectangleVertical size={13} /> },
                            { type: 'landscape', label: '16:9', icon: <RectangleHorizontal size={13} /> },
                            { type: 'reset', label: 'Reset', icon: <RotateCcw size={13} /> },
                        ].map(({ type, label, icon }) => (
                            <button
                                key={type}
                                onClick={() => applyCrop(type)}
                                style={{
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    gap: 5, padding: '7px 4px',
                                    background: '#F8FAFC', color: '#64748B',
                                    border: `1px solid ${TOKENS.colors.border}`,
                                    borderRadius: 6, fontSize: '0.76rem', fontWeight: 600,
                                    cursor: 'pointer',
                                }}
                            >
                                {icon} {label}
                            </button>
                        ))}
                    </div>
                </div>

                {!selectedId && hasImages && (
                    <p style={{
                        fontSize: '0.72rem', color: TOKENS.colors.textDim,
                        marginTop: 10, textAlign: 'center', lineHeight: 1.4,
                    }}>
                        Tap a photo on the canvas to select it
                    </p>
                )}
            </div>
        </div>
    );

    // ── Render ─────────────────────────────────────────────────────────────
    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 2000,
            background: TOKENS.colors.background,
            display: 'flex', flexDirection: 'column',
            fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
            color: TOKENS.colors.text,
            overflow: 'hidden',
        }}>
            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                * { box-sizing: border-box; }
                input[type=range] { -webkit-appearance: none; appearance: none; height: 5px; border-radius: 3px; background: #E2E8F0; outline: none; }
                input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; border-radius: 50%; background: #6366F1; cursor: pointer; border: 2px solid white; box-shadow: 0 1px 4px rgba(0,0,0,0.2); }
                input[type=range]:disabled::-webkit-slider-thumb { background: #C7D2FE; cursor: not-allowed; }
                ::-webkit-scrollbar { width: 4px; height: 4px; }
                ::-webkit-scrollbar-track { background: transparent; }
                ::-webkit-scrollbar-thumb { background: #CBD5E1; border-radius: 2px; }
            `}</style>

            {/* ── Header ───────────────────────────────────────────────── */}
            <header style={{
                padding: bp.isMobile ? '8px 12px' : '10px 16px',
                backgroundColor: 'rgba(255,255,255,0.95)',
                backdropFilter: 'blur(12px)',
                borderBottom: `1px solid ${TOKENS.colors.border}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                zIndex: 30,
                flexShrink: 0,
            }}>
                {/* Left: Back + Title */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'white',
                            border: `1px solid ${TOKENS.colors.border}`,
                            color: TOKENS.colors.text,
                            cursor: 'pointer',
                            display: 'flex', alignItems: 'center', gap: 5,
                            fontSize: '0.82rem', fontWeight: 700,
                            padding: bp.isMobile ? '6px 10px' : '7px 14px',
                            borderRadius: 8, transition: 'all 0.2s',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                        }}
                    >
                        <ArrowLeft size={16} />
                        {!bp.isMobile && backLabel}
                    </button>

                    {!bp.isMobile && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{
                                width: 30, height: 30, borderRadius: 8,
                                background: '#EEF2FF', color: TOKENS.colors.primary,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                                <Layers size={16} />
                            </div>
                            {bp.isDesktop && (
                                <span style={{ fontSize: '1.05rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                    Canvas Editor
                                </span>
                            )}
                        </div>
                    )}
                </div>

                {/* Right: status + export */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    {loadingCount > 0 && (
                        <div style={{
                            display: 'flex', alignItems: 'center', gap: 5,
                            fontSize: '0.75rem', color: TOKENS.colors.textDim,
                            whiteSpace: 'nowrap',
                        }}>
                            <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                            {!bp.isMobile && `Loading ${loadingCount}…`}
                        </div>
                    )}
                    <button
                        onClick={handleExport}
                        disabled={isExporting || !allLoaded}
                        aria-label="Export collage as HD JPG"
                        style={{
                            display: 'flex', alignItems: 'center', gap: 6,
                            padding: bp.isMobile ? '7px 12px' : '8px 18px',
                            borderRadius: 8,
                            background: (!allLoaded || isExporting)
                                ? '#C7D2FE'
                                : `linear-gradient(135deg, ${TOKENS.colors.primary}, ${TOKENS.colors.primaryHover})`,
                            border: 'none', color: 'white', fontWeight: 700,
                            cursor: (!allLoaded || isExporting) ? 'not-allowed' : 'pointer',
                            fontSize: '0.82rem', transition: 'all 0.2s',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {isExporting
                            ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} />
                            : <Download size={15} />
                        }
                        {!bp.isMobile && (isExporting ? 'Exporting…' : !allLoaded ? 'Loading…' : 'Export HD')}
                    </button>
                </div>
            </header>

            {/* ── Body ─────────────────────────────────────────────────── */}
            {bp.isDesktop ? (
                /* ── DESKTOP: sidebar left, canvas right ── */
                <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
                    {/* Sidebar */}
                    <div style={{
                        width: 280,
                        background: TOKENS.colors.surface,
                        borderRight: `1px solid ${TOKENS.colors.border}`,
                        padding: '20px 16px',
                        overflowY: 'auto',
                        display: 'flex', flexDirection: 'column', gap: 20,
                        flexShrink: 0,
                    }}>
                        <div>
                            <SectionHead>Photos ({photoCount}/{availablePhotos.length})</SectionHead>
                            <PhotosPanel />
                        </div>

                        <hr style={hrStyle} />

                        <div style={{
                            opacity: hasImages ? 1 : 0.4,
                            pointerEvents: hasImages ? 'auto' : 'none',
                        }}>
                            <ToolsPanel />
                        </div>
                    </div>

                    {/* Canvas */}
                    <CanvasArea
                        containerRef={containerRef}
                        scale={scale}
                        stageRef={stageRef}
                        images={images}
                        setImages={setImages}
                        selectedId={selectedId}
                        setSelectedId={setSelectedId}
                        setActiveLayoutCols={setActiveLayoutCols}
                        checkDeselect={checkDeselect}
                        handleLoaded={handleLoaded}
                        loadedIds={loadedIds}
                    />
                </div>
            ) : (
                /* ── MOBILE / TABLET: canvas top, tabs bottom ── */
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    {/* Canvas fills remaining space */}
                    <div style={{ flex: 1, overflow: 'hidden', minHeight: 0 }}>
                        <CanvasArea
                            containerRef={containerRef}
                            scale={scale}
                            stageRef={stageRef}
                            images={images}
                            setImages={setImages}
                            selectedId={selectedId}
                            setSelectedId={setSelectedId}
                            setActiveLayoutCols={setActiveLayoutCols}
                            checkDeselect={checkDeselect}
                            handleLoaded={handleLoaded}
                            loadedIds={loadedIds}
                        />
                    </div>

                    {/* Bottom panel */}
                    <div style={{
                        background: TOKENS.colors.surface,
                        borderTop: `1px solid ${TOKENS.colors.border}`,
                        flexShrink: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        maxHeight: drawerOpen ? '42vh' : 44,
                        transition: 'max-height 0.3s ease',
                        overflow: 'hidden',
                    }}>
                        {/* Tab bar */}
                        <div style={{
                            display: 'flex',
                            borderBottom: drawerOpen ? `1px solid ${TOKENS.colors.border}` : 'none',
                            flexShrink: 0,
                        }}>
                            {[
                                { key: 'photos', label: 'Photos', icon: <Images size={14} /> },
                                { key: 'tools', label: 'Tools', icon: <Settings2 size={14} /> },
                            ].map(tab => (
                                <button
                                    key={tab.key}
                                    onClick={() => {
                                        if (mobileTab === tab.key) {
                                            setDrawerOpen(v => !v);
                                        } else {
                                            setMobileTab(tab.key);
                                            setDrawerOpen(true);
                                        }
                                    }}
                                    style={{
                                        flex: 1,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                                        padding: '10px 8px',
                                        background: mobileTab === tab.key && drawerOpen
                                            ? TOKENS.colors.primaryLight
                                            : 'transparent',
                                        color: mobileTab === tab.key && drawerOpen
                                            ? TOKENS.colors.primary
                                            : TOKENS.colors.textDim,
                                        border: 'none',
                                        borderBottom: mobileTab === tab.key && drawerOpen
                                            ? `2px solid ${TOKENS.colors.primary}`
                                            : '2px solid transparent',
                                        cursor: 'pointer',
                                        fontSize: '0.8rem', fontWeight: 700,
                                        transition: 'all 0.15s',
                                    }}
                                >
                                    {tab.icon} {tab.label}
                                    {tab.key === 'photos' && photoCount > 0 && (
                                        <span style={{
                                            background: TOKENS.colors.primary,
                                            color: 'white',
                                            borderRadius: 10,
                                            padding: '1px 6px',
                                            fontSize: '0.65rem',
                                            fontWeight: 800,
                                        }}>{photoCount}</span>
                                    )}
                                    <span style={{ marginLeft: 2, opacity: 0.5 }}>
                                        {drawerOpen && mobileTab === tab.key
                                            ? <ChevronDown size={12} />
                                            : <ChevronUp size={12} />}
                                    </span>
                                </button>
                            ))}
                        </div>

                        {/* Panel content */}
                        {drawerOpen && (
                            <div style={{
                                overflowY: 'auto',
                                padding: '12px 16px',
                                flex: 1,
                            }}>
                                {mobileTab === 'photos' ? <PhotosPanel /> : <ToolsPanel />}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

// ─── CanvasArea (extracted to avoid re-render issues) ───────────────────────
const CanvasArea = ({
    containerRef, scale, stageRef, images, setImages,
    selectedId, setSelectedId, setActiveLayoutCols,
    checkDeselect, handleLoaded, loadedIds,
}) => (
    <div
        ref={containerRef}
        style={{
            flex: 1,
            width: '100%',
            height: '100%',
            backgroundColor: '#E2E8F0',
            backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
            backgroundSize: '20px 20px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            position: 'relative', overflow: 'hidden',
        }}
    >
        <div style={{
            width: CANVAS_WIDTH * scale,
            height: CANVAS_HEIGHT * scale,
            boxShadow: '0 20px 60px -10px rgba(0,0,0,0.28)',
            backgroundColor: 'white',
            position: 'relative',
            overflow: 'hidden',
            flexShrink: 0,
        }}>
            <Stage
                width={CANVAS_WIDTH * scale}
                height={CANVAS_HEIGHT * scale}
                scaleX={scale}
                scaleY={scale}
                onMouseDown={checkDeselect}
                onTouchStart={checkDeselect}
                ref={stageRef}
                style={{ cursor: selectedId ? 'move' : 'default', display: 'block' }}
            >
                <Layer>
                    <Rect x={0} y={0} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="white" />

                    {images.length === 0 && (
                        <KonvaText
                            x={CANVAS_WIDTH / 2 - 340}
                            y={CANVAS_HEIGHT / 2 - 18}
                            width={680}
                            align="center"
                            text="← Select photos from the panel below to begin"
                            fontSize={26}
                            fill="#CBD5E1"
                        />
                    )}

                    {images.map((img, i) => {
                        if (img.type === 'text') {
                            return (
                                <URLText
                                    key={img.id}
                                    shapeProps={img}
                                    isSelected={img.id === selectedId}
                                    onSelect={() => setSelectedId(img.id)}
                                    onChange={newAttrs => {
                                        const imgs = images.slice();
                                        imgs[i] = newAttrs;
                                        setImages(imgs);
                                    }}
                                />
                            );
                        }
                        return (
                            <URLImage
                                key={img.id}
                                imageElem={img}
                                shapeProps={img}
                                isSelected={img.id === selectedId}
                                onSelect={() => setSelectedId(img.id)}
                                onLoaded={handleLoaded}
                                onChange={newAttrs => {
                                    const imgs = images.slice();
                                    imgs[i] = newAttrs;
                                    setImages(imgs);
                                    setActiveLayoutCols(null);
                                }}
                            />
                        );
                    })}
                </Layer>
            </Stage>
        </div>

        {/* Info badge */}
        <div style={{
            position: 'absolute', bottom: 12, right: 12,
            background: 'rgba(255,255,255,0.9)',
            padding: '4px 10px', borderRadius: 20,
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            fontSize: '0.7rem', fontWeight: 700,
            color: TOKENS.colors.textDim,
            display: 'flex', alignItems: 'center', gap: 5,
            pointerEvents: 'none',
            backdropFilter: 'blur(8px)',
        }}>
            <Maximize size={12} color={TOKENS.colors.primary} />
            {(CANVAS_WIDTH * scale).toFixed(0)} × {(CANVAS_HEIGHT * scale).toFixed(0)}
        </div>
    </div>
);

// ─── Style helpers ───────────────────────────────────────────────────────────
const SectionHead = ({ children, icon }) => (
    <div style={{
        fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.06em',
        color: TOKENS.colors.textDim, marginBottom: 10, fontWeight: 800,
        display: 'flex', alignItems: 'center', gap: 5,
    }}>
        {icon}
        {children}
    </div>
);

const LayoutBtn = ({ children, onClick, disabled }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        style={{
            padding: '10px 4px',
            background: disabled ? '#F8FAFC' : 'white',
            border: `1px solid ${TOKENS.colors.border}`,
            borderRadius: 8,
            color: disabled ? '#CBD5E1' : '#475569',
            fontSize: '0.78rem', fontWeight: 700,
            cursor: disabled ? 'not-allowed' : 'pointer',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', gap: 6,
            transition: 'all 0.15s',
        }}
    >
        {children}
    </button>
);

const ActionBtn = ({ children, onClick, disabled, style: extraStyle }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        style={{
            padding: '7px 8px',
            background: disabled ? '#F8FAFC' : TOKENS.colors.primaryLight,
            color: disabled ? '#CBD5E1' : '#4F46E5',
            border: `1px solid ${disabled ? '#E2E8F0' : '#C7D2FE'}`,
            borderRadius: 8,
            fontSize: '0.76rem', fontWeight: 700,
            cursor: disabled ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
            transition: 'all 0.15s',
            ...extraStyle,
        }}
    >
        {children}
    </button>
);

const hrStyle = {
    border: 'none',
    borderTop: `1px solid ${TOKENS.colors.border}`,
    margin: 0,
};

export default CollageManager;