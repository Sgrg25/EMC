import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TOKENS, MOOD_PRESETS, DEFAULT_MUSIC_TRACKS } from './constants';
import PhotoPlayer from './PhotoPlayer';

// ========================================
// PHASE 1: VISUAL WEIGHT ANALYZER
// ========================================
class VisualWeightAnalyzer {
    static analyze(imageElement) {
        try {
            const canvas = document.createElement('canvas');
            const maxDim = 400;
            const scale = Math.min(maxDim / imageElement.width, maxDim / imageElement.height);
            canvas.width = imageElement.width * scale;
            canvas.height = imageElement.height * scale;

            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(imageElement, 0, 0, canvas.width, canvas.height);

            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;

            const gridW = Math.floor(canvas.width / 3);
            const gridH = Math.floor(canvas.height / 3);
            const regions = [];

            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 3; col++) {
                    let edgeScore = 0;
                    let pixelCount = 0;

                    for (let y = row * gridH; y < (row + 1) * gridH && y < canvas.height - 1; y++) {
                        for (let x = col * gridW; x < (col + 1) * gridW && x < canvas.width - 1; x++) {
                            const i = (y * canvas.width + x) * 4;
                            const iRight = i + 4;
                            const iDown = ((y + 1) * canvas.width + x) * 4;

                            const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
                            const grayRight = 0.299 * data[iRight] + 0.587 * data[iRight + 1] + 0.114 * data[iRight + 2];
                            const grayDown = 0.299 * data[iDown] + 0.587 * data[iDown + 1] + 0.114 * data[iDown + 2];

                            edgeScore += Math.abs(gray - grayRight) + Math.abs(gray - grayDown);
                            pixelCount++;
                        }
                    }

                    regions.push({
                        row, col,
                        x: (col + 0.5) / 3,
                        y: (row + 0.5) / 3,
                        score: edgeScore / pixelCount
                    });
                }
            }

            regions.sort((a, b) => b.score - a.score);

            return {
                primary: { x: regions[0].x, y: regions[0].y, weight: 1.0 },
                secondary: { x: regions[1].x, y: regions[1].y, weight: 0.75 },
                tertiary: { x: regions[2].x, y: regions[2].y, weight: 0.5 },
                aspectRatio: canvas.width / canvas.height
            };
        } catch (e) {
            // CORS error - return center-focused fallback
            console.log('VisualWeightAnalyzer: CORS fallback used');
            return {
                primary: { x: 0.5, y: 0.4, weight: 1.0 },
                secondary: { x: 0.3, y: 0.5, weight: 0.75 },
                tertiary: { x: 0.7, y: 0.5, weight: 0.5 },
                aspectRatio: imageElement.width / imageElement.height
            };
        }
    }
}

// ========================================
// MOTION PATTERNS
// ========================================
const MOTION_PATTERNS = {
    HERO_REVEAL: 'hero_reveal',
    EPIC_PULLBACK: 'epic_pullback',
    PAN_DISCOVER: 'pan_discover',
    DIAGONAL_DRIFT: 'diagonal_drift',
    PORTRAIT_FOCUS: 'portrait_focus',
    LANDSCAPE_SWEEP: 'landscape_sweep',
    INTIMATE_CLOSE: 'intimate_close',
    BREATHE: 'breathe',
    PARALLAX_TILT: 'parallax_tilt',
    ORBIT: 'orbit',
};

class MotionPathGenerator {
    static generate(analysis) {
        const { primary, aspectRatio } = analysis;
        const isPortrait = aspectRatio < 0.8;
        const isLandscape = aspectRatio > 1.4;
        const isSquare = aspectRatio >= 0.8 && aspectRatio <= 1.2;

        let pattern;
        if (isPortrait && primary.y < 0.4) pattern = MOTION_PATTERNS.PORTRAIT_FOCUS;
        else if (isLandscape) pattern = MOTION_PATTERNS.LANDSCAPE_SWEEP;
        else if (primary.x < 0.3) pattern = MOTION_PATTERNS.PAN_DISCOVER;
        else if (primary.x > 0.7) pattern = MOTION_PATTERNS.EPIC_PULLBACK;
        else if (isSquare) pattern = MOTION_PATTERNS.INTIMATE_CLOSE;
        else pattern = MOTION_PATTERNS.HERO_REVEAL;

        // Add 3D effects randomly
        if (Math.random() < 0.4) {
            const alternates = [MOTION_PATTERNS.PARALLAX_TILT, MOTION_PATTERNS.ORBIT];
            pattern = alternates[Math.floor(Math.random() * alternates.length)];
        }

        return this.getPatternTransform(pattern, primary);
    }

    static getPatternTransform(pattern, focal) {
        const microRotate = () => (Math.random() - 0.5) * 1.2;
        // 3D rotation helpers
        const tiltX = (val) => ({ rotateX: val, rotateY: val * 0.5 });

        const transforms = {
            [MOTION_PATTERNS.HERO_REVEAL]: {
                start: { scale: 1, x: 0, y: 0, rotate: 0, perspective: 1000 },
                end: { scale: 1.18, x: (0.5 - focal.x) * 15, y: (0.5 - focal.y) * 15, rotate: microRotate(), perspective: 1000 }
            },
            [MOTION_PATTERNS.EPIC_PULLBACK]: {
                start: { scale: 1.25, x: (0.5 - focal.x) * 20, y: (0.5 - focal.y) * 20, rotate: microRotate(), perspective: 1000 },
                end: { scale: 1, x: 0, y: 0, rotate: 0, perspective: 1000 }
            },
            [MOTION_PATTERNS.PAN_DISCOVER]: {
                start: { scale: 1.15, x: -10, y: 0, rotate: 0, perspective: 1000 },
                end: { scale: 1.2, x: 10, y: 0, rotate: microRotate(), perspective: 1000 }
            },
            [MOTION_PATTERNS.PARALLAX_TILT]: {
                start: { scale: 1.1, x: 0, y: 0, rotateX: 2, rotateY: -2, perspective: 800 },
                end: { scale: 1.2, x: 0, y: 0, rotateX: -2, rotateY: 2, perspective: 800 }
            },
            [MOTION_PATTERNS.ORBIT]: {
                start: { scale: 1.1, x: 0, y: 0, rotate: -2, perspective: 1000 },
                end: { scale: 1.15, x: 0, y: 0, rotate: 2, perspective: 1000 }
            },
            [MOTION_PATTERNS.DIAGONAL_DRIFT]: {
                start: { scale: 1, x: -5, y: -5, rotate: -0.5, perspective: 1000 },
                end: { scale: 1.14, x: 5, y: 5, rotate: 0.5, perspective: 1000 }
            },
            [MOTION_PATTERNS.PORTRAIT_FOCUS]: {
                start: { scale: 1.05, x: 0, y: 8, rotate: 0, perspective: 1000 },
                end: { scale: 1.18, x: 0, y: -8, rotate: microRotate(), perspective: 1000 }
            },
            [MOTION_PATTERNS.LANDSCAPE_SWEEP]: {
                start: { scale: 1.12, x: 12, y: 0, rotate: 0, perspective: 1000 },
                end: { scale: 1.08, x: -12, y: 0, rotate: microRotate(), perspective: 1000 }
            },
            [MOTION_PATTERNS.INTIMATE_CLOSE]: {
                start: { scale: 1, x: 0, y: 0, rotate: 0, perspective: 1000 },
                end: { scale: 1.22, x: (0.5 - focal.x) * 18, y: (0.5 - focal.y) * 18, rotate: microRotate(), perspective: 1000 }
            },
            [MOTION_PATTERNS.BREATHE]: {
                start: { scale: 1, x: 0, y: 0, rotate: 0, perspective: 1000 },
                end: { scale: 1.08, x: 0, y: 0, rotate: microRotate(), perspective: 1000 }
            },
        };

        return { pattern, ...transforms[pattern], easing: TOKENS.transitions.cinematic };
    }
}

// ========================================
// PHOTO QUALITY ANALYZER
// ========================================
class PhotoQualityAnalyzer {
    static analyze(imageElement) {
        try {
            const canvas = document.createElement('canvas');
            const maxDim = 400;
            const scale = Math.min(maxDim / imageElement.width, maxDim / imageElement.height);
            canvas.width = imageElement.width * scale;
            canvas.height = imageElement.height * scale;

            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(imageElement, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;

            const resolutionScore = Math.min(30, (imageElement.width * imageElement.height) / 100000);

            let sharpness = 0;
            for (let y = 1; y < canvas.height - 1; y++) {
                for (let x = 1; x < canvas.width - 1; x++) {
                    const i = (y * canvas.width + x) * 4;
                    const center = data[i];
                    const top = data[((y - 1) * canvas.width + x) * 4];
                    const bottom = data[((y + 1) * canvas.width + x) * 4];
                    const left = data[(y * canvas.width + (x - 1)) * 4];
                    const right = data[(y * canvas.width + (x + 1)) * 4];
                    sharpness += Math.abs(4 * center - top - bottom - left - right);
                }
            }
            const sharpnessScore = Math.min(40, sharpness / (canvas.width * canvas.height * 10));

            let saturationSum = 0;
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i], g = data[i + 1], b = data[i + 2];
                const max = Math.max(r, g, b);
                const min = Math.min(r, g, b);
                saturationSum += max === 0 ? 0 : (max - min) / max;
            }
            const colorScore = Math.min(15, (saturationSum / (data.length / 4)) * 20);

            let brightnessSum = 0;
            for (let i = 0; i < data.length; i += 4) {
                brightnessSum += (data[i] + data[i + 1] + data[i + 2]) / 3;
            }
            const avgBrightness = brightnessSum / (data.length / 4);
            const brightnessScore = Math.min(15, 15 - Math.abs(avgBrightness - 128) / 10);

            const commonScreenshotSizes = [[1920, 1080], [1366, 768], [1280, 720], [2560, 1440]];
            let screenshotPenalty = 0;
            for (const [w, h] of commonScreenshotSizes) {
                if (Math.abs(imageElement.width - w) < 10 && Math.abs(imageElement.height - h) < 10) {
                    screenshotPenalty = 25;
                    break;
                }
            }

            const totalScore = resolutionScore + sharpnessScore + colorScore + brightnessScore - screenshotPenalty;

            return {
                score: Math.max(0, totalScore),
                isScreenshot: screenshotPenalty > 0
            };
        } catch (e) {
            // CORS error - return high quality fallback (assume good quality)
            console.log('PhotoQualityAnalyzer: CORS fallback used');
            const resolutionScore = Math.min(30, (imageElement.width * imageElement.height) / 100000);
            return {
                score: resolutionScore + 30, // Assume decent quality
                isScreenshot: false
            };
        }
    }
}

// ========================================
// LAYOUT GENERATOR
// ========================================
class LayoutGenerator {
    static createSlides(photos) {
        const slides = [];
        let i = 0;

        while (i < photos.length) {
            const current = photos[i];
            const next = photos[i + 1];

            // Check if we can make a split screen (two vertical photos)
            if (next && this.isPortrait(current) && this.isPortrait(next) && Math.random() > 0.3) {
                slides.push({
                    type: 'split',
                    photos: [current, next],
                    id: `slide-${i}`,
                    duration: 0 // Will be set later
                });
                i += 2;
            } else {
                // Single photo slide
                slides.push({
                    type: 'single',
                    photos: [current],
                    id: `slide-${i}`,
                    duration: 0
                });
                i++;
            }
        }
        return slides;
    }

    static isPortrait(photo) {
        return photo.imageElement.height > photo.imageElement.width;
    }
}

// ========================================
// FACE DETECTOR (Simplified)
// ========================================
class SimpleFaceDetector {
    static detect(imageElement) {
        try {
            const canvas = document.createElement('canvas');
            const maxDim = 300;
            const scale = Math.min(maxDim / imageElement.width, maxDim / imageElement.height);
            canvas.width = imageElement.width * scale;
            canvas.height = imageElement.height * scale;

            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(imageElement, 0, 0, canvas.width, canvas.height);

            const searchHeight = Math.floor(canvas.height * 0.6);
            const imageData = ctx.getImageData(0, 0, canvas.width, searchHeight);
            const data = imageData.data;

            let skinPixels = 0;
            const totalPixels = (canvas.width * searchHeight);

            for (let i = 0; i < data.length; i += 4) {
                const r = data[i], g = data[i + 1], b = data[i + 2];
                if (r > 95 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 15) {
                    skinPixels++;
                }
            }

            return skinPixels / totalPixels > 0.05;
        } catch (e) {
            // CORS error - assume face is present (these are face cluster photos after all)
            console.log('SimpleFaceDetector: CORS fallback used');
            return true;
        }
    }
}

// ========================================
// AMBIENT GLOW BACKGROUND
// ========================================
const AmbientBackground = ({ mood }) => (
    <div style={{
        position: 'absolute',
        inset: 0,
        background: TOKENS.gradients.dark,
        overflow: 'hidden'
    }}>
        <motion.div
            animate={{
                scale: [1, 1.2, 1],
                opacity: [0.3, 0.5, 0.3],
            }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            style={{
                position: 'absolute',
                top: '10%',
                left: '20%',
                width: '60vw',
                height: '60vh',
                borderRadius: '50%',
                background: `radial-gradient(ellipse, ${mood?.accentColor || TOKENS.colors.gold}15 0%, transparent 70%)`,
                filter: 'blur(80px)',
            }}
        />
        <motion.div
            animate={{
                scale: [1.2, 1, 1.2],
                opacity: [0.2, 0.4, 0.2],
            }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
            style={{
                position: 'absolute',
                bottom: '10%',
                right: '10%',
                width: '50vw',
                height: '50vh',
                borderRadius: '50%',
                background: `radial-gradient(ellipse, ${TOKENS.colors.champagne}10 0%, transparent 70%)`,
                filter: 'blur(100px)',
            }}
        />
    </div>
);

// ========================================
// CIRCULAR PROGRESS
// ========================================
const CircularProgress = ({ progress = 0, size = 120 }) => {
    const strokeWidth = 4;
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (progress / 100) * circumference;

    return (
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={TOKENS.colors.umber}
                strokeWidth={strokeWidth}
            />
            <motion.circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={TOKENS.colors.gold}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: offset }}
                style={{
                    strokeDasharray: circumference,
                }}
            />
        </svg>
    );
};

// ========================================
// MAIN MANAGER COMPONENT
// ========================================
const CinematicManager = ({ initialPhotos = [], onClose }) => {
    const [photos, setPhotos] = useState([]);
    const [processedPhotos, setProcessedPhotos] = useState([]);
    const [music, setMusic] = useState(null);
    const [selectedMood, setSelectedMood] = useState('cinematic');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisStep, setAnalysisStep] = useState({ text: '', progress: 0 });
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [progress, setProgress] = useState(0);
    const [timeline, setTimeline] = useState([]);
    const [isInitializing, setIsInitializing] = useState(true);

    const audioRef = useRef(null);
    const progressIntervalRef = useRef(null);

    const mood = MOOD_PRESETS[selectedMood];

    // Initialize from props
    useEffect(() => {
        const loadPhotos = async () => {
            if (!initialPhotos.length) {
                console.log('CinematicManager: No initial photos provided');
                setIsInitializing(false);
                return;
            }

            console.log('CinematicManager: Loading', initialPhotos.length, 'photos');
            console.log('Sample URLs:', initialPhotos.slice(0, 3));

            const loadedPhotos = await Promise.all(
                initialPhotos.map(url => new Promise((resolve) => {
                    const img = new Image();
                    // Only use crossOrigin for external URLs - local images don't need it
                    // and it can cause CORS failures if server doesn't send proper headers
                    if (url.startsWith('http') && !url.includes(window.location.hostname)) {
                        img.crossOrigin = "Anonymous";
                    }
                    img.onload = () => {
                        console.log('CinematicManager: Loaded image', url.substring(0, 50));
                        resolve({ url, imageElement: img });
                    };
                    img.onerror = (e) => {
                        console.error('CinematicManager: Failed to load image', url, e);
                        resolve(null); // Skip failed images
                    };
                    img.src = url;
                }))
            );

            const validPhotos = loadedPhotos.filter(p => p !== null);
            console.log('CinematicManager: Successfully loaded', validPhotos.length, 'of', initialPhotos.length, 'photos');
            setPhotos(validPhotos);
            setIsInitializing(false);
        };

        loadPhotos();
    }, [initialPhotos]);

    // Auto-generate when photos are loaded
    useEffect(() => {
        if (photos.length > 0 && !isPlaying && !isAnalyzing && processedPhotos.length === 0) {
            generateMemory();
        }
    }, [photos]);

    // Auto-select default music
    const selectDefaultMusic = () => {
        const track = DEFAULT_MUSIC_TRACKS[Math.floor(Math.random() * DEFAULT_MUSIC_TRACKS.length)];
        setMusic({ ...track, isCustom: false });
    };

    // Generate memory
    const generateMemory = useCallback(async () => {
        if (photos.length === 0) return;

        setIsAnalyzing(true);

        let musicToUse = music;
        if (!musicToUse) {
            selectDefaultMusic();
            musicToUse = DEFAULT_MUSIC_TRACKS[0];
        }

        // Analysis steps
        const steps = [
            { text: 'Analyzing photo quality...', progress: 15 },
            { text: 'Detecting visual weight...', progress: 35 },
            { text: 'Finding focal points...', progress: 55 },
            { text: 'Generating motion paths...', progress: 75 },
            { text: 'Choreographing your memory...', progress: 90 },
            { text: 'Preparing playback...', progress: 100 },
        ];

        for (const step of steps) {
            setAnalysisStep(step);
            await new Promise(resolve => setTimeout(resolve, 600));
        }

        // Process photos
        const analyzed = photos.map(photo => {
            const quality = PhotoQualityAnalyzer.analyze(photo.imageElement);
            const hasFaces = SimpleFaceDetector.detect(photo.imageElement);
            const visualWeight = VisualWeightAnalyzer.analyze(photo.imageElement);
            const motion = MotionPathGenerator.generate(visualWeight);

            return {
                ...photo,
                quality,
                hasFaces,
                visualWeight,
                motion,
                score: quality.score + (hasFaces ? 15 : 0)
            };
        });

        const filtered = analyzed
            .filter(p => !p.quality.isScreenshot)
            // Allow slightly lower quality for clusters as they might be smaller sets
            .sort((a, b) => b.score - a.score);

        const topN = Math.min(50, filtered.length);
        let curated = filtered.slice(0, topN);

        // Fallback if filtering removed too many
        if (curated.length < 5 && analyzed.length > 0) {
            curated = analyzed.slice(0, Math.min(20, analyzed.length));
        }

        // Mark hero shots
        const heroCount = Math.ceil(curated.length * 0.2);
        curated.slice(0, heroCount).forEach(photo => { photo.isHero = true; });

        // Generate Layouts (Slides)
        const slides = LayoutGenerator.createSlides(curated);

        // Create timeline
        const generatedTimeline = createTimeline(slides);
        setTimeline(generatedTimeline);
        setProcessedPhotos(slides);

        await new Promise(resolve => setTimeout(resolve, 500));

        setIsAnalyzing(false);
        setIsPlaying(true);
        setCurrentIndex(0);
        setProgress(0);
    }, [photos, music]);

    // Create timeline
    const createTimeline = (slides) => {
        const baseDuration = 4;
        const timeline = [];
        let currentTime = 0;

        slides.forEach((slide, i) => {
            let duration = baseDuration;

            if (slide.type === 'single') {
                duration += (Math.random() - 0.5) * 1.5;
                if (slide.photos[0].isHero) duration *= 1.5; // Longer for hero shots
            } else {
                duration *= 1.2; // Longer for split screens
            }

            // Update slide duration
            slide.duration = duration;

            timeline.push({
                index: i,
                startTime: currentTime,
                duration,
                endTime: currentTime + duration
            });

            currentTime += duration;
        });

        return timeline;
    };

    // Calculate total duration from timeline
    const totalDuration = useMemo(() => {
        if (timeline.length === 0) return 0;
        return timeline[timeline.length - 1]?.endTime || 0;
    }, [timeline]);

    // Track elapsed time for no-audio playback
    const startTimeRef = useRef(null);

    // Sync progress (works with or without audio)
    useEffect(() => {
        if (!isPlaying || timeline.length === 0) return;

        const hasAudio = audioRef.current && music;

        if (!hasAudio) {
            // No audio - use timer-based progress
            if (!startTimeRef.current) {
                startTimeRef.current = Date.now() - (progress / 100) * totalDuration * 1000;
            }
        }

        const updateProgress = () => {
            let currentTime;

            if (hasAudio) {
                currentTime = audioRef.current.currentTime;
                const duration = audioRef.current.duration || totalDuration;
                setProgress((currentTime / duration) * 100);
            } else {
                // Timer-based progress
                const elapsed = (Date.now() - startTimeRef.current) / 1000;
                currentTime = elapsed;
                setProgress(Math.min((elapsed / totalDuration) * 100, 100));

                // Auto-end when complete
                if (elapsed >= totalDuration) {
                    setIsPlaying(false);
                    setCurrentIndex(0);
                    setProgress(0);
                    startTimeRef.current = null;
                    return;
                }
            }

            const currentPhoto = timeline.findIndex(t =>
                currentTime >= t.startTime && currentTime < t.endTime
            );

            if (currentPhoto !== -1 && currentPhoto !== currentIndex) {
                setCurrentIndex(currentPhoto);
            }
        };

        progressIntervalRef.current = setInterval(updateProgress, 50);

        return () => {
            if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
        };
    }, [isPlaying, currentIndex, timeline, music, totalDuration]);

    // Audio playback
    useEffect(() => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.play().catch(() => { });
        } else {
            audioRef.current.pause();
        }
    }, [isPlaying]);

    const handleAudioEnd = () => {
        setIsPlaying(false);
        setProgress(0);
        setCurrentIndex(0);
        startTimeRef.current = null;
        if (audioRef.current) audioRef.current.currentTime = 0;
    };

    // Track elapsed time when pausing
    const pausedAtRef = useRef(null);

    const togglePlayPause = () => {
        if (isPlaying) {
            // Pausing - save the current progress for resume
            if (!music) {
                pausedAtRef.current = progress;
            }
        } else {
            // Resuming - restore the timer based on saved progress
            if (!music && pausedAtRef.current !== null) {
                startTimeRef.current = Date.now() - (pausedAtRef.current / 100) * totalDuration * 1000;
                pausedAtRef.current = null;
            }
        }
        setIsPlaying(!isPlaying);
    };

    const handleSeek = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width) return;

        const x = e.clientX - rect.left;
        const percent = Math.max(0, Math.min(1, x / rect.width));

        if (audioRef.current && music) {
            const duration = audioRef.current.duration;
            if (Number.isFinite(duration) && duration > 0) {
                audioRef.current.currentTime = percent * duration;
            }
        } else {
            // For no-audio playback, update the startTimeRef
            startTimeRef.current = Date.now() - (percent * totalDuration * 1000);
        }
        setProgress(percent * 100);

        // Update current slide based on seek position
        const seekTime = percent * totalDuration;
        const targetSlide = timeline.findIndex(t =>
            seekTime >= t.startTime && seekTime < t.endTime
        );
        if (targetSlide !== -1) setCurrentIndex(targetSlide);
    };

    const reset = () => {
        setCurrentIndex(0);
        setProgress(0);
        startTimeRef.current = Date.now();
        if (audioRef.current) audioRef.current.currentTime = 0;
        setIsPlaying(true);
    };

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            background: TOKENS.colors.black,
            color: TOKENS.colors.gold,
            fontFamily: TOKENS.fonts.body,
            zIndex: 2000,
            overflow: 'hidden'
        }}>
            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600&family=Inter:wght@300;400;500;600&display=swap');
      `}</style>

            {/* Background Elements */}
            <AmbientBackground mood={mood} />

            {/* Audio Element */}
            {music && (
                <audio
                    ref={audioRef}
                    src={music.url}
                    onEnded={handleAudioEnd}
                />
            )}

            {/* Loading / Analysis Screen */}
            <AnimatePresence>
                {(isAnalyzing || isInitializing) && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        style={{
                            position: 'absolute',
                            inset: 0,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 50,
                            background: 'rgba(10,10,10,0.8)',
                            backdropFilter: 'blur(20px)',
                        }}
                    >
                        <CircularProgress progress={analysisStep.progress} />
                        <motion.h2
                            key={analysisStep.text}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            style={{
                                marginTop: '2rem',
                                fontFamily: TOKENS.fonts.display,
                                fontSize: '1.5rem',
                                color: TOKENS.colors.gold,
                                textAlign: 'center'
                            }}
                        >
                            {isInitializing ? 'Loading photos...' : analysisStep.text}
                        </motion.h2>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Player */}
            <AnimatePresence>
                {!isAnalyzing && !isInitializing && processedPhotos.length > 0 && (
                    <PhotoPlayer
                        processedPhotos={processedPhotos}
                        currentIndex={currentIndex}
                        isPlaying={isPlaying}
                        progress={progress}
                        mood={mood}
                        selectedMood={selectedMood}
                        onTogglePlay={togglePlayPause}
                        onSeek={handleSeek}
                        onReset={reset}
                        onMoodChange={setSelectedMood}
                    />
                )}
            </AnimatePresence>

            {/* Empty State - No photos loaded */}
            {!isAnalyzing && !isInitializing && photos.length === 0 && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        justifyContent: 'center',
                        zIndex: 50,
                        paddingTop: 'env(safe-area-inset-top)',
                        paddingBottom: 'env(safe-area-inset-bottom)',
                        paddingLeft: 'env(safe-area-inset-left)',
                        paddingRight: 'env(safe-area-inset-right)',
                    }}
                >
                    <div style={{
                        fontSize: '4rem',
                        marginBottom: '1rem'
                    }}>📷</div>
                    <h2 style={{
                        fontFamily: TOKENS.fonts.display,
                        fontSize: '1.5rem',
                        color: TOKENS.colors.gold,
                        marginBottom: '0.5rem'
                    }}>
                        No Photos Available
                    </h2>
                    <p style={{
                        color: TOKENS.colors.champagne,
                        opacity: 0.7,
                        textAlign: 'center',
                        maxWidth: '300px'
                    }}>
                        Unable to load photos for this memory. Please try again or check if photos exist for this person.
                    </p>
                    <motion.button
                        onClick={onClose}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        style={{
                            marginTop: '1.5rem',
                            padding: '0.75rem 1.5rem',
                            borderRadius: '8px',
                            border: `1px solid ${TOKENS.colors.gold}`,
                            background: 'transparent',
                            color: TOKENS.colors.gold,
                            cursor: 'pointer',
                            fontFamily: TOKENS.fonts.body
                        }}
                    >
                        Go Back
                    </motion.button>
                </motion.div>
            )}

            {/* Close Button */}
            <motion.button
                onClick={onClose}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                style={{
                    position: 'absolute',
                    top: 'calc(20px + env(safe-area-inset-top))',
                    left: 'calc(20px + env(safe-area-inset-left))',
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    border: `1px solid ${TOKENS.colors.umber}`,
                    background: 'rgba(0,0,0,0.5)',
                    color: TOKENS.colors.gold,
                    fontSize: '1.5rem',
                    zIndex: 1000,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
                title="Close"
            >
                ×
            </motion.button>
        </div>
    );
};

export default CinematicManager;
