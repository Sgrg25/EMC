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
// GLOBAL EXPORT STATE (Tracks uploads across unmounts)
// ========================================
const globalExportTasks = new Map();

// ========================================
// MAIN MANAGER COMPONENT
// ========================================

const CinematicManager = ({ initialPhotos = [], onClose, mode = 'full', eventName, eventId, userId }) => {
    const API_URL = import.meta.env.VITE_API_URL || 'https://events.digitalnexusai.com/api';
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
    // S3-backed export states
    const [videoStatus, setVideoStatus] = useState('idle'); // 'idle'|'checking'|'compiling'|'uploading'|'ready'|'error'
    const [compileProgress, setCompileProgress] = useState(0);
    const [downloadUrl, setDownloadUrl] = useState(null);
    const [isPortrait, setIsPortrait] = useState(window.innerHeight > window.innerWidth);

    const playerRef = useRef(null);
    const isCompilingRef = useRef(false); // prevents duplicate compile runs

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

    // On mount: check S3 to see if the video was already compiled previously
    useEffect(() => {
        if (!eventId || !userId) return;
        
        const taskKey = `${eventId}_${userId}`;
        const activeTask = globalExportTasks.get(taskKey);

        // If currently compiling or recently finished in memory, pick up state!
        if (activeTask && ['compiling', 'uploading', 'ready'].includes(activeTask.status)) {
            setVideoStatus(activeTask.status);
            setCompileProgress(activeTask.progress);
            if (activeTask.url) setDownloadUrl(activeTask.url);

            // Continuously sync if it's still running
            if (activeTask.status !== 'ready' && activeTask.status !== 'error') {
                const interval = setInterval(() => {
                    const t = globalExportTasks.get(taskKey);
                    if (t) {
                        setVideoStatus(t.status);
                        setCompileProgress(t.progress);
                        if (t.url) setDownloadUrl(t.url);
                        if (t.status === 'ready' || t.status === 'error') clearInterval(interval);
                    }
                }, 1000);
                return () => clearInterval(interval);
            }
            return;
        }

        // Otherwise check backend for pre-existing S3 upload
        setVideoStatus('checking');
        fetch(`${API_URL}/cinematic/status?event_id=${encodeURIComponent(eventId)}&user_id=${encodeURIComponent(userId)}`)
            .then(r => r.json())
            .then(data => {
                if (data.exists && data.download_url) {
                    setDownloadUrl(data.download_url);
                    setVideoStatus('ready');
                } else {
                    setVideoStatus('idle');
                }
            })
            .catch(() => setVideoStatus('idle'));
    }, [eventId, userId]); // eslint-disable-line react-hooks/exhaustive-deps


    // Auto-compile in background as soon as playback begins
    useEffect(() => {
        if (isPlaying && videoStatus === 'idle' && processedPhotos.length > 0) {
            compileAndUpload();
        }
    }, [isPlaying, videoStatus, processedPhotos.length]); // eslint-disable-line react-hooks/exhaustive-deps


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
    // ========================================
    // BACKGROUND COMPILE + S3 UPLOAD
    // ========================================
    const compileAndUpload = useCallback(async () => {
        if (isCompilingRef.current) return;
        if (!processedPhotos.length) return;

        isCompilingRef.current = true;

        const isMobile = window.innerWidth < 768 || /Mobi|Android/i.test(navigator.userAgent);
        const FPS     = isMobile ? 24   : 30;
        const WIDTH   = isMobile ? 960  : 1920;
        const HEIGHT  = isMobile ? 540  : 1080;
        const BITRATE = isMobile ? 5_000_000 : 15_000_000;
        const CODEC   = isMobile ? 'avc1.4d0029' : 'avc1.640034';
        const totalFrames = Math.floor(totalDuration * FPS);
        // FPS-aware title overlay frame constants
        const TITLE_FRAMES     = 6 * FPS;
        const FADE_IN_F        = Math.round(1.5 * FPS);
        const FADE_OUT_START   = Math.round(4.0 * FPS);
        const FADE_OUT_DUR     = Math.round(1.3 * FPS);
        const LINE_FULL_F      = Math.round(2.0 * FPS);

        let exportBlobUrls = [];

        // Track state locally + globally so it survives unmounts
        const tKey = `${eventId}_${userId}`;
        const syncStatus = (status, url = null) => {
            setVideoStatus(status);
            if (url) setDownloadUrl(url);
            if (eventId && userId) {
                const t = globalExportTasks.get(tKey) || {};
                globalExportTasks.set(tKey, { ...t, status, url: url || t.url });
            }
        };
        const syncProgress = (prog) => {
            setCompileProgress(prog);
            if (eventId && userId) {
                const t = globalExportTasks.get(tKey) || {};
                globalExportTasks.set(tKey, { ...t, progress: prog });
            }
        };

        try {
            syncStatus('compiling');
            syncProgress(0);

            // ── Step 1: Get presigned S3 upload URL (if eventId + userId available) ──

            let uploadUrl = null;
            if (eventId && userId) {
                try {
                    const res = await fetch(`${API_URL}/cinematic/presigned-upload`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ event_id: String(eventId), user_id: String(userId) }),
                    });
                    if (res.ok) uploadUrl = (await res.json()).upload_url;
                } catch (e) {
                    console.warn('CinematicManager: could not get presigned upload URL:', e);
                }
            }

            // ── Step 2: Canvas setup ──────────────────────────────────────────────
            const canvas = document.createElement('canvas');
            canvas.width  = WIDTH;
            canvas.height = HEIGHT;
            const ctx = canvas.getContext('2d', { alpha: false });

            const drawSlide = (slide, frameInSlide, durationInFrames) => {
                if (slide.type === 'split') {
                    drawKenBurnsOnCtx(ctx, slide.photos[0], frameInSlide, durationInFrames, { x: 0,         y: 0, w: WIDTH / 2, h: HEIGHT });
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
                // Title overlay — first 6 seconds (FPS-aware)
                if (f < TITLE_FRAMES) {
                    const fadeIn  = Math.min(1, f / FADE_IN_F);
                    const fadeOut = f > FADE_OUT_START ? Math.max(0, 1 - (f - FADE_OUT_START) / FADE_OUT_DUR) : 1;
                    ctx.save();
                    ctx.globalAlpha  = fadeIn * fadeOut;
                    ctx.fillStyle    = 'white';
                    ctx.textAlign    = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.font         = `400 ${Math.round(HEIGHT * 0.067)}px Georgia, serif`;
                    ctx.fillText((eventName || 'Cinematic Memory').toUpperCase(), WIDTH / 2, HEIGHT / 2);
                    const lineW = 100 * Math.min(1, f / LINE_FULL_F);
                    ctx.fillRect(WIDTH / 2 - lineW / 2, HEIGHT / 2 + Math.round(HEIGHT * 0.054), lineW, 2);
                    ctx.globalAlpha = 1;
                    ctx.restore();
                }
            };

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

            const hasWebCodecs = typeof VideoEncoder !== 'undefined' && typeof AudioEncoder !== 'undefined';
            let resultBlob = null;

            if (hasWebCodecs) {
                // ════════════════════════════════════════════════════════════
                // PATH A — WebCodecs + mp4-muxer → .mp4  (Chrome / Safari 16.4+)
                // ════════════════════════════════════════════════════════════

                // 1. Fetch audio ──────────────────────────────────────────────
                let audioBuffer = null;
                const musicUrl = musicRef.current?.url;
                if (musicUrl) {
                    try {
                        const proxies = [
                            musicUrl,
                            `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(musicUrl)}`,
                        ];
                        let resp = null;
                        for (const p of proxies) {
                            try { const r = await fetch(p); if (r.ok) { resp = r; break; } } catch (_) {}
                        }
                        if (resp?.ok) {
                            const rawBuf = await resp.arrayBuffer();
                            const aCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 44100 });
                            try { audioBuffer = await aCtx.decodeAudioData(rawBuf); } catch (_) {}
                            finally { aCtx.close(); }
                        }
                    } catch (_) {}
                }

                // 2. Fetch clean images via CORS proxy ───────────────────────
                const fetchCleanImage = async (url) => {
                    if (!url.startsWith('http') || url.includes(window.location.hostname) || url.startsWith('data:')) return null;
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
                                    try { await img.decode(); } catch (_) {}
                                    (img.naturalWidth <= 10 || img.naturalHeight <= 10) ? rej(new Error('degenerate')) : res(img);
                                };
                                img.onerror = () => rej(new Error('img failed'));
                                img.src = objectUrl;
                            });
                            return cleanImg;
                        } catch (_) { /* try next proxy */ }
                    }
                    return undefined; // all proxies failed — skip photo
                };

                // Chunked fetch: 3 slides at a time on mobile, all at once on desktop
                const CHUNK = isMobile ? 3 : processedPhotos.length;
                const exportSlides = [];
                for (let i = 0; i < processedPhotos.length; i += CHUNK) {
                    const results = await Promise.all(
                        processedPhotos.slice(i, i + CHUNK).map(async slide => ({
                            ...slide,
                            photos: await Promise.all(
                                slide.photos.map(async photo => {
                                    const clean = await fetchCleanImage(photo.url);
                                    if (clean === undefined) return null;
                                    return { ...photo, imageElement: clean ?? photo.imageElement };
                                })
                            ),
                        }))
                    );
                    exportSlides.push(...results);
                    syncProgress(Math.round((i / processedPhotos.length) * 15)); // 0-15% for image fetch
                }


                if (!exportSlides.some(s => s.photos.some(p => p !== null))) {
                    throw new Error('All CORS proxy fetches failed. Cannot compile video.');
                }

                // 3. Muxer ───────────────────────────────────────────────────
                const hasAudio = audioBuffer !== null;
                const target   = new ArrayBufferTarget();
                const muxer    = new Muxer({
                    target,
                    video: { codec: 'avc', width: WIDTH, height: HEIGHT },
                    ...(hasAudio && { audio: { codec: 'aac', sampleRate: audioBuffer.sampleRate, numberOfChannels: audioBuffer.numberOfChannels } }),
                    fastStart: 'in-memory',
                });

                // 4. VideoEncoder ────────────────────────────────────────────
                const videoEncoder = new VideoEncoder({
                    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
                    error:  (e) => { throw new Error('VideoEncoder: ' + e.message); },
                });
                videoEncoder.configure({ codec: CODEC, width: WIDTH, height: HEIGHT, bitrate: BITRATE, framerate: FPS, avc: { format: 'annexb' } });

                // 5. AudioEncoder + frames ──────────────────────────────────
                if (hasAudio) {
                    const audioEncoder = new AudioEncoder({
                        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
                        error:  (e) => console.warn('AudioEncoder:', e.message),
                    });
                    audioEncoder.configure({ codec: 'mp4a.40.2', sampleRate: audioBuffer.sampleRate, numberOfChannels: audioBuffer.numberOfChannels, bitrate: 128_000 });

                    const ACHUNK = 1024, sr = audioBuffer.sampleRate, ch = audioBuffer.numberOfChannels;
                    const totalAudioSamples = Math.floor(totalDuration * sr);
                    const channels = Array.from({ length: ch }, (_, i) => audioBuffer.getChannelData(i));
                    for (let offset = 0; offset < totalAudioSamples; offset += ACHUNK) {
                        const count  = Math.min(ACHUNK, totalAudioSamples - offset);
                        const planar = new Float32Array(count * ch);
                        for (let c = 0; c < ch; c++) {
                            const src = channels[c];
                            for (let ii = 0; ii < count; ii++) planar[c * count + ii] = src[(offset + ii) % src.length] * 0.5;
                        }
                        audioEncoder.encode(new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: count, numberOfChannels: ch, timestamp: Math.round((offset / sr) * 1_000_000), data: planar }));
                    }
                    await audioEncoder.flush();
                }

                // 6. Video render loop with backpressure ─────────────────────
                for (let f = 0; f < totalFrames; f++) {
                    // Backpressure: spin until encoder queue drains
                    while (videoEncoder.encodeQueueSize > 5) {
                        await new Promise(r => setTimeout(r, 10));
                    }
                    // Yield to browser every 30 frames and update progress
                    if (f % 30 === 0) {
                        syncProgress(Math.round(15 + (f / totalFrames) * 83)); // 15-98%
                        await new Promise(r => setTimeout(r, 0));
                    }


                    ctx.fillStyle = '#050505';
                    ctx.fillRect(0, 0, WIDTH, HEIGHT);
                    const { slide, frameInSlide, durationInFrames } = getActiveSlide(f, exportSlides);
                    const drawable = { ...slide, photos: slide.photos.filter(p => p !== null) };
                    if (drawable.photos.length > 0) drawSlide(drawable, frameInSlide, durationInFrames);
                    drawOverlays(f);

                    const vf = new VideoFrame(canvas, {
                        timestamp: Math.round((f / FPS) * 1_000_000),
                        duration:  Math.round((1 / FPS)  * 1_000_000),
                    });
                    videoEncoder.encode(vf, { keyFrame: f % (FPS * 2) === 0 });
                    vf.close();
                }

                await videoEncoder.flush();
                muxer.finalize();
                syncProgress(99);
                resultBlob = new Blob([target.buffer], { type: 'video/mp4' });


            } else {
                // ════════════════════════════════════════════════════════════
                // PATH B — MediaRecorder WebM fallback (Firefox)
                // Note: PATH B doesn't upload to S3 — falls back to local download
                // ════════════════════════════════════════════════════════════
                const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
                    ? 'video/webm;codecs=vp9' : 'video/webm;codecs=vp8';
                const stream   = canvas.captureStream(FPS);
                const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: BITRATE });
                const chunks   = [];
                recorder.ondataavailable = e => e.data?.size > 0 && chunks.push(e.data);

                resultBlob = await new Promise((resolve, reject) => {
                    recorder.onstop  = () => resolve(new Blob(chunks, { type: mimeType }));
                    recorder.onerror = e  => reject(e.error);
                    recorder.start();
                    (async () => {
                        for (let f = 0; f < totalFrames; f++) {
                            if (f % 15 === 0) {
                                syncProgress(Math.round((f / totalFrames) * 98));
                                await new Promise(r => setTimeout(r, 0));
                            }

                            ctx.fillStyle = '#050505';
                            ctx.fillRect(0, 0, WIDTH, HEIGHT);
                            const { slide, frameInSlide, durationInFrames } = getActiveSlide(f);
                            const drawable = { ...slide, photos: slide.photos.filter(p => p !== null) };
                            if (drawable.photos.length > 0) drawSlide(drawable, frameInSlide, durationInFrames);
                            drawOverlays(f);
                            await new Promise(r => setTimeout(r, 1000 / FPS));
                        }
                        recorder.stop();
                    })().catch(reject);
                });
                uploadUrl = null; // WebM doesn't go to S3
            }

            if (!resultBlob) throw new Error('Encoding produced no output.');

            // ── Step 3: Upload MP4 to S3 (WebCodecs path only) ───────────────
            if (uploadUrl && resultBlob.type === 'video/mp4') {
                syncStatus('uploading');
                const uploadRes = await fetch(uploadUrl, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'video/mp4' },
                    body: resultBlob,
                });
                
                if (!uploadRes.ok) {
                    throw new Error(`S3 upload HTTP error: ${uploadRes.status}`);
                }
                
                // Get a fresh presigned download URL
                try {
                    const dlRes = await fetch(
                        `${API_URL}/cinematic/presigned-download?event_id=${encodeURIComponent(eventId)}&user_id=${encodeURIComponent(userId)}`
                    );
                    if (dlRes.ok) {
                        syncStatus('ready', (await dlRes.json()).download_url);
                    } else {
                        syncStatus('ready', URL.createObjectURL(resultBlob)); // fallback
                    }
                } catch (_) {
                    syncStatus('ready', URL.createObjectURL(resultBlob)); // fallback
                }
            } else {
                // No S3 upload (no eventId/userId, or WebM) — use local blob URL
                syncStatus('ready', URL.createObjectURL(resultBlob));
            }

            syncProgress(100);

        } catch (err) {
            console.error('CinematicManager compileAndUpload failed:', err);
            syncStatus('error');
        } finally {

            exportBlobUrls.forEach(u => URL.revokeObjectURL(u));
            isCompilingRef.current = false;
        }
    }, [processedPhotos, totalDuration, timeline, eventName, eventId, userId]); // eslint-disable-line react-hooks/exhaustive-deps

    const isModal = mode === 'modal';

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            background: TOKENS.colors.black,
            color: TOKENS.colors.gold,
            fontFamily: TOKENS.fonts.body,
            zIndex: 2000,
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column'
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
                            maxWidth: '100%',
                            maxHeight: '100%',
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
                        onClick={() => {
                            if (videoStatus === 'ready' && downloadUrl) {
                                const a = document.createElement('a');
                                a.href = downloadUrl;
                                a.download = `Cinematic_Memory_${Date.now()}.mp4`;
                                document.body.appendChild(a);
                                a.click();
                                document.body.removeChild(a);
                            } else if (videoStatus === 'error') {
                                isCompilingRef.current = false;
                                setVideoStatus('idle');
                                setTimeout(compileAndUpload, 100);
                            }
                        }}
                        disabled={['compiling', 'uploading', 'checking'].includes(videoStatus) || videoStatus === 'idle'}
                        whileHover={{ scale: videoStatus === 'ready' ? 1.05 : 1 }}
                        whileTap={{ scale: videoStatus === 'ready' ? 0.95 : 1 }}
                        style={{
                            position: 'absolute',
                            top: 'calc(24px + env(safe-area-inset-top))',
                            right: isModal ? 'calc(50px + env(safe-area-inset-right))' : 'calc(24px + env(safe-area-inset-right))',
                            padding: '0.6rem 1.25rem',
                            borderRadius: '8px',
                            border: `1px solid ${videoStatus === 'ready' ? 'rgba(232,213,181,0.5)' : 'rgba(255,255,255,0.2)'}`,
                            background: videoStatus === 'ready'
                                ? 'linear-gradient(135deg, rgba(232,213,181,0.15), rgba(232,213,181,0.05))'
                                : videoStatus === 'error' ? '#EF4444'
                                : 'rgba(0,0,0,0.4)',
                            color: videoStatus === 'ready' ? '#e8d5b5' : 'white',
                            fontWeight: '600',
                            cursor: (videoStatus === 'ready' || videoStatus === 'error') ? 'pointer' : 'not-allowed',
                            backdropFilter: 'blur(20px)',
                            WebkitBackdropFilter: 'blur(20px)',
                            zIndex: 1000,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            fontSize: '0.85rem',
                            transition: 'all 0.25s',
                            marginRight: isModal ? '30px' : '60px',
                            whiteSpace: 'nowrap',
                            minWidth: '140px',
                            justifyContent: 'center',
                        }}
                    >
                        {(videoStatus === 'compiling' || videoStatus === 'uploading' || videoStatus === 'checking') && (
                            <>
                                <div style={{ width: 13, height: 13, border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', flexShrink: 0 }} />
                                {videoStatus === 'checking'  ? 'Checking…'
                                 : videoStatus === 'uploading' ? 'Uploading…'
                                 : `Compiling ${compileProgress}%`}
                            </>
                        )}
                        {videoStatus === 'ready' && (
                            <>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                                    <polyline points="7 10 12 15 17 10"/>
                                    <line x1="12" y1="15" x2="12" y2="3"/>
                                </svg>
                                Download Ready
                            </>
                        )}
                        {videoStatus === 'error' && '↺ Retry Export'}
                        {videoStatus === 'idle' && (
                            <>
                                <div style={{ width: 12, height: 12, border: '2px solid rgba(255,255,255,0.3)', borderRadius: '50%', flexShrink: 0 }} />
                                Preparing…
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
                    right: 'calc(24px + env(safe-area-inset-right))',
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
