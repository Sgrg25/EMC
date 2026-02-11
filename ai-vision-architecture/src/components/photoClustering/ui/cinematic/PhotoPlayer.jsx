import React, { useEffect, useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TOKENS, MOOD_PRESETS } from './constants';
import { useToast } from '../../../../context/ToastContext';

// ========================================
// CINEMATIC TRANSITION EFFECTS
// ========================================
const CINEMATIC_TRANSITIONS = [
    'crossfade',
    'slideLeft',
    'slideRight',
    'slideUp',
    'slideDown',
    'zoomIn',
    'zoomOut',
    'flash',
    'blur',
    'wipeLeft',
    'wipeRight',
    'wipeUp',
    'wipeDown',
    'iris',
    'irisOut',
    'flip',
    'cube',
    'swing',
    'fadeBlack',
    'glitch',
    'splitHorizontal',
    'splitVertical',
    'rotate',
    'bounce'
];

const getTransitionVariants = (type, direction = 1) => {
    const duration = 0.6;
    const cinematic = [0.43, 0.13, 0.23, 0.96];

    const variants = {
        // Classic fades
        crossfade: {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            transition: { duration: 2.0, ease: 'easeInOut' }
        },

        // Directional slides
        slideLeft: {
            initial: { opacity: 0, x: '100%' },
            animate: { opacity: 1, x: '0%' },
            exit: { opacity: 0, x: '-100%' },
            transition: { duration, ease: cinematic }
        },
        slideRight: {
            initial: { opacity: 0, x: '-100%' },
            animate: { opacity: 1, x: '0%' },
            exit: { opacity: 0, x: '100%' },
            transition: { duration, ease: cinematic }
        },
        slideUp: {
            initial: { opacity: 0, y: '100%' },
            animate: { opacity: 1, y: '0%' },
            exit: { opacity: 0, y: '-100%' },
            transition: { duration, ease: cinematic }
        },
        slideDown: {
            initial: { opacity: 0, y: '-100%' },
            animate: { opacity: 1, y: '0%' },
            exit: { opacity: 0, y: '100%' },
            transition: { duration, ease: cinematic }
        },

        // Zoom effects
        zoomIn: {
            initial: { opacity: 0, scale: 0.3 },
            animate: { opacity: 1, scale: 1 },
            exit: { opacity: 0, scale: 1.5 },
            transition: { duration: 1.5, ease: cinematic }
        },
        zoomOut: {
            initial: { opacity: 0, scale: 2 },
            animate: { opacity: 1, scale: 1 },
            exit: { opacity: 0, scale: 0.5 },
            transition: { duration: 1.5, ease: cinematic }
        },

        // Flash & Blur
        flash: {
            initial: { opacity: 0, filter: 'brightness(3)' },
            animate: { opacity: 1, filter: 'brightness(1)' },
            exit: { opacity: 0, filter: 'brightness(0)' },
            transition: { duration: 0.6, ease: 'easeOut' }
        },
        blur: {
            initial: { opacity: 0, filter: 'blur(30px)' },
            animate: { opacity: 1, filter: 'blur(0px)' },
            exit: { opacity: 0, filter: 'blur(30px)' },
            transition: { duration: 1.5, ease: 'easeInOut' }
        },

        // Wipe effects (using clipPath)
        wipeLeft: {
            initial: { clipPath: 'inset(0% 100% 0% 0%)' },
            animate: { clipPath: 'inset(0% 0% 0% 0%)' },
            exit: { clipPath: 'inset(0% 0% 0% 100%)' },
            transition: { duration: 1.0, ease: cinematic }
        },
        wipeRight: {
            initial: { clipPath: 'inset(0% 0% 0% 100%)' },
            animate: { clipPath: 'inset(0% 0% 0% 0%)' },
            exit: { clipPath: 'inset(0% 100% 0% 0%)' },
            transition: { duration: 1.0, ease: cinematic }
        },
        wipeUp: {
            initial: { clipPath: 'inset(100% 0% 0% 0%)' },
            animate: { clipPath: 'inset(0% 0% 0% 0%)' },
            exit: { clipPath: 'inset(0% 0% 100% 0%)' },
            transition: { duration: 1.0, ease: cinematic }
        },
        wipeDown: {
            initial: { clipPath: 'inset(0% 0% 100% 0%)' },
            animate: { clipPath: 'inset(0% 0% 0% 0%)' },
            exit: { clipPath: 'inset(100% 0% 0% 0%)' },
            transition: { duration: 1.0, ease: cinematic }
        },

        // Iris (circle reveal)
        iris: {
            initial: { clipPath: 'circle(0% at 50% 50%)' },
            animate: { clipPath: 'circle(100% at 50% 50%)' },
            exit: { clipPath: 'circle(0% at 50% 50%)' },
            transition: { duration: 1.2, ease: cinematic }
        },
        irisOut: {
            initial: { clipPath: 'circle(100% at 50% 50%)', opacity: 0 },
            animate: { clipPath: 'circle(100% at 50% 50%)', opacity: 1 },
            exit: { clipPath: 'circle(0% at 50% 50%)', opacity: 1 },
            transition: { duration: 1.2, ease: cinematic }
        },

        // 3D Effects
        flip: {
            initial: { opacity: 0, rotateY: -180, scale: 0.8 },
            animate: { opacity: 1, rotateY: 0, scale: 1 },
            exit: { opacity: 0, rotateY: 180, scale: 0.8 },
            transition: { duration: 1.0, ease: cinematic }
        },
        cube: {
            initial: { opacity: 0, rotateY: 90, x: '50%' },
            animate: { opacity: 1, rotateY: 0, x: '0%' },
            exit: { opacity: 0, rotateY: -90, x: '-50%' },
            transition: { duration: 1.2, ease: cinematic }
        },
        swing: {
            initial: { opacity: 0, rotateX: 80, y: '-30%', scale: 0.9 },
            animate: { opacity: 1, rotateX: 0, y: '0%', scale: 1 },
            exit: { opacity: 0, rotateX: -80, y: '30%', scale: 0.9 },
            transition: { duration: 1.3, ease: cinematic }
        },

        // Fade to black (cinematic)
        fadeBlack: {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            transition: { duration: 1.5, ease: 'easeInOut' }
        },

        // Glitch effect
        glitch: {
            initial: { opacity: 0, x: -10, skewX: -5 },
            animate: { opacity: 1, x: 0, skewX: 0 },
            exit: { opacity: 0, x: 10, skewX: 5 },
            transition: { duration: 0.3, ease: 'easeOut' }
        },

        // Split screen reveals
        splitHorizontal: {
            initial: { clipPath: 'polygon(0% 50%, 100% 50%, 100% 50%, 0% 50%)' },
            animate: { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)' },
            exit: { clipPath: 'polygon(0% 50%, 100% 50%, 100% 50%, 0% 50%)' },
            transition: { duration: 1.0, ease: cinematic }
        },
        splitVertical: {
            initial: { clipPath: 'polygon(50% 0%, 50% 0%, 50% 100%, 50% 100%)' },
            animate: { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)' },
            exit: { clipPath: 'polygon(50% 0%, 50% 0%, 50% 100%, 50% 100%)' },
            transition: { duration: 1.0, ease: cinematic }
        },

        // Rotate
        rotate: {
            initial: { opacity: 0, rotate: -180, scale: 0.5 },
            animate: { opacity: 1, rotate: 0, scale: 1 },
            exit: { opacity: 0, rotate: 180, scale: 0.5 },
            transition: { duration: 1.2, ease: cinematic }
        },

        // Bounce
        bounce: {
            initial: { opacity: 0, scale: 0.3, y: '-100%' },
            animate: { opacity: 1, scale: 1, y: '0%' },
            exit: { opacity: 0, scale: 0.3, y: '100%' },
            transition: { duration: 0.8, type: 'spring', bounce: 0.4 }
        }
    };

    return variants[type] || variants.crossfade;
};

// Transition display names for UI
const TRANSITION_NAMES = {
    crossfade: 'Crossfade',
    slideLeft: 'Slide →',
    slideRight: 'Slide ←',
    slideUp: 'Slide ↑',
    slideDown: 'Slide ↓',
    zoomIn: 'Zoom In',
    zoomOut: 'Zoom Out',
    flash: 'Flash',
    blur: 'Blur',
    wipeLeft: 'Wipe →',
    wipeRight: 'Wipe ←',
    wipeUp: 'Wipe ↑',
    wipeDown: 'Wipe ↓',
    iris: 'Iris Open',
    irisOut: 'Iris Close',
    flip: '3D Flip',
    cube: '3D Cube',
    swing: '3D Swing',
    fadeBlack: 'Fade Black',
    glitch: 'Glitch',
    splitHorizontal: 'Split H',
    splitVertical: 'Split V',
    rotate: 'Rotate',
    bounce: 'Bounce'
};

const PhotoPlayer = ({
    processedPhotos,
    currentIndex,
    isPlaying,
    progress,
    mood,
    selectedMood,
    onTogglePlay,
    onSeek,
    onReset,
    onMoodChange
}) => {
    const [controlsVisible, setControlsVisible] = useState(true);
    const [showMoodPicker, setShowMoodPicker] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const hideControlsTimeout = useRef(null);
    const mediaRecorderRef = useRef(null);
    const recordedChunksRef = useRef([]);
    const playerRef = useRef(null);
    const { addToast } = useToast();

    // Generate transition types for each slide (memoized)
    const slideTransitions = useMemo(() => {
        return processedPhotos.map(() =>
            CINEMATIC_TRANSITIONS[Math.floor(Math.random() * CINEMATIC_TRANSITIONS.length)]
        );
    }, [processedPhotos.length]);

    // Download - Generate video from photos
    const onDownload = async () => {
        if (isRecording) return;

        setIsRecording(true);

        try {
            // Create a canvas for rendering
            const canvas = document.createElement('canvas');
            canvas.width = 1920;
            canvas.height = 1080;
            const ctx = canvas.getContext('2d');

            // Get canvas stream
            const stream = canvas.captureStream(30);
            const mediaRecorder = new MediaRecorder(stream, {
                mimeType: 'video/webm;codecs=vp9',
                videoBitsPerSecond: 5000000
            });

            const chunks = [];
            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data);
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: 'video/webm' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `cinematic-memory-${Date.now()}.webm`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setIsRecording(false);
                addToast('Video generated successfully!', 'success');
            };

            mediaRecorder.start();

            // Render each slide
            const fps = 30;
            const slideDuration = 4; // seconds per slide
            const transitionDuration = 1; // seconds for transition

            for (let slideIdx = 0; slideIdx < processedPhotos.length; slideIdx++) {
                const slide = processedPhotos[slideIdx];
                const photos = slide.photos || [slide];
                const framesPerSlide = fps * slideDuration;

                for (let frame = 0; frame < framesPerSlide; frame++) {
                    const progress = frame / framesPerSlide;

                    // Clear canvas with black
                    ctx.fillStyle = '#000';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);

                    // Apply mood filter
                    ctx.filter = `contrast(${mood.contrast}) saturate(${mood.saturation})`;

                    if (slide.type === 'split' && photos.length === 2) {
                        // Draw split screen
                        for (let i = 0; i < 2; i++) {
                            const photo = photos[i];
                            const img = photo.imageElement;
                            const motion = photo.motion;

                            const scale = motion.start.scale + (motion.end.scale - motion.start.scale) * progress;
                            const x = motion.start.x + (motion.end.x - motion.start.x) * progress;
                            const y = motion.start.y + (motion.end.y - motion.start.y) * progress;

                            ctx.save();
                            ctx.beginPath();
                            ctx.rect(i * canvas.width / 2, 0, canvas.width / 2, canvas.height);
                            ctx.clip();

                            const drawWidth = (canvas.width / 2) * scale * 1.2;
                            const drawHeight = canvas.height * scale * 1.2;
                            const drawX = i * canvas.width / 2 + (canvas.width / 4) - drawWidth / 2 + (x * canvas.width / 200);
                            const drawY = canvas.height / 2 - drawHeight / 2 + (y * canvas.height / 200);

                            ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
                            ctx.restore();
                        }
                    } else {
                        // Draw single photo
                        const photo = photos[0];
                        const img = photo.imageElement;
                        const motion = photo.motion;

                        // Calculate animated values
                        const scale = motion.start.scale + (motion.end.scale - motion.start.scale) * progress;
                        const x = motion.start.x + (motion.end.x - motion.start.x) * progress;
                        const y = motion.start.y + (motion.end.y - motion.start.y) * progress;

                        // Calculate dimensions maintaining aspect ratio
                        const imgAspect = img.width / img.height;
                        const canvasAspect = canvas.width / canvas.height;

                        let drawWidth, drawHeight;
                        if (imgAspect > canvasAspect) {
                            drawHeight = canvas.height * scale;
                            drawWidth = drawHeight * imgAspect;
                        } else {
                            drawWidth = canvas.width * scale;
                            drawHeight = drawWidth / imgAspect;
                        }

                        const drawX = (canvas.width - drawWidth) / 2 + (x * canvas.width / 100);
                        const drawY = (canvas.height - drawHeight) / 2 + (y * canvas.height / 100);

                        ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
                    }

                    // Reset filter
                    ctx.filter = 'none';

                    // Add vignette
                    const gradient = ctx.createRadialGradient(
                        canvas.width / 2, canvas.height / 2, 0,
                        canvas.width / 2, canvas.height / 2, canvas.width / 1.5
                    );
                    gradient.addColorStop(0.3, 'transparent');
                    gradient.addColorStop(1, `rgba(0,0,0,${mood.vignette})`);
                    ctx.fillStyle = gradient;
                    ctx.fillRect(0, 0, canvas.width, canvas.height);

                    // Wait for next frame timing
                    await new Promise(r => setTimeout(r, 1000 / fps));
                }
            }

            // Stop recording
            mediaRecorder.stop();

        } catch (error) {
            console.error('Video generation failed:', error);
            setIsRecording(false);
            addToast('Video generation failed. Please try again.', 'error');
        }
    };

    // Auto-hide controls
    useEffect(() => {
        if (!isPlaying) {
            setControlsVisible(true);
            return;
        }

        const handleMouseMove = () => {
            setControlsVisible(true);
            if (hideControlsTimeout.current) clearTimeout(hideControlsTimeout.current);
            hideControlsTimeout.current = setTimeout(() => setControlsVisible(false), 3000);
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            if (hideControlsTimeout.current) clearTimeout(hideControlsTimeout.current);
        };
    }, [isPlaying]);

    // Get current slide
    const currentSlide = processedPhotos[currentIndex];
    const transitionType = slideTransitions[currentIndex] || 'crossfade';
    const variants = getTransitionVariants(transitionType);

    return (
        <motion.div
            key="player"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: '100%',
                height: '100%',
                zIndex: 50,
                background: '#000'
            }}
        >
            {/* Letterbox */}
            {mood.letterbox > 0 && (
                <>
                    <div style={{
                        position: 'absolute', top: 0, left: 0, right: 0,
                        height: mood.letterbox, background: '#000', zIndex: 15
                    }} />
                    <div style={{
                        position: 'absolute', bottom: 0, left: 0, right: 0,
                        height: mood.letterbox, background: '#000', zIndex: 15
                    }} />
                </>
            )}

            {/* Photo Display with AnimatePresence for transitions */}
            <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                filter: `contrast(${mood.contrast}) saturate(${mood.saturation})${mood.blur ? ` blur(${mood.blur}px)` : ''}`,
                perspective: '1200px',
                transformStyle: 'preserve-3d',
                overflow: 'hidden'
            }}>
                <AnimatePresence mode="sync">
                    {currentSlide && (
                        <motion.div
                            key={currentSlide.id}
                            initial={variants.initial}
                            animate={variants.animate}
                            exit={variants.exit}
                            transition={variants.transition}
                            style={{
                                position: 'absolute',
                                width: '100%',
                                height: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transformStyle: 'preserve-3d',
                            }}
                        >
                            {/* Render Split Screen */}
                            {currentSlide.type === 'split' ? (
                                <div style={{
                                    width: '100%',
                                    height: '100%',
                                    display: 'flex',
                                }}>
                                    {currentSlide.photos.map((photo, pIndex) => {
                                        const processedStart = { ...photo.motion.start };
                                        const processedEnd = { ...photo.motion.end };
                                        delete processedStart.perspective;
                                        delete processedEnd.perspective;

                                        return (
                                            <motion.div
                                                key={pIndex}
                                                style={{
                                                    width: '50%',
                                                    height: '100%',
                                                    overflow: 'hidden',
                                                    borderRight: pIndex === 0 ? '2px solid rgba(0,0,0,0.5)' : 'none'
                                                }}
                                            >
                                                <motion.div
                                                    initial={processedStart}
                                                    animate={processedEnd}
                                                    transition={{
                                                        duration: currentSlide.duration || 5,
                                                        ease: photo.motion.easing,
                                                    }}
                                                    style={{
                                                        width: '100%',
                                                        height: '100%',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                    }}
                                                >
                                                    <img
                                                        src={photo.url}
                                                        alt=""
                                                        style={{
                                                            width: '120%',
                                                            height: '120%',
                                                            objectFit: 'cover',
                                                        }}
                                                    />
                                                </motion.div>
                                            </motion.div>
                                        );
                                    })}
                                </div>
                            ) : (
                                // Render Single Slide
                                (() => {
                                    const photo = currentSlide.photos[0];
                                    const photoMotion = photo.motion;

                                    return (
                                        <motion.div
                                            initial={{
                                                scale: photoMotion.start.scale,
                                                x: `${photoMotion.start.x}%`,
                                                y: `${photoMotion.start.y}%`,
                                                rotate: photoMotion.start.rotate,
                                                rotateX: photoMotion.start.rotateX || 0,
                                                rotateY: photoMotion.start.rotateY || 0,
                                            }}
                                            animate={{
                                                scale: photoMotion.end.scale,
                                                x: `${photoMotion.end.x}%`,
                                                y: `${photoMotion.end.y}%`,
                                                rotate: photoMotion.end.rotate,
                                                rotateX: photoMotion.end.rotateX || 0,
                                                rotateY: photoMotion.end.rotateY || 0,
                                            }}
                                            transition={{
                                                duration: currentSlide.duration || 5,
                                                ease: photoMotion.easing,
                                            }}
                                            style={{
                                                width: '100%',
                                                height: '100%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                perspective: photoMotion.start.perspective ? `${photoMotion.start.perspective}px` : 'none',
                                            }}
                                        >
                                            <img
                                                src={photo.url}
                                                alt=""
                                                style={{
                                                    maxWidth: '100%',
                                                    maxHeight: '100%',
                                                    objectFit: 'contain',
                                                }}
                                            />

                                            {/* Vignette */}
                                            <div style={{
                                                position: 'absolute',
                                                top: 0,
                                                left: 0,
                                                right: 0,
                                                bottom: 0,
                                                background: `radial-gradient(circle at center, transparent 30%, rgba(0,0,0,${mood.vignette}) 100%)`,
                                                pointerEvents: 'none',
                                            }} />
                                        </motion.div>
                                    );
                                })()
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Transition Indicator */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={transitionType + currentIndex}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 0.7, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.3 }}
                    style={{
                        position: 'absolute',
                        top: 20,
                        right: 20,
                        padding: '0.5rem 1rem',
                        borderRadius: 20,
                        background: 'rgba(0,0,0,0.6)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: TOKENS.colors.champagne,
                        fontSize: '0.75rem',
                        fontFamily: TOKENS.fonts.body,
                        zIndex: 20,
                        letterSpacing: '0.1em',
                    }}
                >
                    ✨ {TRANSITION_NAMES[transitionType] || transitionType}
                </motion.div>
            </AnimatePresence>

            {/* Controls Container */}
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: controlsVisible ? 1 : 0, y: controlsVisible ? 0 : 20 }}
                transition={{ duration: 0.4 }}
                style={{
                    position: 'absolute',
                    bottom: 'calc(40px + env(safe-area-inset-bottom))',
                    left: 0,
                    right: 0,
                    display: 'flex',
                    justifyContent: 'center',
                    zIndex: 100,
                    padding: '0 20px',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '1rem',
                        padding: '1.25rem 2rem',
                        borderRadius: 24,
                        background: 'rgba(10,10,10,0.85)',
                        backdropFilter: 'blur(24px)',
                        border: `1px solid ${TOKENS.colors.umber}`,
                        width: '100%',
                        maxWidth: 550,
                        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                    }}
                >
                    {/* Progress Bar */}
                    <div
                        onClick={onSeek}
                        style={{
                            width: '100%',
                            height: 20, /* Increased hit area */
                            display: 'flex',
                            alignItems: 'center',
                            cursor: 'pointer',
                            position: 'relative',
                        }}
                    >
                        <div style={{
                            width: '100%',
                            height: 6,
                            background: 'rgba(255,255,255,0.15)',
                            borderRadius: 10,
                            overflow: 'hidden',
                        }}>
                            <motion.div
                                animate={{ width: `${progress}%` }}
                                transition={{ duration: 0.1 }}
                                style={{
                                    height: '100%',
                                    background: TOKENS.gradients.gold,
                                    borderRadius: 10,
                                }}
                            />
                        </div>
                    </div>

                    {/* Buttons Row */}
                    <div style={{
                        display: 'flex',
                        gap: '0.75rem',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '100%',
                        flexWrap: 'wrap',
                    }}>
                        {/* Mood/Filter Button */}
                        <div style={{ position: 'relative' }}>
                            <motion.button
                                onClick={() => setShowMoodPicker(!showMoodPicker)}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                style={{
                                    width: 44,
                                    height: 44,
                                    borderRadius: '50%',
                                    border: `1px solid ${TOKENS.colors.bronze}`,
                                    background: showMoodPicker ? 'rgba(245,230,211,0.2)' : 'rgba(138,117,96,0.15)',
                                    color: TOKENS.colors.goldMuted,
                                    fontSize: '1.1rem',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                                title="Change Filter"
                            >
                                {mood.icon}
                            </motion.button>

                            {/* Mood Picker Popover */}
                            <AnimatePresence>
                                {showMoodPicker && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                        style={{
                                            position: 'absolute',
                                            bottom: '100%',
                                            left: '50%',
                                            transform: 'translateX(-50%)',
                                            marginBottom: 12,
                                            padding: '0.75rem',
                                            borderRadius: 16,
                                            background: 'rgba(10,10,10,0.95)',
                                            backdropFilter: 'blur(20px)',
                                            border: `1px solid ${TOKENS.colors.umber}`,
                                            display: 'flex',
                                            gap: '0.5rem',
                                            flexWrap: 'wrap',
                                            width: 280,
                                            justifyContent: 'center',
                                        }}
                                    >
                                        {Object.entries(MOOD_PRESETS).map(([key, m]) => (
                                            <motion.button
                                                key={key}
                                                onClick={() => {
                                                    onMoodChange(key);
                                                    setShowMoodPicker(false);
                                                }}
                                                whileHover={{ scale: 1.1 }}
                                                whileTap={{ scale: 0.95 }}
                                                style={{
                                                    width: 44,
                                                    height: 44,
                                                    borderRadius: 10,
                                                    border: selectedMood === key
                                                        ? `2px solid ${m.accentColor}`
                                                        : `1px solid ${TOKENS.colors.umber}`,
                                                    background: selectedMood === key
                                                        ? `${m.accentColor}20`
                                                        : 'rgba(255,255,255,0.05)',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontSize: '1.2rem',
                                                }}
                                                title={m.name}
                                            >
                                                {m.icon}
                                            </motion.button>
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Play/Pause Button */}
                        <motion.button
                            onClick={onTogglePlay}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            style={{
                                width: 56,
                                height: 56,
                                borderRadius: '50%',
                                border: `2px solid ${TOKENS.colors.gold}`,
                                background: TOKENS.colors.surfaceElevated,
                                color: TOKENS.colors.gold,
                                fontSize: '1.5rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: `0 0 20px ${TOKENS.colors.gold}30`,
                            }}
                        >
                            {isPlaying ? '⏸' : '▶'}
                        </motion.button>

                        {/* Reset Button */}
                        <motion.button
                            onClick={onReset}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            style={{
                                width: 44,
                                height: 44,
                                borderRadius: '50%',
                                border: `1px solid ${TOKENS.colors.bronze}`,
                                background: 'rgba(138,117,96,0.15)',
                                color: TOKENS.colors.goldMuted,
                                fontSize: '1.1rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                            title="Restart"
                        >
                            ↺
                        </motion.button>

                    </div>

                    {/* Download Button */}
                    <motion.button
                        onClick={onDownload}
                        disabled={isRecording}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.98 }}
                        style={{
                            width: '100%',
                            padding: '0.8rem',
                            borderRadius: 12,
                            border: 'none',
                            background: isRecording ? TOKENS.colors.umber : TOKENS.gradients.gold,
                            color: isRecording ? TOKENS.colors.goldMuted : TOKENS.colors.black,
                            fontWeight: 600,
                            fontFamily: TOKENS.fonts.body,
                            cursor: isRecording ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem',
                            opacity: isRecording ? 0.7 : 1,
                        }}
                    >
                        {isRecording ? (
                            <>
                                <span className="spinner" style={{
                                    width: 16, height: 16, borderRadius: '50%',
                                    border: '2px solid rgba(255,255,255,0.2)',
                                    borderTopColor: '#fff',
                                    animation: 'spin 1s linear infinite'
                                }} />
                                Generating Video...
                            </>
                        ) : (
                            <>
                                <span>⬇</span> Download Video
                            </>
                        )}
                    </motion.button>
                </div>
            </motion.div>

            <style>{`
                @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
            `}</style>
        </motion.div>
    );
};

export default PhotoPlayer;
