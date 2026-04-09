import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TOKENS, MOOD_PRESETS, DEFAULT_MUSIC_TRACKS } from './constants';
import { Player } from '@remotion/player';
import { CinematicComposition } from '../../../../remotion/CinematicComposition';
import { Smartphone, RotateCcw } from 'lucide-react';
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';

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

        if (Math.random() < 0.4) {
            const alternates = [MOTION_PATTERNS.PARALLAX_TILT, MOTION_PATTERNS.ORBIT];
            pattern = alternates[Math.floor(Math.random() * alternates.length)];
        }

        return this.getPatternTransform(pattern, primary);
    }

    static getPatternTransform(pattern, focal) {
        const microRotate = () => (Math.random() - 0.5) * 1.2;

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
            console.log('PhotoQualityAnalyzer: CORS fallback used');
            const resolutionScore = Math.min(30, (imageElement.width * imageElement.height) / 100000);
            return {
                score: resolutionScore + 30,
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

            if (next && this.isPortrait(current) && this.isPortrait(next) && Math.random() > 0.3) {
                slides.push({
                    type: 'split',
                    photos: [current, next],
                    id: `slide-${i}`,
                    duration: 0
                });
                i += 2;
            } else {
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
        background: '#050505',
        overflow: 'hidden'
    }}>
        <motion.div
            animate={{
                scale: [1, 1.3, 1],
                opacity: [0.15, 0.3, 0.15],
            }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
            style={{
                position: 'absolute',
                top: '5%',
                left: '15%',
                width: '70vw',
                height: '70vh',
                borderRadius: '50%',
                background: `radial-gradient(ellipse, ${mood?.accentColor || TOKENS.colors.gold}12 0%, transparent 70%)`,
                filter: 'blur(100px)',
            }}
        />
        <motion.div
            animate={{
                scale: [1.3, 1, 1.3],
                opacity: [0.1, 0.25, 0.1],
            }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
            style={{
                position: 'absolute',
                bottom: '5%',
                right: '5%',
                width: '55vw',
                height: '55vh',
                borderRadius: '50%',
                background: `radial-gradient(ellipse, ${TOKENS.colors.champagne}08 0%, transparent 70%)`,
                filter: 'blur(120px)',
            }}
        />
    </div>
);

// ========================================
// PULSING ORB LOADER
// ========================================
const PulsingOrbLoader = ({ progress = 0 }) => {
    const size = 100;
    const strokeWidth = 1.5;
    const radius = (size - strokeWidth * 2) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (progress / 100) * circumference;

    return (
        <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <motion.div
                animate={{ scale: [1, 1.3, 1], opacity: [0.2, 0.45, 0.2] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                    position: 'absolute',
                    width: size * 1.6,
                    height: size * 1.6,
                    borderRadius: '50%',
                    background: `radial-gradient(circle, ${TOKENS.colors.gold}20 0%, transparent 70%)`,
                    filter: 'blur(20px)',
                }}
            />
            <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', position: 'relative', zIndex: 1 }}>
                <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth={strokeWidth} />
                <motion.circle
                    cx={size / 2} cy={size / 2} r={radius} fill="none"
                    stroke={TOKENS.colors.gold} strokeWidth={strokeWidth} strokeLinecap="round"
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: offset }}
                    transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
                    style={{ strokeDasharray: circumference, filter: `drop-shadow(0 0 6px ${TOKENS.colors.gold}40)` }}
                />
            </svg>
            <span style={{
                position: 'absolute',
                fontFamily: TOKENS.fonts.body,
                fontSize: '0.85rem',
                fontWeight: 300,
                color: 'rgba(255,255,255,0.5)',
                letterSpacing: '0.05em',
                fontVariantNumeric: 'tabular-nums',
            }}>
                {Math.round(progress)}%
            </span>
        </div>
    );
};

// ========================================
// EXPORT HELPER — Ken Burns on Canvas
// Defined outside the component so it is
// not recreated on every render cycle.
// ========================================
function drawKenBurnsOnCtx(ctx, photo, frameInSlide, durationInFrames, rect) {
    const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const p = ease(Math.min(1, frameInSlide / Math.max(1, durationInFrames)));
    const { start, end } = photo.motion;

    const scale = start.scale + (end.scale - start.scale) * p;
    const tx = start.x + (end.x - start.x) * p;
    const ty = start.y + (end.y - start.y) * p;

    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();

    const img = photo.imageElement;
    const imgWidth = img.naturalWidth || img.width;
    const imgHeight = img.naturalHeight || img.height;
    const imgAspect = imgWidth / imgHeight;
    const rectAspect = rect.w / rect.h;
    let drawW, drawH;
    if (imgAspect > rectAspect) {
        drawW = rect.w;
        drawH = rect.w / imgAspect;
    } else {
        drawH = rect.h;
        drawW = rect.h * imgAspect;
    }

    const finalW = drawW * scale;
    const finalH = drawH * scale;
    const offsetX = (rect.w - finalW) / 2 + (tx / 100) * finalW;
    const offsetY = (rect.h - finalH) / 2 + (ty / 100) * finalH;

    ctx.drawImage(img, rect.x + offsetX, rect.y + offsetY, finalW, finalH);
    ctx.restore();
}

// ========================================
// MAIN MANAGER COMPONENT
// ========================================
const CinematicManager = ({ initialPhotos = [], onClose, mode = 'full', eventName }) => {
    const [photos, setPhotos] = useState([]);
    const [processedPhotos, setProcessedPhotos] = useState([]);
    const [music, setMusic] = useState(null);
    const musicRef = useRef(null); // always-current music for async callbacks
    const [selectedMood, setSelectedMood] = useState('cinematic');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisStep, setAnalysisStep] = useState({ text: '', progress: 0 });
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [progress, setProgress] = useState(0);
    const [timeline, setTimeline] = useState([]);
    const [isInitializing, setIsInitializing] = useState(true);
    const [isExportingVideo, setIsExportingVideo] = useState(false);
    const [isPortrait, setIsPortrait] = useState(window.innerHeight > window.innerWidth);
    const [viewNormally, setViewNormally] = useState(false);
    const playerRef = useRef(null);

    useEffect(() => {
        const handleResize = () => setIsPortrait(window.innerHeight > window.innerWidth);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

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

            const loadedPhotos = await Promise.all(
                initialPhotos.map(url => new Promise((resolve) => {
                    // ── Plain load — no crossOrigin ───────────────────────────
                    // The Remotion Player only needs the image to *display*.
                    // CORS-clean images for the export canvas are fetched
                    // separately at export time (see handleDownloadVideo §1a).
                    // Setting crossOrigin here triggers CORS enforcement and
                    // causes CloudFront images to 404 at the browser level.
                    const img = new Image();
                    img.onload = () => resolve({ url, imageElement: img });
                    img.onerror = () => resolve(null);
                    img.src = url;
                })));

            const validPhotos = loadedPhotos.filter(p => p !== null);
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


    const selectDefaultMusic = () => {
        const track = DEFAULT_MUSIC_TRACKS[Math.floor(Math.random() * DEFAULT_MUSIC_TRACKS.length)];
        setMusic({ ...track, isCustom: false });
    };

    const generateMemory = useCallback(async () => {
        if (photos.length === 0) return;

        setIsAnalyzing(true);

        let musicToUse = music;
        if (!musicToUse) {
            musicToUse = DEFAULT_MUSIC_TRACKS[0];
            setMusic(musicToUse);
        }
        // Keep ref in sync so handleDownloadVideo never reads stale closure
        musicRef.current = musicToUse;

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
            .sort((a, b) => b.score - a.score);

        const topN = Math.min(50, filtered.length);
        let curated = filtered.slice(0, topN);

        if (curated.length < 5 && analyzed.length > 0) {
            curated = analyzed.slice(0, Math.min(20, analyzed.length));
        }

        const heroCount = Math.ceil(curated.length * 0.2);
        curated.slice(0, heroCount).forEach(photo => { photo.isHero = true; });

        const slides = LayoutGenerator.createSlides(curated);
        const generatedTimeline = createTimeline(slides);
        setTimeline(generatedTimeline);
        setProcessedPhotos(slides);


        await new Promise(resolve => setTimeout(resolve, 500));

        setIsAnalyzing(false);
        setIsPlaying(true);
        setCurrentIndex(0);
        setProgress(0);
    }, [photos, music]);

    const createTimeline = (slides) => {
        const baseDuration = 2.5;
        const timeline = [];
        let currentTime = 0;

        slides.forEach((slide, i) => {
            let duration = baseDuration;

            if (slide.type === 'single') {
                duration += (Math.random() - 0.5) * 1.5;
                if (slide.photos[0].isHero) duration *= 1.5;
            } else {
                duration *= 1.2;
            }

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

    const totalDuration = useMemo(() => {
        if (timeline.length === 0) return 0;
        return timeline[timeline.length - 1]?.endTime || 0;
    }, [timeline]);

    const handleAudioEnd = () => {
        setIsPlaying(false);
        setProgress(0);
        setCurrentIndex(0);
    };

    // ========================================
    // FIXED EXPORT — WebCodecs MP4 + Audio
    // ========================================
    const handleDownloadVideo = useCallback(async () => {
        if (!processedPhotos.length || isExportingVideo) return;

        const confirmed = window.confirm(
            'Export your cinematic memory as a high-quality MP4? This runs entirely in your browser and may take a few minutes.'
        );
        if (!confirmed) return;

        setIsExportingVideo(true);

        const FPS = 30;
        const WIDTH = 1920;
        const HEIGHT = 1080;
        const totalFrames = Math.floor(totalDuration * FPS);

        // ── Canvas ────────────────────────────────────────────────────────────
        const canvas = document.createElement('canvas');
        canvas.width = WIDTH;
        canvas.height = HEIGHT;
        const ctx = canvas.getContext('2d', { alpha: false });

        // ── Shared draw helpers ───────────────────────────────────────────────
        const drawSlide = (slide, frameInSlide, durationInFrames) => {
            if (slide.type === 'split') {
                drawKenBurnsOnCtx(ctx, slide.photos[0], frameInSlide, durationInFrames, { x: 0, y: 0, w: WIDTH / 2, h: HEIGHT });
                drawKenBurnsOnCtx(ctx, slide.photos[1], frameInSlide, durationInFrames, { x: WIDTH / 2, y: 0, w: WIDTH / 2, h: HEIGHT });
            } else {
                drawKenBurnsOnCtx(ctx, slide.photos[0], frameInSlide, durationInFrames, { x: 0, y: 0, w: WIDTH, h: HEIGHT });
            }
        };

        const drawOverlays = (f) => {
            // Letterbox bars
            ctx.fillStyle = '#000';
            const lbH = HEIGHT * 0.12;
            ctx.fillRect(0, 0, WIDTH, lbH);
            ctx.fillRect(0, HEIGHT - lbH, WIDTH, lbH);

            // Vignette
            const grad = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, WIDTH * 0.2, WIDTH / 2, HEIGHT / 2, WIDTH * 0.7);
            grad.addColorStop(0, 'rgba(0,0,0,0)');
            grad.addColorStop(1, 'rgba(0,0,0,0.5)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, WIDTH, HEIGHT);

            // Title overlay — first 6 s (180 frames)
            if (f < 180) {
                const fadeIn = Math.min(1, f / 45);
                const fadeOut = f > 120 ? Math.max(0, 1 - (f - 120) / 40) : 1;
                ctx.save();
                ctx.globalAlpha = fadeIn * fadeOut;
                ctx.fillStyle = 'white';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.font = '400 72px Georgia, serif';
                ctx.fillText((eventName || 'Cinematic Memory').toUpperCase(), WIDTH / 2, HEIGHT / 2);
                const lineW = 100 * Math.min(1, f / 60);
                ctx.fillRect(WIDTH / 2 - lineW / 2, HEIGHT / 2 + 58, lineW, 2);
                ctx.globalAlpha = 1;
                ctx.restore();
            }
        };

        // ── Active-slide lookup ───────────────────────────────────────────────
        // Pass `slides` explicitly so PATH A can use proxy-fetched clean images
        // while PATH B reuses the original processedPhotos (tainted canvas is
        // fine for captureStream — SecurityError only occurs with VideoFrame).
        const getActiveSlide = (f, slides = processedPhotos) => {
            const time = f / FPS;
            let idx = 0;
            for (let i = timeline.length - 1; i >= 0; i--) {
                if (time >= timeline[i].startTime) { idx = i; break; }
            }
            const tInfo = timeline[idx];
            return {
                slide: slides[idx],
                frameInSlide: f - Math.floor(tInfo.startTime * FPS),
                durationInFrames: Math.floor(tInfo.duration * FPS),
            };
        };

        let exportBlobUrls = []; // Tracked here so finally can clean up even if try throws

        try {
            const hasWebCodecs =
                typeof VideoEncoder !== 'undefined' &&
                typeof AudioEncoder !== 'undefined';

            if (hasWebCodecs) {
                // ════════════════════════════════════════════════════════════
                // PATH A — WebCodecs + mp4-muxer → .mp4 with audio
                //          Chrome 94+, Edge 94+, Safari 16.4+
                // ════════════════════════════════════════════════════════════

                // 1. Fetch + decode audio via CORS proxy ─────────────────────
                // Uses codetabs (a general-purpose CORS proxy) instead of wsrv.nl
                // (which is image-only and returns 403/garbled data for audio).
                // All failures are soft-warnings; the export continues video-only.
                let audioBuffer = null;
                const musicUrl = musicRef.current?.url;
                if (musicUrl) {
                    let _audioFetched = false;
                    try {
                        setAnalysisStep({ text: 'Fetching music…', progress: 1 });

                        // Proxy pipeline — try each in order, stop on first success
                        const audioProxies = [
                            musicUrl, // try direct first (works when CDN allows CORS)
                            `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(musicUrl)}`,
                        ];

                        let resp = null;
                        for (const proxyUrl of audioProxies) {
                            try {
                                const r = await fetch(proxyUrl);
                                if (r.ok) { resp = r; break; }
                            } catch (_) { /* try next */ }
                        }

                        if (resp && resp.ok) {
                            const rawBuf = await resp.arrayBuffer();
                            // decodeAudioData can reject with EncodingError if
                            // the proxy returned non-audio data — isolate it.
                            const audioCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 44100 });
                            try {
                                audioBuffer = await audioCtx.decodeAudioData(rawBuf);
                                _audioFetched = true;
                                console.log('Audio decoded:', audioBuffer.duration.toFixed(1), 's',
                                    audioBuffer.numberOfChannels, 'ch @', audioBuffer.sampleRate, 'Hz');
                            } catch (decodeErr) {
                                console.warn('CinematicManager: audio decode failed (proxy may have returned non-audio data):', decodeErr.message);
                            } finally {
                                audioCtx.close();
                            }
                        }
                    } catch (_e) { /* fall through to soft-warn below */ }

                    if (!_audioFetched) {
                        console.warn('CinematicManager: audio unavailable — exporting video-only (no music muxed)');
                        audioBuffer = null; // explicit; export continues without throw
                    }
                }

                // 1a. Proxy-fetch clean images for export canvas ──────────────
                // The Remotion Player loads images without crossOrigin (works
                // with any CDN). For WebCodecs we MUST draw from canvas-clean
                // sources or VideoFrame() throws SecurityError. We re-fetch
                // every remote photo via wsrv.nl server-side and create blob
                // URLs — blob URLs are always same-origin, never taint canvas.
                setAnalysisStep({ text: 'Fetching photos for export…', progress: 2 });
                // Note: exportBlobUrls array declared above try block

                const fetchCleanImage = async (url) => {
                    if (!url.startsWith('http') || url.includes(window.location.hostname) || url.startsWith('data:')) {
                        // Same-origin — already safe, reuse original imageElement
                        return null; // null = use original
                    }
                    const proxies = [
                        `https://wsrv.nl/?url=${encodeURIComponent(url)}&output=jpg`,
                        `https://corsproxy.io/?url=${encodeURIComponent(url)}`,
                        `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
                        `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
                    ];
                    for (const proxyUrl of proxies) {
                        try {
                            const r = await fetch(proxyUrl);
                            if (!r.ok) continue;
                            const blob = await r.blob();
                            const objectUrl = URL.createObjectURL(blob);
                            exportBlobUrls.push(objectUrl);
                            const cleanImg = await new Promise((res, rej) => {
                                const img = new Image();
                                img.onload = async () => {
                                    try { await img.decode(); } catch (e) {} // Ensure decoded
                                    if (img.naturalWidth <= 10 || img.naturalHeight <= 10) {
                                        rej(new Error('degenerate'));
                                    } else {
                                        res(img);
                                    }
                                };
                                img.onerror = () => rej(new Error('img failed'));
                                img.src = objectUrl;
                            });
                            return cleanImg; // success
                        } catch (_) { /* try next proxy */ }
                    }
                    console.warn('CinematicManager: export will skip photo (all proxies failed):', url);
                    return undefined; // undefined = skip this photo in render
                };

                // Build exportSlides: same structure as processedPhotos but
                // imageElements replaced with proxy-fetched clean images.
                const exportSlides = await Promise.all(
                    processedPhotos.map(async slide => ({
                        ...slide,
                        photos: await Promise.all(
                            slide.photos.map(async photo => {
                                const clean = await fetchCleanImage(photo.url);
                                if (clean === undefined) return null; // proxy failed
                                return { ...photo, imageElement: clean ?? photo.imageElement };
                            })
                        ),
                    }))
                );

                const hasValidPhotos = exportSlides.some(s => s.photos.some(p => p !== null));
                if (!hasValidPhotos) {
                    throw new Error("Cannot export: CloudFront or proxies blocked the download of your images. Try downloading from another network.");
                }

                // 2. Set up muxer ─────────────────────────────────────────────
                const hasAudio = audioBuffer !== null;
                const target = new ArrayBufferTarget();
                const muxer = new Muxer({
                    target,
                    video: { codec: 'avc', width: WIDTH, height: HEIGHT },
                    ...(hasAudio && {
                        audio: {
                            codec: 'aac',
                            sampleRate: audioBuffer.sampleRate,
                            numberOfChannels: audioBuffer.numberOfChannels,
                        },
                    }),
                    fastStart: 'in-memory',
                });

                // 3. VideoEncoder ──────────────────────────────────────────────
                const videoEncoder = new VideoEncoder({
                    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
                    error: (e) => { throw new Error('VideoEncoder: ' + e.message); },
                });
                videoEncoder.configure({
                    codec: 'avc1.640034',       // H.264 High Profile, Level 5.2
                    width: WIDTH,
                    height: HEIGHT,
                    bitrate: 15_000_000,         // 15 Mbps
                    framerate: FPS,
                    avc: { format: 'annexb' },
                });

                // 4. AudioEncoder ─────────────────────────────────────────────
                let audioEncoder = null;
                if (hasAudio) {
                    audioEncoder = new AudioEncoder({
                        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
                        error: (e) => console.warn('AudioEncoder:', e.message),
                    });
                    audioEncoder.configure({
                        codec: 'mp4a.40.2',     // AAC-LC
                        sampleRate: audioBuffer.sampleRate,
                        numberOfChannels: audioBuffer.numberOfChannels,
                        bitrate: 128_000,
                    });

                    // 5. Enqueue all audio frames up front ────────────────────
                    const CHUNK = 1024;
                    const sr = audioBuffer.sampleRate;
                    const ch = audioBuffer.numberOfChannels;
                    const totalAudioSamples = Math.floor(totalDuration * sr);
                    const channels = Array.from({ length: ch }, (_, i) => audioBuffer.getChannelData(i));

                    for (let offset = 0; offset < totalAudioSamples; offset += CHUNK) {
                        const count = Math.min(CHUNK, totalAudioSamples - offset);
                        const planar = new Float32Array(count * ch);
                        for (let c = 0; c < ch; c++) {
                            const src = channels[c];
                            for (let i = 0; i < count; i++) {
                                // Loop audio if music shorter than video; apply 0.5 volume
                                planar[c * count + i] = src[(offset + i) % src.length] * 0.5;
                            }
                        }
                        const audioData = new AudioData({
                            format: 'f32-planar',
                            sampleRate: sr,
                            numberOfFrames: count,
                            numberOfChannels: ch,
                            timestamp: Math.round((offset / sr) * 1_000_000), // µs
                            data: planar,
                        });
                        audioEncoder.encode(audioData);
                        audioData.close();
                    }
                    await audioEncoder.flush();
                }

                // 6. Video render loop ─────────────────────────────────────────
                for (let f = 0; f < totalFrames; f++) {
                    if (f % 15 === 0) {
                        setAnalysisStep({
                            text: `Encoding frame ${f} / ${totalFrames}…`,
                            progress: Math.round(5 + (f / totalFrames) * 93),
                        });
                        await new Promise(r => setTimeout(r, 0)); // yield to UI thread
                    }

                    ctx.fillStyle = '#050505';
                    ctx.fillRect(0, 0, WIDTH, HEIGHT);

                    // Use exportSlides (proxy-fetched clean images) not processedPhotos
                    const { slide, frameInSlide, durationInFrames } = getActiveSlide(f, exportSlides);
                    // Skip any photos whose proxy fetch failed (null)
                    const drawableSlide = {
                        ...slide,
                        photos: slide.photos.filter(p => p !== null),
                    };
                    if (drawableSlide.photos.length > 0) drawSlide(drawableSlide, frameInSlide, durationInFrames);
                    drawOverlays(f);

                    const videoFrame = new VideoFrame(canvas, {
                        timestamp: Math.round((f / FPS) * 1_000_000),
                        duration: Math.round((1 / FPS) * 1_000_000),
                    });
                    const keyFrame = f % (FPS * 2) === 0;
                    videoEncoder.encode(videoFrame, { keyFrame });
                    videoFrame.close();
                }

                await videoEncoder.flush();
                muxer.finalize();

                // 7. Download ──────────────────────────────────────────────────
                setAnalysisStep({ text: 'Saving file…', progress: 99 });
                const blob = new Blob([target.buffer], { type: 'video/mp4' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Cinematic_Memory_${Date.now()}.mp4`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(url), 5000);

            } else {
                // ════════════════════════════════════════════════════════════
                // PATH B — MediaRecorder WebM fallback (Firefox)
                // Audio cannot be muxed without WebCodecs; video-only export.
                // ════════════════════════════════════════════════════════════
                alert(
                    'Your browser does not support WebCodecs (Firefox).\n\n' +
                    'The export will be video-only in WebM format.\n' +
                    'For a version with music, use Chrome or Safari 16.4+.'
                );

                const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
                    ? 'video/webm;codecs=vp9'
                    : 'video/webm;codecs=vp8';

                const stream = canvas.captureStream(FPS);
                const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 15_000_000 });
                const chunks = [];
                recorder.ondataavailable = e => e.data?.size > 0 && chunks.push(e.data);

                await new Promise((resolve, reject) => {
                    recorder.onstop = resolve;
                    recorder.onerror = e => reject(e.error);
                    recorder.start();

                    (async () => {
                        for (let f = 0; f < totalFrames; f++) {
                            if (f % 15 === 0) {
                                setAnalysisStep({
                                    text: `Rendering frame ${f} / ${totalFrames}… (video-only)`,
                                    progress: Math.round((f / totalFrames) * 98),
                                });
                                await new Promise(r => setTimeout(r, 0));
                            }

                            ctx.fillStyle = '#050505';
                            ctx.fillRect(0, 0, WIDTH, HEIGHT);
                            const { slide, frameInSlide, durationInFrames } = getActiveSlide(f);
                            drawSlide(slide, frameInSlide, durationInFrames);
                            drawOverlays(f);

                            // Pace at real-time so MediaRecorder timestamps are correct
                            await new Promise(r => setTimeout(r, 1000 / FPS));
                        }
                        recorder.stop();
                    })().catch(reject);
                });

                const blob = new Blob(chunks, { type: mimeType });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Cinematic_Memory_${Date.now()}.webm`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(url), 5000);
            }

        } catch (err) {
            console.error('Export error:', err);
            alert('Export failed: ' + err.message);
        } finally {
            // Revoke all blob URLs created during export image pre-fetch
            exportBlobUrls.forEach(u => URL.revokeObjectURL(u));
            setIsExportingVideo(false);
            setAnalysisStep({ text: '', progress: 0 });
        }
    }, [processedPhotos, isExportingVideo, totalDuration, timeline, eventName]);

    const [screenDims, setScreenDims] = useState({ 
        w: typeof window !== 'undefined' ? window.innerWidth : 400, 
        h: typeof window !== 'undefined' ? window.innerHeight : 800 
    });

    useEffect(() => {
        const handleResize = () => setScreenDims({ w: window.innerWidth, h: window.innerHeight });
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const isModal = mode === 'modal';
    const isRotated = isPortrait && !viewNormally && isModal;

    return (
        <div style={{
            position: (isModal && !isRotated) ? 'relative' : 'fixed',
            top: isRotated ? '50%' : (isModal ? 'auto' : 0),
            left: isRotated ? '50%' : (isModal ? 'auto' : 0),
            bottom: isRotated ? 'auto' : (isModal ? 'auto' : 0),
            right: isRotated ? 'auto' : (isModal ? 'auto' : 0),
            width: isRotated ? `${screenDims.h}px` : (isModal ? '100%' : '100vw'),
            height: isRotated ? `${screenDims.w}px` : (isModal ? '100%' : '100dvh'),
            minHeight: (isModal && !isRotated) ? '400px' : 'auto',
            transform: isRotated ? 'translate(-50%, -50%) rotate(90deg)' : 'none',
            background: TOKENS.colors.black,
            color: TOKENS.colors.gold,
            fontFamily: TOKENS.fonts.body,
            zIndex: isModal ? 150 : 2000,
            overflow: 'hidden',
            borderRadius: (isModal && !isRotated) ? '16px' : 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
        }}>
            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600&family=Inter:wght@300;400;500;600&display=swap');
      `}</style>

            <AmbientBackground mood={mood} />

            {/* Loading / Analysis Screen */}
            <AnimatePresence>
                {(isAnalyzing || isInitializing) && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: { duration: 0.8 } }}
                        style={{
                            position: 'absolute',
                            inset: 0,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 50,
                            gap: 32,
                        }}
                    >
                        <PulsingOrbLoader progress={analysisStep.progress} />
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                            <AnimatePresence mode="wait">
                                <motion.p
                                    key={analysisStep.text}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.4 }}
                                    style={{
                                        fontFamily: TOKENS.fonts.body,
                                        fontSize: '0.85rem',
                                        color: 'rgba(255,255,255,0.45)',
                                        letterSpacing: '0.08em',
                                        textTransform: 'uppercase',
                                        fontWeight: 400,
                                        textAlign: 'center',
                                        margin: 0,
                                    }}
                                >
                                    {isInitializing ? 'Loading photos' : analysisStep.text}
                                </motion.p>
                            </AnimatePresence>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Player */}
            {!isAnalyzing && !isInitializing && processedPhotos.length > 0 && (
                <>
                    <Player
                        ref={playerRef}
                        component={CinematicComposition}
                        inputProps={{ processedPhotos, mood: { ...mood, music }, eventName: eventName || "Cinematic Memory" }}
                        durationInFrames={Math.floor(totalDuration * 30)}
                        fps={30}
                        compositionWidth={1920}
                        compositionHeight={1080}
                        style={{
                            width: '100%',
                            height: '100%',
                            maxWidth: isRotated ? `${screenDims.h}px` : '100vw',
                            maxHeight: isRotated ? `${screenDims.w}px` : '100dvh',
                            aspectRatio: '16/9',
                            pointerEvents: 'auto',
                            objectFit: 'contain'
                        }}
                        controls
                        loop
                        autoPlay
                        acknowledgeRemotionLicense
                    />
                    <motion.button
                        onClick={handleDownloadVideo}
                        disabled={isExportingVideo}
                        whileHover={{ scale: isExportingVideo ? 1 : 1.05 }}
                        whileTap={{ scale: isExportingVideo ? 1 : 0.95 }}
                        style={{
                            position: 'absolute',
                            top: 'calc(24px + env(safe-area-inset-top))',
                            right: isModal ? 'calc(50px + env(safe-area-inset-right))' : 'calc(24px + env(safe-area-inset-right))',
                            padding: '0.6rem 1.25rem',
                            borderRadius: '8px',
                            border: '1px solid rgba(255,255,255,0.2)',
                            background: isExportingVideo ? '#EF4444' : 'rgba(0,0,0,0.4)',
                            color: 'white',
                            fontWeight: '600',
                            cursor: isExportingVideo ? 'not-allowed' : 'pointer',
                            backdropFilter: 'blur(20px)',
                            zIndex: 1000,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            fontSize: '0.9rem',
                            transition: 'all 0.2s',
                            marginRight: isModal ? '30px' : '60px'
                        }}
                    >
                        {isExportingVideo ? (
                            <>
                                <div style={{ width: 14, height: 14, border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                                {analysisStep.text || 'Generating Video…'}
                            </>
                        ) : (
                            <>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                    <polyline points="7 10 12 15 17 10"></polyline>
                                    <line x1="12" y1="15" x2="12" y2="3"></line>
                                </svg>
                                Export Video
                            </>
                        )}
                    </motion.button>
                </>
            )}

            {/* Empty State */}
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
                        zIndex: 50,
                        paddingTop: 'env(safe-area-inset-top)',
                        paddingBottom: 'env(safe-area-inset-bottom)',
                        paddingLeft: 'env(safe-area-inset-left)',
                        paddingRight: 'env(safe-area-inset-right)',
                    }}
                >
                    <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📷</div>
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
                whileHover={{ scale: 1.08, background: 'rgba(255,255,255,0.12)' }}
                whileTap={{ scale: 0.92 }}
                style={{
                    position: 'absolute',
                    top: 'calc(24px + env(safe-area-inset-top))',
                    left: 'calc(24px + env(safe-area-inset-left))',
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    border: '1px solid rgba(255,255,255,0.08)',
                    background: 'rgba(0,0,0,0.4)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                    color: 'rgba(255,255,255,0.6)',
                    fontSize: '1.2rem',
                    zIndex: 1000,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.25s ease',
                }}
                title="Close"
            >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M1 1L13 13M13 1L1 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
            </motion.button>

            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
};

export default CinematicManager;
