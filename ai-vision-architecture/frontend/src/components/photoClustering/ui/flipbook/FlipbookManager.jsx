import React, { useState, useEffect, useRef, useCallback, forwardRef } from 'react';
import HTMLFlipBook from 'react-pageflip';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowLeft, ChevronLeft, ChevronRight, Loader2, Download, PackageOpen } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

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

    /* Back Cover or Missing Photo string fallback */
    const photoUrl = photo ? (typeof photo === 'string' ? photo : (photo.photo_url || photo.url)) : null;

    if (type === 'back' || (!photoUrl && type === 'photo')) {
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

    // Photo object logic (smart crop with bbox)
    const bbox = photo?.bbox; 
    let objectPosition = 'center center';
    let [imgWidth, imgHeight] = [0, 0];
    
    if (bbox && bbox.length === 4 && typeof photo !== 'string') {
        const [x, y, w, h] = bbox;
        if (w > 0) {
            const faceCenterX = x + (w / 2);
            const faceCenterY = y + (h / 2);
            
            if (w <= 1 && h <= 1) {
                 const posX = Math.max(0, Math.min(100, faceCenterX * 100));
                 // Bias slightly above exact center to include hair/top of head comfortably
                 const posY = Math.max(0, Math.min(100, Math.max(0, faceCenterY * 100 - 10)));
                 objectPosition = `${posX}% ${posY}%`;
            } 
        }
    }
    
    // Attempt to read explicit dimensions if provided by API
    if (photo && typeof photo !== 'string' && photo.photo_width && photo.photo_height) {
        imgWidth = photo.photo_width;
        imgHeight = photo.photo_height;
    }

    // Determine strategy: If tall (portrait/square) use contain with blur background. If wide (landscape), use cover.
    // Fallback to contain if we don't know dimensions, to be safe.
    const isLandscape = imgWidth > imgHeight;
    const objectFitMode = (imgWidth && imgHeight) ? (isLandscape ? 'cover' : 'contain') : 'contain';

    /* Photo Page — edge-to-edge */
    return (
        <div ref={ref} style={{
            width: '100%', height: '100%',
            background: '#0a0a0a',
            position: 'relative', overflow: 'hidden',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.05), inset 0 0 20px rgba(0,0,0,0.5)',
        }}>
            {/* Subtle inner shadow overlay for depth */}
            <div style={{
                position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none',
                background: 'linear-gradient(90deg, rgba(0,0,0,0.6) 0%, transparent 10%, transparent 90%, rgba(0,0,0,0.6) 100%)',
            }} />
            
            {/* Ambient Blurred Background (visible mostly for 'contain' tall photos) */}
            <div style={{
                position: 'absolute', inset: -40, zIndex: 1, // Slightly oversized to hide blur edges
                background: `url(${photoUrl}) center/cover no-repeat`,
                filter: 'blur(30px) brightness(0.6) saturate(1.2)',
                transform: 'scale(1.1)', // help hide hard edges
            }} />
            
            <img
                src={photoUrl}
                alt={`Photo ${index + 1}`}
                style={{
                    position: 'relative', zIndex: 2,
                    width: '100%', height: '100%',
                    objectFit: objectFitMode,
                    objectPosition: objectPosition,
                    display: 'block',
                    boxShadow: objectFitMode === 'contain' ? '0 0 40px rgba(0,0,0,0.5)' : 'none',
                }}
                onLoad={(e) => {
                    // Fallback evaluation if photo dimensions weren't strictly provided by API
                    if (!imgWidth || !imgHeight) {
                        const { naturalWidth, naturalHeight } = e.target;
                        if (naturalHeight >= naturalWidth) {
                            e.target.style.objectFit = 'contain';
                            e.target.style.boxShadow = '0 0 40px rgba(0,0,0,0.5)';
                        } else {
                            e.target.style.objectFit = 'cover';
                            e.target.style.boxShadow = 'none';
                        }
                    }
                }}
            />
            {/* Subtle page number at bottom */}
            <div style={{
                position: 'absolute', bottom: '0.8rem', right: '1rem', zIndex: 10,
                fontSize: '0.65rem', color: 'rgba(255,255,255,0.6)',
                fontWeight: '600', letterSpacing: '0.08em',
                textShadow: '0 2px 8px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.8)',
                pointerEvents: 'none',
                background: 'rgba(0,0,0,0.3)', padding: '4px 8px',
                borderRadius: '4px', backdropFilter: 'blur(4px)',
                border: '1px solid rgba(255,255,255,0.1)',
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
    const [isZipping, setIsZipping] = useState(false);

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

    // Helper to safely fetch images avoiding CORS blocks on S3/Cloudfront
    const fetchImageSafe = async (imageUrl) => {
        // Bypass browser cache which may have stored the image without CORS headers from a standard <img> tag
        const cacheBustedUrl = imageUrl.includes('?') 
            ? `${imageUrl}&cors_t=${Date.now()}` 
            : `${imageUrl}?cors_t=${Date.now()}`;
            
        try {
            const res = await fetch(cacheBustedUrl, { mode: 'cors' });
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            return await res.blob();
        } catch (e) {
            console.warn('Direct fetch failed (likely CORS), trying proxy for:', imageUrl);
            // Fallback to a free CORS proxy
            const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(imageUrl)}`;
            const res = await fetch(proxyUrl);
            if (!res.ok) throw new Error(`Proxy HTTP error! status: ${res.status}`);
            return await res.blob();
        }
    };

    const handleDownload = async () => {
        if (currentPage === 0 || currentPage === totalPages - 1) return;
        
        const photo = photos[currentPage - 1];
        if (!photo) return;
        
        const url = typeof photo === 'string' ? photo : (photo.photo_url || photo.url);
        if (!url) return;
        
        try {
            const blob = await fetchImageSafe(url);
            const blobUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            
            // Safe filename extraction
            const cleanUrl = url.split('?')[0];
            let filename = cleanUrl.substring(cleanUrl.lastIndexOf('/') + 1);
            if (!filename || !filename.includes('.')) filename = `photo-${currentPage}.jpg`;
            
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(blobUrl);
        } catch (error) {
            console.error('Error downloading image, falling back to new tab:', error);
            window.open(url, '_blank');
        }
    };

    const handleDownloadAll = async () => {
        if (isZipping || photos.length === 0) return;
        setIsZipping(true);

        try {
            const zip = new JSZip();
            const folderName = eventName ? `${eventName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_photos` : 'flipbook_photos';
            const imgFolder = zip.folder(folderName);
            
            // Fetch images in chunks of 5 to avoid overwhelming the browser or the proxy
            const chunkArray = (array, size) => {
                const results = [];
                for (let i = 0; i < array.length; i += size) {
                    results.push(array.slice(i, i + size));
                }
                return results;
            };

            const chunks = chunkArray(photos, 5);
            let processedCount = 0;

            for (const chunk of chunks) {
                await Promise.all(chunk.map(async (photo, chunkIdx) => {
                    const index = processedCount + chunkIdx;
                    const url = typeof photo === 'string' ? photo : (photo.photo_url || photo.url);
                    if (!url) return;
                    
                    try {
                        const blob = await fetchImageSafe(url);
                        
                        // Safe extension parsing
                        const cleanUrl = url.split('?')[0];
                        let extension = cleanUrl.includes('.') ? cleanUrl.split('.').pop().toLowerCase() : 'jpg';
                        if (extension.length > 4 || extension.includes('/')) extension = 'jpg';
                        
                        const filename = `photo_${String(index + 1).padStart(3, '0')}.${extension}`;
                        imgFolder.file(filename, blob);
                    } catch (e) {
                        console.error(`Failed to fetch photo ${index + 1}:`, e);
                    }
                }));
                processedCount += chunk.length;
            }
            
            // Check if folder is actually empty
            const filesInFolder = Object.keys(imgFolder.files).length;
            if (filesInFolder === 0) {
                throw new Error("No images could be downloaded.");
            }
            
            const content = await zip.generateAsync({ type: 'blob' });
            saveAs(content, `${folderName}.zip`);
            
        } catch (error) {
            console.error('Error creating zip file:', error);
            alert('Failed to download full flipbook. Please try downloading individual photos.');
        } finally {
            setIsZipping(false);
        }
    };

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
            background: '#020617', // Deeper base background
            display: 'flex', flexDirection: 'column',
            fontFamily: '"Inter", -apple-system, sans-serif',
            color: 'white', overflow: 'hidden',
        }}>
            
            {/* Cinematic background ambiance */}
            <div style={{
                position: 'absolute', inset: 0, pointerEvents: 'none',
                background: 'radial-gradient(circle at 50% 50%, rgba(99,102,241,0.08) 0%, rgba(0,0,0,0) 60%)',
                opacity: 0.8,
            }} />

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
                <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-start' }}>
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
                </div>

                {/* Progress */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, justifyContent: 'center' }}>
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
                </div>

                {/* Right side actions */}
                <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                        onClick={handleDownloadAll}
                        disabled={isZipping || photos.length === 0}
                        style={{
                            background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)',
                            color: '#e0e7ff', cursor: isZipping ? 'progress' : 'pointer', padding: '0.35rem 0.8rem', borderRadius: '6px',
                            display: 'flex', alignItems: 'center', gap: '0.35rem', transition: 'all 0.2s',
                            fontSize: '0.82rem', fontWeight: '600',
                            opacity: (isZipping || photos.length === 0) ? 0.6 : 1
                        }}
                        onMouseEnter={e => { if (!isZipping) { e.currentTarget.style.background = 'rgba(99,102,241,0.25)'; e.currentTarget.style.color = '#fff'; } }}
                        onMouseLeave={e => { if (!isZipping) { e.currentTarget.style.background = 'rgba(99,102,241,0.15)'; e.currentTarget.style.color = '#e0e7ff'; } }}
                    >
                        {isZipping ? <Loader2 size={15} className="animate-spin" /> : <PackageOpen size={15} />}
                        {isZipping ? 'Zipping...' : 'Download All'}
                    </button>

                    {currentPage > 0 && currentPage < totalPages - 1 && (
                        <button
                            onClick={handleDownload}
                            style={{
                                background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)',
                                color: 'rgba(255,255,255,0.7)', cursor: 'pointer', padding: '0.35rem 0.8rem', borderRadius: '6px',
                                display: 'flex', alignItems: 'center', gap: '0.35rem', transition: 'all 0.2s',
                                fontSize: '0.82rem', fontWeight: '600',
                            }}
                            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.15)'; e.currentTarget.style.color = 'white'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'rgba(255,255,255,0.7)'; }}
                        >
                            <Download size={15} /> Download
                        </button>
                    )}
                    <button
                        onClick={onClose}
                        style={{
                            background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)',
                            cursor: 'pointer', padding: '0.35rem', borderRadius: '4px',
                            display: 'flex', transition: 'color 0.2s',
                        }}
                        onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
                        onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.4)'}
                        title="Close"
                    >
                        <X size={18} />
                    </button>
                </div>
            </div>

            {/* ═══ Book area ═══ */}
            <div style={{
                flex: 1, position: 'relative',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                overflow: 'hidden', zIndex: 1,
            }}>
                {/* Intense dynamic book shadow */}
                <div style={{
                    position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                    width: dimensions.width * 2, height: dimensions.height,
                    background: 'rgba(0,0,0,1)', filter: 'blur(40px)', opacity: 0.6,
                    pointerEvents: 'none', zIndex: -1,
                }} />

                {/* The flipbook */}
                <div style={{
                    filter: 'drop-shadow(0 25px 50px rgba(0,0,0,0.5)) drop-shadow(0 0 20px rgba(99,102,241,0.15))',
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
                        position: 'absolute', left: 'clamp(1rem, 3vw, 3rem)',
                        top: '50%', transform: 'translateY(-50%)',
                        width: '52px', height: '52px', borderRadius: '50%',
                        background: 'rgba(30,41,59,0.5)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: 'white',
                        cursor: currentPage === 0 ? 'default' : 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        backdropFilter: 'blur(8px)',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                        opacity: currentPage === 0 ? 0.2 : 0.8,
                    }}
                    onMouseEnter={e => {
                        if (currentPage !== 0) {
                            e.currentTarget.style.opacity = '1';
                            e.currentTarget.style.transform = 'translateY(-50%) scale(1.1)';
                            e.currentTarget.style.background = 'rgba(99,102,241,0.2)';
                            e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)';
                            e.currentTarget.style.boxShadow = '0 0 25px rgba(99,102,241,0.4)';
                        }
                    }}
                    onMouseLeave={e => {
                        e.currentTarget.style.opacity = currentPage === 0 ? '0.2' : '0.8';
                        e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
                        e.currentTarget.style.background = 'rgba(30,41,59,0.5)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                        e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.5)';
                    }}
                >
                    <ChevronLeft size={26} strokeWidth={2.5} />
                </button>

                {/* Nav: Next */}
                <button
                    onClick={goNext}
                    disabled={currentPage >= totalPages - 1}
                    aria-label="Next page"
                    style={{
                        position: 'absolute', right: 'clamp(1rem, 3vw, 3rem)',
                        top: '50%', transform: 'translateY(-50%)',
                        width: '52px', height: '52px', borderRadius: '50%',
                        background: 'rgba(30,41,59,0.5)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: 'white',
                        cursor: currentPage >= totalPages - 1 ? 'default' : 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        backdropFilter: 'blur(8px)',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                        opacity: currentPage >= totalPages - 1 ? 0.2 : 0.8,
                    }}
                    onMouseEnter={e => {
                        if (currentPage < totalPages - 1) {
                            e.currentTarget.style.opacity = '1';
                            e.currentTarget.style.transform = 'translateY(-50%) scale(1.1)';
                            e.currentTarget.style.background = 'rgba(99,102,241,0.2)';
                            e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)';
                            e.currentTarget.style.boxShadow = '0 0 25px rgba(99,102,241,0.4)';
                        }
                    }}
                    onMouseLeave={e => {
                        e.currentTarget.style.opacity = currentPage >= totalPages - 1 ? '0.2' : '0.8';
                        e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
                        e.currentTarget.style.background = 'rgba(30,41,59,0.5)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                        e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.5)';
                    }}
                >
                    <ChevronRight size={26} strokeWidth={2.5} />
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
                                width: isActive ? '24px' : '6px',
                                height: '6px',
                                borderRadius: '3px',
                                background: isActive ? '#818CF8' : 'rgba(255,255,255,0.2)',
                                boxShadow: isActive ? '0 0 10px rgba(99,102,241,0.8)' : 'none',
                                transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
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
