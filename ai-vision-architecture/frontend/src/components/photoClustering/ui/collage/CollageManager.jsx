import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Stage, Layer, Image as KonvaImage, Transformer, Rect, Text as KonvaText } from 'react-konva';
import {
    Download, Layout, LayoutGrid, Layers, ArrowLeft, Loader2,
    BringToFront, SendToBack, Trash2, Maximize,
    Square, RectangleHorizontal, RectangleVertical, RotateCcw, Crop, Palette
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
        background: '#F8FAFC',
        surface: '#FFFFFF',
        border: '#E2E8F0',
        text: '#1E293B',
        textDim: '#64748B',
    }
};

const constrainDragBox = (pos, node) => {
    if (!node) return pos;
    const stage = node.getStage();
    const scale = stage ? stage.scaleX() : 1;
    const MIN_VISIBLE = 50 * scale;

    const bw = node.width() * Math.abs(node.scaleX()) * scale;
    const bh = node.height() * Math.abs(node.scaleY()) * scale;

    const maxX = CANVAS_WIDTH * scale - MIN_VISIBLE;
    const minX = -bw + MIN_VISIBLE;
    const maxY = CANVAS_HEIGHT * scale - MIN_VISIBLE;
    const minY = -bh + MIN_VISIBLE;

    return {
        x: Math.max(minX, Math.min(pos.x, maxX)),
        y: Math.max(minY, Math.min(pos.y, maxY)),
    };
};

// ---------------------------------------------------------------------------
// TemplatePreview
// ---------------------------------------------------------------------------
const TemplatePreview = ({ template, onClick, isActive }) => {
    const previewW = 120;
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
                border: isActive ? `2px solid ${TOKENS.colors.primary}` : '2px solid #E2E8F0',
                borderRadius: '8px',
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
                padding: '4px 6px', fontSize: '0.65rem', fontWeight: '600',
                color: TOKENS.colors.text, textAlign: 'center',
                borderTop: '1px solid #F1F5F9'
            }}>
                {template.name}
            </div>
        </div>
    );
};

// ---------------------------------------------------------------------------
// fetchImageSafe — CORS-safe image fetcher with two proxy fallbacks
// ---------------------------------------------------------------------------
const fetchImageSafe = async (imageUrl) => {
    const cacheBustedUrl = imageUrl.includes('?')
        ? `${imageUrl}&cors_t=${Date.now()}`
        : `${imageUrl}?cors_t=${Date.now()}`;

    try {
        const res = await fetch(cacheBustedUrl, { mode: 'cors' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.blob();
    } catch {
        try {
            const res1 = await fetch(`https://corsproxy.io/?url=${encodeURIComponent(imageUrl)}`);
            if (!res1.ok) throw new Error(`Proxy1 HTTP ${res1.status}`);
            return await res1.blob();
        } catch {
            const res2 = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(imageUrl)}`);
            if (!res2.ok) throw new Error(`Proxy2 HTTP ${res2.status}`);
            return await res2.blob();
        }
    }
};

// ---------------------------------------------------------------------------
// URLImage
// Fixes applied:
//   • shapePropsRef + onChangeRef  → stale-closure bug
//   • objectUrl at effect scope    → reliable cleanup
//   • crossOrigin = "anonymous"    → prevents canvas taint on export
//   • Delayed revoke (500 ms)      → Konva/GPU has time to copy texture
//   • onLoaded callback            → parent tracks all-images-ready
//   • origWidth / origHeight       → crop reset restores correct size
//   • isLoading wired to UI        → user sees placeholder while fetching
// ---------------------------------------------------------------------------
const URLImage = ({ imageElem, shapeProps, isSelected, onSelect, onChange, onLoaded }) => {
    const shapeRef = useRef();
    const trRef = useRef();
    const [image, setImage] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // Always-current refs — avoid stale closure inside async callbacks
    const shapePropsRef = useRef(shapeProps);
    useEffect(() => { shapePropsRef.current = shapeProps; });

    const onChangeRef = useRef(onChange);
    useEffect(() => { onChangeRef.current = onChange; });

    const onLoadedRef = useRef(onLoaded);
    useEffect(() => { onLoadedRef.current = onLoaded; });

    useEffect(() => {
        let isMounted = true;
        let objectUrl = null;   // ← effect-scope so cleanup always reaches it

        const loadImg = async () => {
            setIsLoading(true);
            try {
                const blob = await fetchImageSafe(imageElem.url);
                if (!isMounted) return;

                objectUrl = window.URL.createObjectURL(blob);

                const img = new window.Image();
                img.crossOrigin = 'anonymous'; // ← prevent canvas taint
                img.src = objectUrl;

                img.onload = () => {
                    if (!isMounted) return;

                    // Delay revoke so Konva/GPU has time to copy the texture
                    setTimeout(() => {
                        if (objectUrl) window.URL.revokeObjectURL(objectUrl);
                        objectUrl = null;
                    }, 500);

                    setImage(img);
                    setIsLoading(false);
                    onLoadedRef.current?.(imageElem.id);

                    // First-time load: fit image inside its slot & store originals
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
                            fitW = containerW;
                            fitH = containerW / imgRatio;
                        } else {
                            fitH = containerH;
                            fitW = containerH * imgRatio;
                        }

                        const xOffset = (containerW - fitW) / 2;
                        const yOffset = (containerH - fitH) / 2;

                        onChangeRef.current({
                            ...sp,
                            naturalWidth: nW,
                            naturalHeight: nH,
                            origWidth: Math.max(50, fitW),  // ← for crop reset
                            origHeight: Math.max(50, fitH),  // ← for crop reset
                            x: (sp.x || 0) + xOffset,
                            y: (sp.y || 0) + yOffset,
                            width: Math.max(50, fitW),
                            height: Math.max(50, fitH),
                        });
                    }
                };

                img.onerror = () => {
                    if (isMounted) setIsLoading(false);
                };
            } catch (err) {
                console.error('Failed to load image for canvas:', err);
                if (isMounted) setIsLoading(false);
            }
        };

        loadImg();

        return () => {
            isMounted = false;
            // Revoke immediately on unmount if timeout hasn't fired yet
            if (objectUrl) {
                window.URL.revokeObjectURL(objectUrl);
                objectUrl = null;
            }
        };
    }, [imageElem.url, imageElem.id]);

    useEffect(() => {
        if (isSelected && trRef.current && image) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected, image]);

    // Placeholder while loading
    if (!image) {
        return (
            <>
                <Rect
                    {...shapeProps}
                    fill={isLoading ? '#F1F5F9' : '#FEE2E2'}
                    stroke="#CBD5E1"
                    strokeWidth={2}
                    dash={[8, 6]}
                />
                <KonvaText
                    x={shapeProps.x}
                    y={shapeProps.y + (shapeProps.height / 2) - 10}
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
                dragBoundFunc={(pos) => constrainDragBox(pos, shapeRef.current)}
                onDragEnd={e => {
                    onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() });
                }}
                onTransformEnd={() => {
                    const node = shapeRef.current;
                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    node.scaleX(1);
                    node.scaleY(1);
                    
                    const newW = Math.max(5, node.width() * scaleX);
                    const newH = Math.max(5, node.height() * scaleY);
                    
                    const MIN_VISIBLE = 50;
                    const maxX = CANVAS_WIDTH - MIN_VISIBLE;
                    const minX = -newW + MIN_VISIBLE;
                    const maxY = CANVAS_HEIGHT - MIN_VISIBLE;
                    const minY = -newH + MIN_VISIBLE;

                    onChange({
                        ...shapeProps,
                        x: Math.max(minX, Math.min(node.x(), maxX)),
                        y: Math.max(minY, Math.min(node.y(), maxY)),
                        rotation: node.rotation(),
                        width: newW,
                        height: newH,
                    });
                }}
            />
            {isSelected && (
                <Transformer
                    ref={trRef}
                    keepRatio={false}
                    boundBoxFunc={(oldBox, newBox) =>
                        newBox.width < 20 || newBox.height < 20 ? oldBox : newBox
                    }
                />
            )}
        </>
    );
};

// ---------------------------------------------------------------------------
// URLText  (NEW)
// Text layers now get a Transformer so users can select, move, and resize them
// ---------------------------------------------------------------------------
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
                x={shapeProps.x}
                y={shapeProps.y}
                text={shapeProps.text}
                fontSize={shapeProps.fontSize || 24}
                fontStyle={shapeProps.fontStyle || 'normal'}
                fill={shapeProps.fill || '#1E293B'}
                width={shapeProps.width}
                align={shapeProps.align || 'left'}
                rotation={shapeProps.rotation || 0}
                draggable
                dragBoundFunc={(pos) => constrainDragBox(pos, shapeRef.current)}
                onClick={onSelect}
                onTap={onSelect}
                onDragEnd={e => onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() })}
                onTransformEnd={() => {
                    const node = shapeRef.current;
                    const scaleX = node.scaleX();
                    node.scaleX(1);
                    node.scaleY(1);
                    
                    const newW = Math.max(40, (shapeProps.width || 200) * scaleX);
                    const newH = node.height() * scaleX;
                    const MIN_VISIBLE = 50;
                    const maxX = CANVAS_WIDTH - MIN_VISIBLE;
                    const minX = -newW + MIN_VISIBLE;
                    const maxY = CANVAS_HEIGHT - MIN_VISIBLE;
                    const minY = -newH + MIN_VISIBLE;

                    onChange({
                        ...shapeProps,
                        x: Math.max(minX, Math.min(node.x(), maxX)),
                        y: Math.max(minY, Math.min(node.y(), maxY)),
                        rotation: node.rotation(),
                        width: newW,
                    });
                }}
            />
            {isSelected && (
                <Transformer
                    ref={trRef}
                    enabledAnchors={['middle-left', 'middle-right']}
                    boundBoxFunc={(oldBox, newBox) =>
                        newBox.width < 40 ? oldBox : newBox
                    }
                />
            )}
        </>
    );
};

// ---------------------------------------------------------------------------
// CollageManager
// ---------------------------------------------------------------------------
const CollageManager = ({ initialPhotos = [], onClose, backLabel = 'Back' }) => {
    const [images, setImages] = useState([]);
    const [availablePhotos, setAvailablePhotos] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [isExporting, setIsExporting] = useState(false);
    const [scale, setScale] = useState(0.5);
    const [gap, setGap] = useState(20);
    const [activeLayoutCols, setActiveLayoutCols] = useState(null);
    const [loadedIds, setLoadedIds] = useState(new Set()); // ← tracks loaded images

    const stageRef = useRef(null);
    const containerRef = useRef(null);
    const isMountedRef = useRef(true); // ← guard for async callbacks after unmount

    const { addToast } = useToast();

    useEffect(() => () => { isMountedRef.current = false; }, []);

    // -----------------------------------------------------------------------
    // Derived: are all non-text images loaded?
    // -----------------------------------------------------------------------
    const allLoaded = images
        .filter(i => i.type !== 'text' && i.url)
        .every(i => loadedIds.has(i.id));

    const handleLoaded = useCallback((id) => {
        setLoadedIds(prev => new Set([...prev, id]));
    }, []);

    // -----------------------------------------------------------------------
    // Grid layout (pure)
    // -----------------------------------------------------------------------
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

            let drawW = widthPerCell;
            let drawH = heightPerCell;

            if (img.naturalWidth && img.naturalHeight) {
                const imgRatio = img.naturalWidth / img.naturalHeight;
                const cellRatio = widthPerCell / heightPerCell;
                if (imgRatio > cellRatio) {
                    drawH = widthPerCell / imgRatio;
                } else {
                    drawW = heightPerCell * imgRatio;
                }
            }

            const xOffset = (widthPerCell - drawW) / 2;
            const yOffset = (heightPerCell - drawH) / 2;

            return {
                ...img,
                x: gapSize + col * (widthPerCell + gapSize) + xOffset,
                y: gapSize + row * (heightPerCell + gapSize) + yOffset,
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

    // -----------------------------------------------------------------------
    // Load initial photos — deduplicated by URL
    // -----------------------------------------------------------------------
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

    // -----------------------------------------------------------------------
    // Fit canvas scale to container — clamped to prevent near-zero scale
    // -----------------------------------------------------------------------
    useEffect(() => {
        const resize = () => {
            if (!containerRef.current) return;
            const w = containerRef.current.clientWidth;
            const h = containerRef.current.clientHeight;
            setScale(Math.max(0.1, Math.min((w - 80) / CANVAS_WIDTH, (h - 80) / CANVAS_HEIGHT)));
        };
        resize();
        window.addEventListener('resize', resize);
        return () => window.removeEventListener('resize', resize);
    }, []);

    // -----------------------------------------------------------------------
    // Deselect when clicking empty stage area
    // -----------------------------------------------------------------------
    const checkDeselect = (e) => {
        if (e.target === e.target.getStage()) setSelectedId(null);
    };

    // -----------------------------------------------------------------------
    // Keyboard delete — guarded against text input focus
    // -----------------------------------------------------------------------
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

    // -----------------------------------------------------------------------
    // Layer manipulation
    // -----------------------------------------------------------------------
    const bringToFront = () => {
        if (!selectedId) return;
        setImages(prev => {
            const items = prev.slice();
            const idx = items.findIndex(i => i.id === selectedId);
            if (idx < items.length - 1) {
                const [item] = items.splice(idx, 1);
                items.push(item);
            }
            return items;
        });
    };

    const sendToBack = () => {
        if (!selectedId) return;
        setImages(prev => {
            const items = prev.slice();
            const idx = items.findIndex(i => i.id === selectedId);
            if (idx > 0) {
                const [item] = items.splice(idx, 1);
                items.unshift(item);
            }
            return items;
        });
    };

    const handleDelete = () => {
        if (!selectedId) return;
        setImages(prev => prev.filter(img => img.id !== selectedId));
        setSelectedId(null);
    };

    // -----------------------------------------------------------------------
    // Toggle photo on/off canvas
    // -----------------------------------------------------------------------
    const togglePhoto = (photo) => {
        const exists = images.find(img => img.id === photo.id);
        if (exists) {
            setImages(images.filter(img => img.id !== photo.id));
            if (selectedId === photo.id) setSelectedId(null);
        } else {
            const staggerX = (Math.random() * 100) - 50;
            const staggerY = (Math.random() * 100) - 50;
            setImages(prev => [...prev, {
                id: photo.id,
                url: photo.url,
                x: CANVAS_WIDTH / 2 - 150 + staggerX,
                y: CANVAS_HEIGHT / 2 - 150 + staggerY,
                width: 300,
                height: 300,
                rotation: 0,
            }]);
            setSelectedId(photo.id);
            setActiveLayoutCols(null);
        }
    };

    // -----------------------------------------------------------------------
    // Apply design template
    // -----------------------------------------------------------------------
    const applyTemplate = (template) => {
        const imageSlots = template.layers.filter(l => l.type === 'image');
        const textSlots = template.layers.filter(l => l.type === 'text');

        const newImages = imageSlots
            .map((slot, i) => {
                const photo = availablePhotos.length > 0
                    ? availablePhotos[i % availablePhotos.length]
                    : null;
                if (!photo) return null;
                return {
                    id: photo.id,
                    url: photo.url,
                    x: slot.x,
                    y: slot.y,
                    width: slot.width,
                    height: slot.height,
                    rotation: 0,
                    isTemplateSlot: true,
                };
            })
            .filter(Boolean);

        const textImages = textSlots.map(slot => ({
            id: uuidv4(),
            type: 'text',
            text: slot.text,
            fontSize: slot.fontSize || 24,
            fontStyle: slot.fontStyle || 'normal',
            fill: slot.fill || '#1E293B',
            x: slot.x,
            y: slot.y,
            width: slot.width || 400,
            align: slot.align || 'left',
            rotation: 0,
        }));

        setImages([...newImages, ...textImages]);
        setSelectedId(null);
        setActiveLayoutCols(null);
    };

    // -----------------------------------------------------------------------
    // Crop — uses origWidth/origHeight for accurate reset
    // -----------------------------------------------------------------------
    const applyCrop = (ratioType) => {
        if (!selectedId) return;
        setImages(prev => {
            const items = prev.slice();
            const idx = items.findIndex(i => i.id === selectedId);
            if (idx === -1) return prev;

            const img = { ...items[idx] };
            if (!img.naturalWidth || !img.naturalHeight) return prev;

            const nW = img.naturalWidth;
            const nH = img.naturalHeight;
            let crop, newW = img.width, newH = img.height;

            if (ratioType === 'reset') {
                crop = undefined;
                // Restore to original fit dimensions stored at first load
                newW = img.origWidth || img.width;
                newH = img.origHeight || img.height;
            } else {
                const ratioMap = { square: 1, portrait: 4 / 5, landscape: 16 / 9 };
                const targetRatio = ratioMap[ratioType] ?? 1;
                const imageRatio = nW / nH;

                let cropW, cropH;
                if (imageRatio > targetRatio) {
                    cropW = nH * targetRatio;
                    cropH = nH;
                } else {
                    cropH = nW / targetRatio;
                    cropW = nW;
                }

                crop = {
                    x: (nW - cropW) / 2,
                    y: (nH - cropH) / 2,
                    width: cropW,
                    height: cropH,
                };
                newH = img.width / targetRatio;
            }

            items[idx] = { ...img, crop, width: newW, height: newH };
            return items;
        });
        setActiveLayoutCols(null);
    };

    // -----------------------------------------------------------------------
    // Export — Blob conversion, allLoaded guard, isMountedRef safety
    // -----------------------------------------------------------------------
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
                    pixelRatio: 2,
                    mimeType: 'image/jpeg',
                    quality: 1,
                });

                // Convert dataURL → Blob for reliable cross-browser download
                const byteString = atob(dataURL.split(',')[1]);
                const ab = new ArrayBuffer(byteString.length);
                const ia = new Uint8Array(ab);
                for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
                const blob = new Blob([ab], { type: 'image/jpeg' });

                saveAs(blob, `Photo-Collage-${Date.now()}.jpg`);
                addToast('Collage exported successfully!', 'success');
            } catch (err) {
                console.error('Export failed:', err);
                addToast('Export failed. Ensure all images have loaded and try again.', 'error');
            } finally {
                if (isMountedRef.current) setIsExporting(false);
            }
        }, 150);
    };

    // -----------------------------------------------------------------------
    // Render
    // -----------------------------------------------------------------------
    const loadingCount = images.filter(i => i.type !== 'text' && i.url && !loadedIds.has(i.id)).length;

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 2000,
            background: TOKENS.colors.background,
            display: 'flex', flexDirection: 'column',
            fontFamily: '"Inter", -apple-system, sans-serif',
            color: TOKENS.colors.text,
            overflow: 'hidden',
        }}>
            <style>{`
                .collage-sidebar {
                    width: 300px;
                    background: ${TOKENS.colors.surface};
                    border-right: 1px solid ${TOKENS.colors.border};
                    padding: 1.5rem;
                    overflow-y: auto;
                    display: flex;
                    flex-direction: column;
                    gap: 2rem;
                    z-index: 20;
                    flex-shrink: 0;
                }
                .collage-step2-wrapper {
                    display: flex;
                    flex-direction: column;
                    gap: 2rem;
                }
                
                @media (max-width: 1024px) {
                    .collage-editor-main { flex-direction: column-reverse !important; }
                    .collage-sidebar {
                        width: 100% !important;
                        height: clamp(220px, 35vh, 320px) !important;
                        max-height: none !important;
                        border-right: none !important;
                        border-top: 1px solid #E2E8F0 !important;
                        flex-direction: row !important;
                        flex-wrap: nowrap !important;
                        overflow-x: auto !important;
                        overflow-y: hidden !important;
                        gap: 1.5rem !important;
                        padding: 1rem !important;
                        align-items: flex-start !important;
                    }
                    .collage-step2-wrapper {
                        display: flex !important;
                        flex-direction: row !important;
                        flex-wrap: nowrap !important;
                        gap: 1.5rem !important;
                        align-items: flex-start !important;
                        flex-shrink: 0 !important;
                    }
                    .collage-sidebar hr, .collage-step2-wrapper hr {
                        display: none !important;
                    }
                    .collage-sidebar-section { 
                        min-width: 250px !important; 
                        flex-shrink: 0 !important;
                        display: flex !important;
                        flex-direction: column !important;
                    }
                    .collage-header-title, .collage-header-divider, .collage-export-label { 
                        display: none !important; 
                    }
                    .collage-photo-grid { 
                        grid-template-columns: repeat(3, 1fr) !important; 
                        gap: 0.5rem !important;
                    }
                }
            `}</style>

            {/* ── Header ─────────────────────────────────────────────────────── */}
            <header style={{
                padding: '1rem',
                backgroundColor: 'rgba(255,255,255,0.9)',
                backdropFilter: 'blur(12px)',
                borderBottom: `1px solid ${TOKENS.colors.border}`,
                display: 'flex', flexWrap: 'wrap',
                justifyContent: 'space-between', alignItems: 'center',
                gap: '0.75rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                zIndex: 30,         // ← header always above sidebar
                flexShrink: 0,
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
                            transition: 'all 0.2s',
                        }}
                    >
                        <ArrowLeft size={18} /> {backLabel}
                    </button>
                    <div className="collage-header-divider" style={{ width: '1px', height: '24px', background: TOKENS.colors.border }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{
                            width: '32px', height: '32px', borderRadius: '8px',
                            background: '#EEF2FF', color: TOKENS.colors.primary,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            <Layers size={18} />
                        </div>
                        <h2 className="collage-header-title" style={{ fontSize: '1.25rem', fontWeight: '700', margin: 0 }}>
                            Interactive Canvas Editor
                        </h2>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    {/* Loading indicator */}
                    {loadingCount > 0 && (
                        <div style={{
                            display: 'flex', alignItems: 'center', gap: '0.4rem',
                            fontSize: '0.8rem', color: TOKENS.colors.textDim,
                        }}>
                            <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                            Loading {loadingCount} image{loadingCount > 1 ? 's' : ''}…
                        </div>
                    )}
                    <button
                        onClick={handleExport}
                        disabled={isExporting || !allLoaded}
                        aria-label="Export collage as HD JPG"
                        style={{
                            display: 'flex', alignItems: 'center', gap: '0.5rem',
                            padding: '0.6rem 1.25rem', borderRadius: '8px',
                            background: (!allLoaded || isExporting)
                                ? '#C7D2FE'
                                : `linear-gradient(135deg, ${TOKENS.colors.primary} 0%, ${TOKENS.colors.primaryHover} 100%)`,
                            border: 'none', color: 'white', fontWeight: '600',
                            cursor: (!allLoaded || isExporting) ? 'not-allowed' : 'pointer',
                            fontSize: '0.9rem', transition: 'all 0.2s',
                        }}
                    >
                        {isExporting
                            ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                            : <Download size={18} />
                        }
                        <span className="collage-export-label">
                            {isExporting ? 'Exporting HD…' : !allLoaded ? 'Loading…' : 'Export HD JPG'}
                        </span>
                    </button>
                </div>
            </header>

            {/* ── Main Editor ─────────────────────────────────────────────────── */}
            <div className="collage-editor-main" style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

                {/* ── Sidebar ─────────────────────────────────────────────────── */}
                <div className="collage-sidebar">

                    {/* ── Step 1: Cluster Photos ─────────────────────────────── */}
                    <div className="collage-sidebar-section">
                        <h3 style={sectionHeadStyle}>
                            Step 1: Choose Photos ({images.filter(i => i.type !== 'text').length}/{availablePhotos.length})
                        </h3>
                        <div
                            className="collage-photo-grid"
                            style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}
                        >
                            {availablePhotos.map((photo, index) => {
                                const isAdded = images.some(img => img.id === photo.id);
                                return (
                                    <div
                                        key={photo.id}
                                        role="checkbox"
                                        aria-checked={isAdded}
                                        aria-label={`Photo ${index + 1} — ${isAdded ? 'on canvas' : 'not on canvas'}`}
                                        tabIndex={0}
                                        onClick={() => togglePhoto(photo)}
                                        onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && togglePhoto(photo)}
                                        style={{
                                            aspectRatio: '1', borderRadius: '6px', overflow: 'hidden',
                                            cursor: 'pointer',
                                            border: isAdded ? `2px solid ${TOKENS.colors.primary}` : '2px solid transparent',
                                            opacity: isAdded ? 1 : 0.6,
                                            transition: 'all 0.1s',
                                            backgroundImage: `url(${photo.url})`,
                                            backgroundSize: 'cover',
                                            backgroundPosition: 'center',
                                        }}
                                    />
                                );
                            })}
                        </div>
                    </div>

                    <hr style={hrStyle} />

                    {/* ── Step 2: Tools (Locked until photos selected) ───────── */}
                    <div className="collage-step2-wrapper" style={{
                        opacity: images.length === 0 ? 0.4 : 1,
                        pointerEvents: images.length === 0 ? 'none' : 'auto',
                    }}>
                        {/* Auto-Grid Layouts */}
                        <div className="collage-sidebar-section">
                            <h3 style={sectionHeadStyle}>Step 2: Auto-Grid Layouts</h3>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <button onClick={() => handleAutoLayoutSelected('grid2')} style={layoutBtnStyle}>
                                    <Layout size={20} /> 2 Col
                                </button>
                                <button onClick={() => handleAutoLayoutSelected('grid3')} style={layoutBtnStyle}>
                                    <LayoutGrid size={20} /> 3 Col
                                </button>
                            </div>

                            <div style={{ marginTop: '1.5rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', alignItems: 'center' }}>
                                    <h3 style={{ ...sectionHeadStyle, margin: 0 }}>Generation Gap</h3>
                                    <span style={{ fontSize: '0.8rem', fontWeight: '600', color: TOKENS.colors.primary }}>{gap}px</span>
                                </div>
                                {/* Gap slider — show hint when no active grid layout */}
                                <input
                                    type="range" min="0" max="150" value={gap}
                                    disabled={!activeLayoutCols}
                                    title={!activeLayoutCols ? 'Apply a grid layout first to use this slider' : ''}
                                    onChange={e => {
                                        const newGap = parseInt(e.target.value);
                                        setGap(newGap);
                                        if (activeLayoutCols) {
                                            setImages(prev => applyGridLayout(activeLayoutCols, newGap, prev));
                                        }
                                    }}
                                    style={{
                                        width: '100%', accentColor: TOKENS.colors.primary, cursor: activeLayoutCols ? 'pointer' : 'not-allowed',
                                        opacity: activeLayoutCols ? 1 : 0.4,
                                    }}
                                />
                                {!activeLayoutCols && (
                                    <p style={{ fontSize: '0.7rem', color: TOKENS.colors.textDim, marginTop: '0.4rem' }}>
                                        Apply a grid layout above to enable gap control.
                                    </p>
                                )}
                            </div>
                            <p style={{ fontSize: '0.7rem', color: TOKENS.colors.textDim, marginTop: '0.75rem', lineHeight: 1.4 }}>
                                Tip: After placing photos you can freely drag, resize, and rotate them.
                            </p>
                        </div>

                        <hr style={hrStyle} />

                        {/* Design Templates */}
                        <div className="collage-sidebar-section">
                            <h3 style={{ ...sectionHeadStyle, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                <Palette size={14} /> Design Templates
                            </h3>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                {COLLAGE_TEMPLATES.map(t => (
                                    <TemplatePreview
                                        key={t.id}
                                        template={t}
                                        onClick={() => applyTemplate(t)}
                                        isActive={false}
                                    />
                                ))}
                            </div>
                            {availablePhotos.length === 0 && (
                                <p style={{ fontSize: '0.7rem', color: '#EF4444', marginTop: '0.75rem', lineHeight: 1.4 }}>
                                    Add photos from the cluster below before applying a template.
                                </p>
                            )}
                        </div>

                        <hr style={hrStyle} />

                        {/* Active Photo Tools */}
                        <div className="collage-sidebar-section">
                            <h3 style={sectionHeadStyle}>Layering & Cropping</h3>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <button onClick={bringToFront} disabled={!selectedId} style={{ flex: 1, ...btnStyle(!!selectedId) }}>
                                    <BringToFront size={16} /> Front
                                </button>
                                <button onClick={sendToBack} disabled={!selectedId} style={{ flex: 1, ...btnStyle(!!selectedId) }}>
                                    <SendToBack size={16} /> Back
                                </button>
                            </div>
                            <button
                                onClick={handleDelete}
                                disabled={!selectedId}
                                style={{
                                    width: '100%', marginTop: '0.5rem',
                                    background: selectedId ? '#FEE2E2' : '#F1F5F9',
                                    color: selectedId ? '#EF4444' : '#94A3B8',
                                    border: 'none', padding: '0.75rem', borderRadius: '8px',
                                    cursor: selectedId ? 'pointer' : 'not-allowed',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    gap: '0.5rem', fontWeight: '600',
                                }}
                            >
                                <Trash2 size={16} /> Delete Photo
                            </button>

                            {/* Crop */}
                            <div style={{ marginTop: '1.5rem', opacity: selectedId ? 1 : 0.4, pointerEvents: selectedId ? 'auto' : 'none' }}>
                                <h3 style={{ ...sectionHeadStyle, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                    <Crop size={14} /> Crop Shape
                                </h3>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                    <button onClick={() => applyCrop('square')} style={btnStyle(false)}><Square size={16} /> 1:1</button>
                                    <button onClick={() => applyCrop('portrait')} style={btnStyle(false)}><RectangleVertical size={16} /> 4:5</button>
                                    <button onClick={() => applyCrop('landscape')} style={btnStyle(false)}><RectangleHorizontal size={16} /> 16:9</button>
                                    <button onClick={() => applyCrop('reset')} style={btnStyle(false)}><RotateCcw size={16} /> Reset</button>
                                </div>
                            </div>

                            {!selectedId && (
                                <p style={{ fontSize: '0.75rem', color: TOKENS.colors.textDim, marginTop: '1rem', textAlign: 'center' }}>
                                    Click a photo on the canvas to select it.
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* ── Canvas Area ──────────────────────────────────────────────── */}
                <div
                    ref={containerRef}
                    style={{
                        flex: 1,
                        backgroundColor: '#E2E8F0',
                        backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
                        backgroundSize: '20px 20px',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        position: 'relative', overflow: 'hidden',
                        minHeight: '180px', // ← prevent near-zero height on landscape mobile
                    }}
                >
                    {/* Shadow box sized to match scaled canvas */}
                    <div style={{
                        width: CANVAS_WIDTH * scale,
                        height: CANVAS_HEIGHT * scale,
                        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
                        backgroundColor: 'white',
                        position: 'relative',
                        overflow: 'hidden',
                    }}>
                        {/*
                            Stage uses Konva's own scaleX/scaleY instead of CSS transform.
                            This ensures pointer events are mapped correctly on all browsers,
                            including older Android WebView and Samsung Internet.
                        */}
                        <Stage
                            width={CANVAS_WIDTH * scale}
                            height={CANVAS_HEIGHT * scale}
                            scaleX={scale}
                            scaleY={scale}
                            onMouseDown={checkDeselect}
                            onTouchStart={checkDeselect}
                            ref={stageRef}
                            style={{ cursor: selectedId ? 'move' : 'default' }}
                        >
                            <Layer>
                                {/* White paper background */}
                                <Rect x={0} y={0} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="white" />

                                {/* Empty-canvas onboarding hint */}
                                {images.length === 0 && (
                                    <KonvaText
                                        x={CANVAS_WIDTH / 2 - 340}
                                        y={CANVAS_HEIGHT / 2 - 18}
                                        width={680}
                                        align="center"
                                        text="← Select photos from the sidebar to begin building your collage"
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

                    {/* Canvas info badge */}
                    <div style={{
                        position: 'absolute', bottom: '2rem', right: '2rem',
                        background: 'white', padding: '0.5rem 1rem', borderRadius: '30px',
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                        fontSize: '0.8rem', fontWeight: '600', color: TOKENS.colors.textDim,
                        display: 'flex', alignItems: 'center', gap: '0.5rem',
                        pointerEvents: 'none',
                    }}>
                        <Maximize size={15} color={TOKENS.colors.primary} />
                        Poster Size ({(CANVAS_WIDTH * scale).toFixed(0)} × {(CANVAS_HEIGHT * scale).toFixed(0)} display)
                    </div>
                </div>
            </div>

            {/* Spin keyframe (no external CSS dependency) */}
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
};

// ---------------------------------------------------------------------------
// Style helpers
// ---------------------------------------------------------------------------
const sectionHeadStyle = {
    fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em',
    color: TOKENS.colors.textDim, marginBottom: '1rem', fontWeight: '700', margin: '0 0 1rem 0',
};

const hrStyle = { border: 'none', borderTop: `1px solid ${TOKENS.colors.border}`, margin: 0 };

const btnStyle = (active) => ({
    padding: '0.6rem',
    background: active ? '#EEF2FF' : '#F8FAFC',
    color: active ? '#4F46E5' : '#64748B',
    border: `1px solid ${active ? '#C7D2FE' : '#E2E8F0'}`,
    borderRadius: '6px', fontSize: '0.8rem', fontWeight: '600',
    cursor: active ? 'pointer' : 'not-allowed',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem',
});

const layoutBtnStyle = {
    padding: '1rem', background: 'white', border: '1px solid #E2E8F0', borderRadius: '8px',
    color: '#475569', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem',
};
// export

export default CollageManager;