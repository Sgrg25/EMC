import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Stage, Layer, Image as KonvaImage, Transformer, Rect, Text as KonvaText } from 'react-konva';
import {
    Download, Layout, LayoutGrid, Layers, Loader2,
    BringToFront, SendToBack, Trash2, Maximize,
    Square, RectangleHorizontal, RectangleVertical, RotateCcw, Crop, Palette,
    ChevronUp, ChevronDown, ChevronLeft, Images, Settings2, ZoomIn, ZoomOut
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { saveAs } from 'file-saver';
import { useToast } from '../../../../context/ToastContext';
import COLLAGE_TEMPLATES from './collageTemplates';
import AidenBadgeFooter from '../../../layout/AidenBadgeFooter';

const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;

const C = {
    primary: '#6366F1',
    primaryHover: '#4F46E5',
    primaryLight: '#EEF2FF',
    bg: '#F0F4F8',
    surface: '#FFFFFF',
    border: '#E2E8F0',
    text: '#1E293B',
    dim: '#64748B',
    danger: '#EF4444',
    dangerLight: '#FEE2E2',
};

// ─── Breakpoint hook ────────────────────────────────────────────────────────
const useBreakpoint = () => {
    const get = () => ({
        isMobile: window.innerWidth < 768,
        isDesktop: window.innerWidth >= 1024,
        w: window.innerWidth,
        h: window.innerHeight,
    });
    const [bp, setBp] = useState(get);
    useEffect(() => {
        const fn = () => setBp(get());
        window.addEventListener('resize', fn);
        return () => window.removeEventListener('resize', fn);
    }, []);
    return bp;
};

// ─── Drag constraint ────────────────────────────────────────────────────────
const constrainDrag = (pos, node) => {
    if (!node) return pos;
    const stage = node.getStage();
    const s = stage?.scaleX() ?? 1;
    const stX = stage?.x() ?? 0;
    const stY = stage?.y() ?? 0;
    const MIN = 50 * s;
    const bw = node.width() * Math.abs(node.scaleX()) * s;
    const bh = node.height() * Math.abs(node.scaleY()) * s;
    return {
        x: Math.max(stX - bw + MIN, Math.min(pos.x, stX + CANVAS_WIDTH * s - MIN)),
        y: Math.max(stY - bh + MIN, Math.min(pos.y, stY + CANVAS_HEIGHT * s - MIN)),
    };
};

// Load an image for Konva canvas use.
// We avoid fetch() entirely because it triggers strict CORS preflight checks
// that CloudFront rejects. Instead we use HTMLImageElement, which the browser
// loads through its normal image pipeline (no preflight). This matches what
// every other view does with <img> tags and avoids the CORS error on mobile.
const loadImageForCanvas = (url) => new Promise((resolve) => {
    // Attempt 1: direct load with crossOrigin='anonymous' (needed for canvas export).
    const tryDirect = () => {
        const img = new window.Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve({ img, tainted: false });
        img.onerror = () => tryProxy(img);
        // Cache-bust is intentionally avoided; adding it breaks matching cache entries.
        img.src = url;
    };

    // Attempt 2: route through wsrv.nl, which adds permissive CORS headers.
    const tryProxy = (_prev) => {
        const urlWithoutProtocol = url.replace(/(^\w+:|^)\/\//, '');
        const proxyUrl = `https://wsrv.nl/?url=${encodeURIComponent(urlWithoutProtocol)}&output=jpg`;
        const img2 = new window.Image();
        img2.crossOrigin = 'anonymous';
        img2.onload = () => resolve({ img: img2, tainted: false });
        img2.onerror = () => tryTainted();
        img2.src = proxyUrl;
    };

    // Attempt 3: load without crossOrigin (tainted canvas — display works, export blocked).
    const tryTainted = () => {
        console.warn('All CORS strategies failed. Falling back to tainted image render.', url);
        const img3 = new window.Image();
        img3.onload = () => resolve({ img: img3, tainted: true });
        img3.onerror = () => resolve({ img: null, tainted: true });
        img3.src = url;
    };

    tryDirect();
});

// ─── TemplatePreview ────────────────────────────────────────────────────────
const TemplatePreview = ({ template, onClick, isActive }) => {
    const W = 100, H = W * (template.height / template.width);
    const sx = W / template.width, sy = H / template.height;
    return (
        <div
            role="button" tabIndex={0}
            onClick={onClick}
            onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && onClick()}
            style={{
                cursor: 'pointer', borderRadius: 8, overflow: 'hidden',
                border: `2px solid ${isActive ? C.primary : C.border}`,
                boxShadow: isActive ? `0 0 0 2px ${C.primaryLight}` : 'none',
                transition: 'all .15s', background: 'white',
            }}
        >
            <Stage width={W} height={H} style={{ display: 'block' }}>
                <Layer>
                    <Rect x={0} y={0} width={W} height={H} fill="white" />
                    {template.layers.map((l, i) =>
                        l.type === 'image'
                            ? <Rect key={i} x={l.x * sx} y={l.y * sy} width={l.width * sx} height={l.height * sy} fill="#E2E8F0" stroke="#CBD5E1" strokeWidth={.5} cornerRadius={2} />
                            : l.type === 'text'
                                ? <KonvaText key={i} x={l.x * sx} y={l.y * sy} text={l.text} fontSize={Math.max(5, (l.fontSize || 16) * sx)} fill={l.fill || '#1E293B'} fontStyle={l.fontStyle || 'normal'} />
                                : null
                    )}
                </Layer>
            </Stage>
            <div style={{ padding: '3px 4px', fontSize: '.6rem', fontWeight: 700, color: C.text, textAlign: 'center', borderTop: `1px solid #F1F5F9` }}>
                {template.name}
            </div>
        </div>
    );
};

// ─── URLImage ───────────────────────────────────────────────────────────────
const URLImage = ({ imageElem, shapeProps, isSelected, onSelect, onChange, onLoaded }) => {
    const shapeRef = useRef(), trRef = useRef();
    const [image, setImage] = useState(null);
    const [loading, setLoading] = useState(true);
    const spRef = useRef(shapeProps); useEffect(() => { spRef.current = shapeProps; });
    const onChRef = useRef(onChange); useEffect(() => { onChRef.current = onChange; });
    const onLdRef = useRef(onLoaded); useEffect(() => { onLdRef.current = onLoaded; });

    useEffect(() => {
        let alive = true;
        setLoading(true);
        loadImageForCanvas(imageElem.url).then(res => {
            if (!alive) return;
            // The img element is already fully loaded by loadImageForCanvas.
            const img = res.img;
            if (!img) { setLoading(false); return; }

            setImage(img); setLoading(false);
            onLdRef.current?.(imageElem.id);
            const sp = spRef.current;
            if (!sp.naturalWidth) {
                const nW = img.naturalWidth || 1, nH = img.naturalHeight || 1;
                const ir = nW / nH, cr = (sp.width || 300) / (sp.height || 300);
                const fitW = ir > cr ? sp.width || 300 : (sp.height || 300) * ir;
                const fitH = ir > cr ? (sp.width || 300) / ir : sp.height || 300;
                onChRef.current({
                    ...sp, naturalWidth: nW, naturalHeight: nH,
                    origWidth: Math.max(50, fitW), origHeight: Math.max(50, fitH),
                    x: (sp.x || 0) + ((sp.width || 300) - fitW) / 2,
                    y: (sp.y || 0) + ((sp.height || 300) - fitH) / 2,
                    width: Math.max(50, fitW), height: Math.max(50, fitH),
                });
            }
        }).catch(() => { if (alive) setLoading(false); });
        return () => { alive = false; };
    }, [imageElem.url, imageElem.id]);

    useEffect(() => {
        if (isSelected && trRef.current && image) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected, image]);

    const crop = React.useMemo(() => {
        // Only apply cover-crop when user explicitly set cropMode to 'fill'
        if (!image || shapeProps.cropMode !== 'fill') return undefined;
        const width = shapeProps.width || 300;
        const height = shapeProps.height || 300;
        const imgRatio = image.naturalWidth / image.naturalHeight;
        const boxRatio = width / height;
        let cropW = image.naturalWidth, cropH = image.naturalHeight, cropX = 0, cropY = 0;
        if (boxRatio > imgRatio) {
            cropH = image.naturalWidth / boxRatio;
            cropY = (image.naturalHeight - cropH) / 2;
        } else {
            cropW = image.naturalHeight * boxRatio;
            cropX = (image.naturalWidth - cropW) / 2;
        }
        return { x: cropX, y: cropY, width: cropW, height: cropH };
    }, [image, shapeProps.width, shapeProps.height, shapeProps.cropMode]);

    if (!image) return (
        <>
            <Rect {...shapeProps} fill={loading ? '#F1F5F9' : '#FEE2E2'} stroke="#CBD5E1" strokeWidth={2} dash={[8, 6]} />
            <KonvaText x={shapeProps.x} y={shapeProps.y + shapeProps.height / 2 - 10}
                width={shapeProps.width} align="center"
                text={loading ? 'Loading…' : '⚠ Failed'} fontSize={14} fill="#94A3B8" />
        </>
    );

    return (
        <>
            <KonvaImage ref={shapeRef} {...shapeProps} image={image} draggable crop={crop}
                onClick={onSelect} onTap={onSelect}
                dragBoundFunc={p => constrainDrag(p, shapeRef.current)}
                onDragEnd={e => onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() })}
                onTransform={() => {
                    const node = shapeRef.current;
                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    node.scaleX(1);
                    node.scaleY(1);
                    const newW = Math.max(20, node.width() * scaleX);
                    const newH = Math.max(20, node.height() * scaleY);
                    node.width(newW);
                    node.height(newH);
                    // Only recalculate crop when in fill mode
                    if (image && shapeProps.cropMode === 'fill') {
                        const imgRatio = image.naturalWidth / image.naturalHeight;
                        const boxRatio = newW / newH;
                        let cropW = image.naturalWidth, cropH = image.naturalHeight, cropX = 0, cropY = 0;
                        if (boxRatio > imgRatio) {
                            cropH = image.naturalWidth / boxRatio;
                            cropY = (image.naturalHeight - cropH) / 2;
                        } else {
                            cropW = image.naturalHeight * boxRatio;
                            cropX = (image.naturalWidth - cropW) / 2;
                        }
                        node.crop({ x: cropX, y: cropY, width: cropW, height: cropH });
                    } else {
                        node.crop(null);
                    }
                }}
                onTransformEnd={() => {
                    const n = shapeRef.current;
                    onChange({ ...shapeProps, x: n.x(), y: n.y(), rotation: n.rotation(), width: n.width(), height: n.height() });
                }}
            />
            {isSelected && <Transformer ref={trRef} keepRatio={true}
                boundBoxFunc={(o, n) => n.width < 20 || n.height < 20 ? o : n} />}
        </>
    );
};

// ─── URLText ────────────────────────────────────────────────────────────────
const URLText = ({ shapeProps, isSelected, onSelect, onChange }) => {
    const shapeRef = useRef(), trRef = useRef();
    useEffect(() => {
        if (isSelected && trRef.current && shapeRef.current) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected]);
    return (
        <>
            <KonvaText ref={shapeRef} {...shapeProps} draggable
                onClick={onSelect} onTap={onSelect}
                dragBoundFunc={p => constrainDrag(p, shapeRef.current)}
                onDragEnd={e => onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() })}
                onTransformEnd={() => {
                    const n = shapeRef.current, sx = n.scaleX();
                    n.scaleX(1); n.scaleY(1);
                    onChange({ ...shapeProps, x: n.x(), y: n.y(), rotation: n.rotation(), width: Math.max(40, (shapeProps.width || 200) * sx) });
                }}
            />
            {isSelected && <Transformer ref={trRef} enabledAnchors={['middle-left', 'middle-right']}
                boundBoxFunc={(o, n) => n.width < 40 ? o : n} />}
        </>
    );
};

// ─── Main ────────────────────────────────────────────────────────────────────
const CollageManager = ({ initialPhotos = [], onClose, backLabel = 'Back' }) => {
    const [images, setImages] = useState([]);
    const [availablePhotos, setAvailablePhotos] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [isExporting, setIsExporting] = useState(false);
    const [scale, setScale] = useState(0.4);
    const [isPanned, setIsPanned] = useState(false);
    const [stagePos, setStagePos] = useState({ x: 0, y: 0 });
    const [gap, setGap] = useState(20);
    const [activeLayoutCols, setActiveLayoutCols] = useState(null);
    const [loadedIds, setLoadedIds] = useState(new Set());
    const [mobileTab, setMobileTab] = useState('photos');
    const [panelOpen, setPanelOpen] = useState(true);

    const stageRef = useRef(null);
    const canvasAreaRef = useRef(null);
    const isMountedRef = useRef(true);
    const { addToast } = useToast();
    const bp = useBreakpoint();

    // Fixed heights
    const HEADER_H = 64;
    const TAB_H = 44;
    // Panel content height when open — 36% of viewport, min 220, max 340
    const PANEL_CONTENT_H = Math.min(340, Math.max(220, Math.round(bp.h * 0.36)));
    const PANEL_TOTAL_H = TAB_H + (panelOpen ? PANEL_CONTENT_H : 0);

    useEffect(() => () => { isMountedRef.current = false; }, []);

    const allLoaded = images.filter(i => i.type !== 'text' && i.url).every(i => loadedIds.has(i.id));
    const handleLoaded = useCallback(id => setLoadedIds(prev => new Set([...prev, id])), []);

    // ── Grid layout ──────────────────────────────────────────────────────────
    const applyGridLayout = useCallback((cols, gapPx, imgs) => {
        if (!imgs.length) return imgs;
        const cellW = (CANVAS_WIDTH - (cols + 1) * gapPx) / cols;
        const rows = Math.ceil(imgs.length / cols);
        const cellH = (CANVAS_HEIGHT - (rows + 1) * gapPx) / Math.max(rows, 1);
        return imgs.map((img, i) => {
            const col = i % cols, row = Math.floor(i / cols);
            let dW = cellW, dH = cellH;
            if (img.naturalWidth && img.naturalHeight) {
                const ir = img.naturalWidth / img.naturalHeight, cr = cellW / cellH;
                if (ir > cr) dH = cellW / ir; else dW = cellH * ir;
            }
            return { ...img, x: gapPx + col * (cellW + gapPx) + (cellW - dW) / 2, y: gapPx + row * (cellH + gapPx) + (cellH - dH) / 2, width: Math.max(10, dW), height: Math.max(10, dH), rotation: 0 };
        });
    }, []);

    // ── Scale calculation — KEY FIX ──────────────────────────────────────────
    // We compute scale purely from known pixel heights, not from DOM measurement,
    // so it's always correct even before the DOM has painted.
    useEffect(() => {
        const calc = () => {
            let availW, availH;
            if (bp.isDesktop) {
                // Desktop: canvas area = window minus header minus sidebar (272px)
                availW = Math.max(100, bp.w - 272);
                availH = Math.max(100, bp.h - HEADER_H);
            } else {
                // Mobile: canvas area = window minus header minus panel
                availW = Math.max(100, bp.w);
                availH = Math.max(100, bp.h - HEADER_H - PANEL_TOTAL_H);
            }
            if (!isPanned) {
                const pad = bp.isMobile ? 24 : 60;
                const s = Math.max(0.06, Math.min(
                    (availW - pad) / CANVAS_WIDTH,
                    (availH - pad) / CANVAS_HEIGHT,
                ));
                setScale(s);
                setStagePos({
                    x: (availW - CANVAS_WIDTH * s) / 2,
                    y: (availH - CANVAS_HEIGHT * s) / 2
                });
            }
        };
        calc();
        const t = setTimeout(calc, 80);
        return () => clearTimeout(t);
    }, [bp.w, bp.h, bp.isDesktop, bp.isMobile, HEADER_H, PANEL_TOTAL_H, isPanned]);

    const handleZoom = (factor) => {
        setIsPanned(true);
        let availW = bp.isDesktop ? Math.max(100, bp.w - 272) : Math.max(100, bp.w);
        let availH = bp.isDesktop ? Math.max(100, bp.h - HEADER_H) : Math.max(100, bp.h - HEADER_H - PANEL_TOTAL_H);
        const cx = availW / 2, cy = availH / 2;
        const newScale = Math.max(0.05, Math.min(scale * factor, 5));
        const ds = newScale / scale;
        setStagePos(p => ({ x: cx - (cx - p.x) * ds, y: cy - (cy - p.y) * ds }));
        setScale(newScale);
    };

    const checkDeselect = e => { if (e.target === e.target.getStage()) setSelectedId(null); };

    useEffect(() => {
        const fn = e => {
            const tag = document.activeElement?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;
            if ((e.key === 'Backspace' || e.key === 'Delete') && selectedId) {
                setImages(imgs => imgs.filter(i => i.id !== selectedId));
                setSelectedId(null);
            }
        };
        window.addEventListener('keydown', fn);
        return () => window.removeEventListener('keydown', fn);
    }, [selectedId]);

    useEffect(() => {
        const seen = new Set();
        const deduped = initialPhotos.filter(Boolean).map(url => ({
            id: uuidv4(),
            url: typeof url === 'string' ? url : (url.photo_url || url.url),
        })).filter(p => { if (seen.has(p.url)) return false; seen.add(p.url); return true; });
        setAvailablePhotos(deduped);
        setImages([]);
    }, [initialPhotos]);

    const bringToFront = () => {
        if (!selectedId) return;
        setImages(prev => { const a = prev.slice(), i = a.findIndex(x => x.id === selectedId); if (i < a.length - 1) { const [it] = a.splice(i, 1); a.push(it); } return a; });
    };
    const sendToBack = () => {
        if (!selectedId) return;
        setImages(prev => { const a = prev.slice(), i = a.findIndex(x => x.id === selectedId); if (i > 0) { const [it] = a.splice(i, 1); a.unshift(it); } return a; });
    };
    const handleDelete = () => { if (!selectedId) return; setImages(p => p.filter(i => i.id !== selectedId)); setSelectedId(null); };

    const togglePhoto = photo => {
        if (images.find(i => i.id === photo.id)) {
            setImages(images.filter(i => i.id !== photo.id));
            if (selectedId === photo.id) setSelectedId(null);
        } else {
            // Default: place at natural aspect ratio (contain), max 600px wide
            const maxW = 600;
            const img = new window.Image();
            img.onload = () => {
                const nW = img.naturalWidth || 400;
                const nH = img.naturalHeight || 400;
                const ratio = nW / nH;
                const w = Math.min(maxW, nW);
                const h = w / ratio;
                setImages(prev => [...prev, {
                    id: photo.id, url: photo.url,
                    x: CANVAS_WIDTH / 2 - w / 2 + (Math.random() - 0.5) * 80,
                    y: CANVAS_HEIGHT / 2 - h / 2 + (Math.random() - 0.5) * 80,
                    width: w, height: h, rotation: 0,
                    naturalWidth: nW, naturalHeight: nH,
                    origWidth: w, origHeight: h,
                    cropMode: 'fit', // default: no cropping
                }]);
            };
            img.onerror = () => {
                // Fallback if natural dimensions can't be read
                setImages(prev => [...prev, { id: photo.id, url: photo.url, x: CANVAS_WIDTH / 2 - 200, y: CANVAS_HEIGHT / 2 - 150, width: 400, height: 300, rotation: 0, cropMode: 'fit' }]);
            };
            img.src = photo.url;
            setSelectedId(photo.id); setActiveLayoutCols(null);
        }
    };

    const applyTemplate = template => {
        const imgSlots = template.layers.filter(l => l.type === 'image');
        const txtSlots = template.layers.filter(l => l.type === 'text');
        const newImgs = imgSlots.map((slot, i) => {
            const p = availablePhotos[i % Math.max(availablePhotos.length, 1)];
            if (!p) return null;
            return { id: p.id, url: p.url, x: slot.x, y: slot.y, width: slot.width, height: slot.height, rotation: 0, isTemplateSlot: true };
        }).filter(Boolean);
        const txts = txtSlots.map(s => ({ id: uuidv4(), type: 'text', text: s.text, fontSize: s.fontSize || 24, fontStyle: s.fontStyle || 'normal', fill: s.fill || '#1E293B', x: s.x, y: s.y, width: s.width || 400, align: s.align || 'left', rotation: 0 }));
        setImages([...newImgs, ...txts]); setSelectedId(null); setActiveLayoutCols(null);
    };

    const applyCrop = type => {
        if (!selectedId) return;
        setImages(prev => {
            const a = prev.slice(), idx = a.findIndex(i => i.id === selectedId);
            if (idx === -1) return prev;
            const img = { ...a[idx] };
            if (!img.naturalWidth) return prev;
            const { naturalWidth: nW, naturalHeight: nH } = img;
            let crop, newW = img.width, newH = img.height;
            if (type === 'reset') {
                crop = undefined; newW = img.origWidth || img.width; newH = img.origHeight || img.height;
            } else {
                const r = { square: 1, portrait: 4 / 5, landscape: 16 / 9 }[type] ?? 1;
                const ir = nW / nH;
                const cW = ir > r ? nH * r : nW, cH = ir > r ? nH : nW / r;
                crop = { x: (nW - cW) / 2, y: (nH - cH) / 2, width: cW, height: cH };
                newH = img.width / r;
            }
            a[idx] = { ...img, crop, width: newW, height: newH };
            return a;
        });
        setActiveLayoutCols(null);
    };

    const handleExport = () => {
        if (!stageRef.current) return;
        if (!allLoaded) { addToast('Wait for images to load first.', 'warning'); return; }
        setIsExporting(true); setSelectedId(null);
        setTimeout(() => {
            if (!isMountedRef.current) return;
            try {
                const url = stageRef.current.toDataURL({ pixelRatio: 2, mimeType: 'image/jpeg', quality: 1 });
                const b64 = atob(url.split(',')[1]);
                const ab = new Uint8Array(b64.length);
                for (let i = 0; i < b64.length; i++) ab[i] = b64.charCodeAt(i);
                saveAs(new Blob([ab], { type: 'image/jpeg' }), `collage-${Date.now()}.jpg`);
                addToast('Exported!', 'success');
            } catch (e) {
                console.error(e); 
                if (e.name === 'SecurityError' || String(e).includes('Tainted')) {
                    alert("Export Blocked: The collage contains secure photos that lack CORS permissions from CloudFront. The administrator must enable 'Access-Control-Allow-Origin: *' on the CDN to allow image exporting.");
                } else {
                    addToast('Export failed.', 'error');
                }
            } finally { if (isMountedRef.current) setIsExporting(false); }
        }, 150);
    };

    const loadingCount = images.filter(i => i.type !== 'text' && i.url && !loadedIds.has(i.id)).length;
    const photoCount = images.filter(i => i.type !== 'text').length;
    const hasImages = images.length > 0;

    // ── Shared photo grid ────────────────────────────────────────────────────
    const renderPhotoGrid = (cols = 'repeat(auto-fill,minmax(68px,1fr))') => (
        <div style={{ display: 'grid', gridTemplateColumns: cols, gap: 8 }}>
            {availablePhotos.map((photo) => {
                const on = images.some(i => i.id === photo.id);
                return (
                    <div key={photo.id} role="checkbox" aria-checked={on} tabIndex={0}
                        onClick={() => togglePhoto(photo)}
                        onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && togglePhoto(photo)}
                        style={{ aspectRatio: '1', borderRadius: 8, cursor: 'pointer', overflow: 'hidden', border: `2.5px solid ${on ? C.primary : 'transparent'}`, opacity: on ? 1 : .55, transition: 'all .12s', backgroundImage: `url(${photo.url})`, backgroundSize: 'cover', backgroundPosition: 'center', boxShadow: on ? `0 0 0 2px ${C.primaryLight}` : 'none', minHeight: 56 }}
                    />
                );
            })}
        </div>
    );

    // ── Tools panel ──────────────────────────────────────────────────────────
    const renderToolsPanel = () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
                <SLabel>Auto-Grid Layout</SLabel>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
                    {[['grid2', <Layout size={15} key="l" />, '2 Col', 2], ['grid3', <LayoutGrid size={15} key="lg" />, '3 Col', 3]].map(([type, icon, label, cols]) => (
                        <button key={type} onClick={() => { setActiveLayoutCols(cols); setImages(p => applyGridLayout(cols, gap, p)); setSelectedId(null); }}
                            disabled={!hasImages}
                            style={{ padding: '10px 4px', background: hasImages ? 'white' : '#F8FAFC', border: `1px solid ${C.border}`, borderRadius: 8, color: hasImages ? '#475569' : '#CBD5E1', fontSize: '.78rem', fontWeight: 700, cursor: hasImages ? 'pointer' : 'not-allowed', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                            {icon}{label}
                        </button>
                    ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
                    <span style={{ fontSize: '.7rem', fontWeight: 700, color: C.dim }}>Gap</span>
                    <input type="range" min="0" max="150" value={gap} disabled={!activeLayoutCols}
                        onChange={e => { const g = +e.target.value; setGap(g); if (activeLayoutCols) setImages(p => applyGridLayout(activeLayoutCols, g, p)); }}
                        style={{ flex: 1, opacity: activeLayoutCols ? 1 : .4, cursor: activeLayoutCols ? 'pointer' : 'not-allowed', accentColor: C.primary }} />
                    <span style={{ fontSize: '.72rem', fontWeight: 700, color: C.primary, minWidth: 30, textAlign: 'right' }}>{gap}px</span>
                </div>
            </div>
            <SDivider />
            <div>
                <SLabel icon={<Palette size={11} />}>Design Templates</SLabel>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(96px,1fr))', gap: 8, marginTop: 8 }}>
                    {COLLAGE_TEMPLATES.map(t => <TemplatePreview key={t.id} template={t} onClick={() => applyTemplate(t)} isActive={false} />)}
                </div>
            </div>
            <SDivider />
            <div style={{ opacity: hasImages ? 1 : .4, pointerEvents: hasImages ? 'auto' : 'none' }}>
                <SLabel>Layering</SLabel>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    {[[bringToFront, <BringToFront size={13} key="f" />, 'Front'], [sendToBack, <SendToBack size={13} key="b" />, 'Back']].map(([fn, ico, lbl]) => (
                        <button key={lbl} onClick={fn} disabled={!selectedId}
                            style={{ flex: 1, padding: '7px 4px', background: selectedId ? C.primaryLight : '#F8FAFC', color: selectedId ? C.primaryHover : '#CBD5E1', border: `1px solid ${selectedId ? '#C7D2FE' : C.border}`, borderRadius: 8, fontSize: '.75rem', fontWeight: 700, cursor: selectedId ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                            {ico}{lbl}
                        </button>
                    ))}
                </div>
                <button onClick={handleDelete} disabled={!selectedId}
                    style={{ width: '100%', marginTop: 6, padding: 8, background: selectedId ? C.dangerLight : '#F8FAFC', color: selectedId ? C.danger : '#CBD5E1', border: 'none', borderRadius: 8, cursor: selectedId ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, fontWeight: 700, fontSize: '.8rem' }}>
                    <Trash2 size={14} /> Delete
                </button>
                <div style={{ marginTop: 14, opacity: selectedId ? 1 : .4, pointerEvents: selectedId ? 'auto' : 'none' }}>
                    <SLabel icon={<Crop size={11} />}>Image Display Mode</SLabel>
                    {/* Fit vs Fill toggle */}
                    <div style={{ display: 'flex', gap: 6, marginTop: 8, marginBottom: 10 }}>
                        {[['fit', 'Fit (No Crop)'], ['fill', 'Fill (Crop)']].map(([mode, label]) => {
                            const selImg = images.find(i => i.id === selectedId);
                            const isActive = selImg?.cropMode === mode;
                            return (
                                <button key={mode}
                                    onClick={() => setImages(prev => prev.map(i => i.id === selectedId ? { ...i, cropMode: mode } : i))}
                                    style={{ flex: 1, padding: '8px 4px', background: isActive ? C.primary : '#F8FAFC', color: isActive ? 'white' : C.dim, border: `1.5px solid ${isActive ? C.primary : C.border}`, borderRadius: 8, fontSize: '.73rem', fontWeight: 700, cursor: 'pointer' }}
                                >
                                    {label}
                                </button>
                            );
                        })}
                    </div>
                    <SLabel icon={<Crop size={11} />}>Crop Preset</SLabel>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 8 }}>
                        {[['square', <Square size={12} key="sq" />, '1:1'], ['portrait', <RectangleVertical size={12} key="po" />, '4:5'], ['landscape', <RectangleHorizontal size={12} key="la" />, '16:9'], ['reset', <RotateCcw size={12} key="re" />, 'Reset']].map(([t, ico, lbl]) => (
                            <button key={t} onClick={() => applyCrop(t)}
                                style={{ padding: '7px 4px', background: '#F8FAFC', color: C.dim, border: `1px solid ${C.border}`, borderRadius: 6, fontSize: '.73rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                                {ico}{lbl}
                            </button>
                        ))}
                    </div>
                </div>
                {!selectedId && hasImages && <p style={{ fontSize: '.7rem', color: C.dim, marginTop: 10, textAlign: 'center' }}>Tap a photo on the canvas to select it</p>}
            </div>
        </div>
    );

    // ── Canvas stage ─────────────────────────────────────────────────────────
    const renderCanvasStage = () => {
        const availW = bp.isDesktop ? Math.max(100, bp.w - 272) : Math.max(100, bp.w);
        const availH = bp.isDesktop ? Math.max(100, bp.h - HEADER_H) : Math.max(100, bp.h - HEADER_H - PANEL_TOTAL_H);

        return (
            <div ref={canvasAreaRef} style={{
                flex: 1, minHeight: 0, minWidth: 0,
                background: '#E8EDF2',
                backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
                backgroundSize: '20px 20px',
                backgroundPosition: `${stagePos.x}px ${stagePos.y}px`,
                overflow: 'hidden', position: 'relative',
            }}>
                <Stage ref={stageRef}
                    width={availW} height={availH}
                    scaleX={scale} scaleY={scale}
                    x={stagePos.x} y={stagePos.y}
                    draggable
                    dragBoundFunc={pos => {
                        const minX = 50 - CANVAS_WIDTH * scale;
                        const maxX = availW - 50;
                        const minY = 50 - CANVAS_HEIGHT * scale;
                        const maxY = availH - 50;
                        return { x: Math.max(minX, Math.min(pos.x, maxX)), y: Math.max(minY, Math.min(pos.y, maxY)) };
                    }}
                    onDragStart={e => {
                        if (e.target !== e.target.getStage() && e.target.name() !== 'bg') {
                            e.cancelBubble = true;
                        }
                    }}
                    onDragEnd={e => {
                        if (e.target === e.target.getStage()) {
                            setIsPanned(true);
                            setStagePos({ x: e.target.x(), y: e.target.y() });
                        }
                    }}
                    onWheel={e => {
                        e.evt.preventDefault();
                        if (e.evt.ctrlKey || e.evt.metaKey) {
                            setIsPanned(true);
                            const stage = stageRef.current;
                            const oldScale = stage.scaleX();
                            const pointer = stage.getPointerPosition();
                            const mousePointTo = {
                                x: (pointer.x - stage.x()) / oldScale,
                                y: (pointer.y - stage.y()) / oldScale,
                            };
                            const scaleBy = 1.06;
                            const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
                            const clamped = Math.max(0.05, Math.min(newScale, 5));
                            setScale(clamped);
                            setStagePos({
                                x: pointer.x - mousePointTo.x * clamped,
                                y: pointer.y - mousePointTo.y * clamped,
                            });
                        } else {
                            setIsPanned(true);
                            setStagePos(p => {
                                const newX = p.x - e.evt.deltaX;
                                const newY = p.y - e.evt.deltaY;
                                const minX = 50 - CANVAS_WIDTH * scale;
                                const maxX = availW - 50;
                                const minY = 50 - CANVAS_HEIGHT * scale;
                                const maxY = availH - 50;
                                return {
                                    x: Math.max(minX, Math.min(newX, maxX)),
                                    y: Math.max(minY, Math.min(newY, maxY))
                                };
                            });
                        }
                    }}
                    onMouseDown={checkDeselect} onTouchStart={checkDeselect}
                    style={{ display: 'block', cursor: selectedId ? 'default' : 'grab', touchAction: 'none' }}
                >
                    <Layer>
                        <Rect name="bg" x={0} y={0} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="white" shadowColor="black" shadowBlur={30} shadowOpacity={0.15} shadowOffset={{ x: 0, y: 15 }} />
                        {images.length === 0 && (
                            <KonvaText x={CANVAS_WIDTH / 2 - 360} y={CANVAS_HEIGHT / 2 - 20} width={720} align="center"
                                text={bp.isMobile ? '↓ Select photos below to begin' : '← Select photos from the sidebar to begin'}
                                fontSize={28} fill="#CBD5E1" />
                        )}
                        {images.map((img, i) => img.type === 'text'
                            ? <URLText key={img.id} shapeProps={img} isSelected={img.id === selectedId}
                                onSelect={() => setSelectedId(img.id)}
                                onChange={a => { const c = images.slice(); c[i] = a; setImages(c); }} />
                            : <URLImage key={img.id} imageElem={img} shapeProps={img} isSelected={img.id === selectedId}
                                onSelect={() => setSelectedId(img.id)} onLoaded={handleLoaded}
                                onChange={a => { const c = images.slice(); c[i] = a; setImages(c); setActiveLayoutCols(null); }} />
                        )}
                    </Layer>
                </Stage>
                
                {/* Tools Overlay */}
                <div style={{ position: 'absolute', bottom: 16, right: 16, display: 'flex', gap: 8, zIndex: 10 }}>
                    <div style={{ background: 'rgba(255,255,255,.9)', backdropFilter: 'blur(8px)', padding: '4px', borderRadius: 8, boxShadow: '0 2px 12px rgba(0,0,0,.1)', display: 'flex', alignItems: 'center', gap: 2 }}>
                        <button onClick={() => handleZoom(1/1.2)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4, display: 'flex', color: C.dim }}><ZoomOut size={16}/></button>
                        <span style={{ fontSize: '.7rem', fontWeight: 700, width: 42, textAlign: 'center', color: C.dim }}>{Math.round(scale * 100)}%</span>
                        <button onClick={() => handleZoom(1.2)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4, display: 'flex', color: C.dim }}><ZoomIn size={16}/></button>
                    </div>
                    {isPanned && (
                        <button onClick={() => setIsPanned(false)} style={{ background: 'white', border: 'none', padding: '0 12px', borderRadius: 8, boxShadow: '0 2px 12px rgba(0,0,0,.1)', fontSize: '.75rem', fontWeight: 700, color: C.text, cursor: 'pointer' }}>
                            Reset
                        </button>
                    )}
                </div>
            </div>
        );
    };

    // ── Render ───────────────────────────────────────────────────────────────
    return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'flex', flexDirection: 'column', fontFamily: '"Inter",-apple-system,BlinkMacSystemFont,sans-serif', color: C.text, overflow: 'hidden', background: C.bg }}>
            <style>{`
                @keyframes spin{to{transform:rotate(360deg)}}
                *{box-sizing:border-box}
                input[type=range]{-webkit-appearance:none;appearance:none;height:4px;border-radius:2px;background:#E2E8F0;outline:none;width:100%}
                input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:${C.primary};border:2px solid white;box-shadow:0 1px 3px rgba(0,0,0,.2);cursor:pointer}
                input[type=range]:disabled::-webkit-slider-thumb{background:#C7D2FE;cursor:not-allowed}
                ::-webkit-scrollbar{width:3px;height:3px}
                ::-webkit-scrollbar-thumb{background:#CBD5E1;border-radius:2px}
            `}</style>

            {/* Header */}
            <header style={{ height: HEADER_H, minHeight: HEADER_H, flexShrink: 0, padding: bp.isMobile ? '0 12px' : '0 20px', background: 'rgba(255,255,255,.96)', backdropFilter: 'blur(12px)', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, boxShadow: '0 1px 4px rgba(0,0,0,.06)', zIndex: 30 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <button onClick={onClose} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '6px 12px', borderRadius: 8, border: 'none', background: '#EEF2FF', color: C.primary, fontWeight: 700, fontSize: '.8rem', cursor: 'pointer' }}>
                        <ChevronLeft size={16} /> {backLabel}
                    </button>
                    {!bp.isMobile && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: '1rem', borderLeft: `1px solid ${C.border}`, paddingLeft: '1rem' }}>
                            <div style={{ width: 30, height: 30, borderRadius: 8, background: '#EEF2FF', color: C.primary, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Layers size={16} /></div>
                            <span style={{ fontSize: '1rem', fontWeight: 700 }}>Canvas Editor</span>
                        </div>
                    )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {loadingCount > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '.74rem', color: C.dim }}>
                            <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                            {!bp.isMobile && `Loading ${loadingCount}…`}
                        </div>
                    )}
                    <button onClick={handleExport} disabled={isExporting || !allLoaded}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: bp.isMobile ? '7px 12px' : '8px 18px', borderRadius: 8, border: 'none', color: 'white', fontWeight: 700, fontSize: '.82rem', cursor: (!allLoaded || isExporting) ? 'not-allowed' : 'pointer', background: (!allLoaded || isExporting) ? '#C7D2FE' : `linear-gradient(135deg,${C.primary},${C.primaryHover})`, whiteSpace: 'nowrap' }}>
                        {isExporting ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <Download size={15} />}
                        {bp.isMobile ? '' : isExporting ? 'Exporting…' : !allLoaded ? 'Loading…' : 'Export HD'}
                    </button>
                </div>
            </header>

            {bp.isDesktop ? (
                /* ── Desktop ─────────────────────────────────────────────── */
                <div style={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
                    <div style={{ width: 272, minWidth: 272, flexShrink: 0, background: C.surface, borderRight: `1px solid ${C.border}`, overflowY: 'auto', padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div>
                            <SLabel>Photos ({photoCount}/{availablePhotos.length})</SLabel>
                            <div style={{ marginTop: 8 }}>{renderPhotoGrid('repeat(3,1fr)')}</div>
                        </div>
                        <SDivider />
                        <div style={{ opacity: hasImages ? 1 : .4, pointerEvents: hasImages ? 'auto' : 'none' }}>
                            {renderToolsPanel()}
                        </div>
                    </div>
                    {renderCanvasStage()}
                </div>
            ) : (
                /* ── Mobile / Tablet ─────────────────────────────────────── */
                <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

                    {/* Canvas fills all space above the panel */}
                    <div style={{
                        // Exact pixel height so there's no ambiguity for flex
                        height: bp.h - HEADER_H - PANEL_TOTAL_H,
                        minHeight: 0,
                        flexShrink: 0,
                        overflow: 'hidden',
                        display: 'flex',
                    }}>
                        {renderCanvasStage()}
                    </div>

                    {/* Bottom panel */}
                    <div style={{
                        height: PANEL_TOTAL_H,
                        minHeight: PANEL_TOTAL_H,
                        flexShrink: 0,
                        background: C.surface,
                        borderTop: `1px solid ${C.border}`,
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden',
                        transition: 'height .28s cubic-bezier(.4,0,.2,1)',
                    }}>
                        {/* Tab bar */}
                        <div style={{ height: TAB_H, minHeight: TAB_H, flexShrink: 0, display: 'flex', borderBottom: `1px solid ${C.border}` }}>
                            {[
                                { key: 'photos', label: 'Photos', icon: <Images size={14} />, badge: photoCount },
                                { key: 'tools', label: 'Tools', icon: <Settings2 size={14} /> },
                            ].map(tab => {
                                const active = mobileTab === tab.key && panelOpen;
                                return (
                                    <button key={tab.key}
                                        onClick={() => { if (mobileTab === tab.key) setPanelOpen(v => !v); else { setMobileTab(tab.key); setPanelOpen(true); } }}
                                        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, border: 'none', borderBottom: `2px solid ${active ? C.primary : 'transparent'}`, background: active ? C.primaryLight : 'transparent', color: active ? C.primary : C.dim, fontWeight: 700, fontSize: '.8rem', cursor: 'pointer', transition: 'all .15s', padding: '0 8px' }}>
                                        {tab.icon}
                                        {tab.label}
                                        {tab.badge > 0 && <span style={{ background: C.primary, color: 'white', borderRadius: 10, padding: '1px 5px', fontSize: '.62rem', fontWeight: 800 }}>{tab.badge}</span>}
                                        {mobileTab === tab.key && (panelOpen ? <ChevronDown size={13} /> : <ChevronUp size={13} />)}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Scrollable content */}
                        {panelOpen && (
                            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px' }}>
                                {mobileTab === 'photos'
                                    ? (
                                        <>
                                            <p style={{ fontSize: '.72rem', color: C.dim, marginBottom: 8, fontWeight: 600 }}>
                                                {photoCount}/{availablePhotos.length} selected — tap to toggle
                                            </p>
                                            {renderPhotoGrid()}
                                        </>
                                    )
                                    : renderToolsPanel()
                                }
                            </div>
                        )}
                    </div>
                </div>
            )}
            <AidenBadgeFooter />
        </div>
    );
};

// ─── Style atoms ─────────────────────────────────────────────────────────────
const SLabel = ({ children, icon }) => (
    <div style={{ fontSize: '.67rem', textTransform: 'uppercase', letterSpacing: '.07em', color: C.dim, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 5 }}>
        {icon}{children}
    </div>
);
const SDivider = () => <hr style={{ border: 'none', borderTop: `1px solid ${C.border}`, margin: 0 }} />;

export default CollageManager;