import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TOKENS, MOOD_PRESETS, DEFAULT_MUSIC_TRACKS } from './constants';
import PhotoPlayer from './components/PhotoPlayer';

// ========================================
// PHASE 1: VISUAL WEIGHT ANALYZER
// ========================================
class VisualWeightAnalyzer {
  static analyze(imageElement) {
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
  }
}

// ========================================
// FILM GRAIN COMPONENT
// ========================================
const FilmGrain = ({ opacity = 0.05 }) => (
  <div style={{
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    zIndex: 100,
    opacity,
    mixBlendMode: 'overlay',
    background: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 512 512\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")',
    animation: 'grain 0.5s steps(10) infinite'
  }} />
);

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
// GLASS CARD COMPONENT
// ========================================
const GlassCard = ({ children, style, hover = true, ...props }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      onMouseEnter={() => hover && setIsHovered(true)}
      onMouseLeave={() => hover && setIsHovered(false)}
      animate={{
        borderColor: isHovered ? TOKENS.colors.bronze : TOKENS.colors.umber,
        background: isHovered ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)',
      }}
      style={{
        borderRadius: 16,
        border: `1px solid ${TOKENS.colors.umber}`,
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        ...style,
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
};

// ========================================
// MOOD CARD COMPONENT
// ========================================
const MoodCard = ({ moodKey, mood, isSelected, onSelect }) => (
  <motion.button
    onClick={() => onSelect(moodKey)}
    whileHover={{ scale: 1.05, y: -4 }}
    whileTap={{ scale: 0.98 }}
    animate={{
      borderColor: isSelected ? mood.accentColor : TOKENS.colors.umber,
      boxShadow: isSelected ? `0 8px 32px ${mood.accentColor}30` : 'none',
    }}
    style={{
      padding: '1rem 1.25rem',
      borderRadius: 12,
      border: '2px solid',
      background: isSelected ? `${mood.accentColor}15` : 'rgba(255,255,255,0.03)',
      backdropFilter: 'blur(12px)',
      cursor: 'pointer',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '0.5rem',
      minWidth: 100,
      transition: 'all 0.3s ease',
    }}
  >
    <span style={{ fontSize: '1.5rem' }}>{mood.icon}</span>
    <span style={{
      fontSize: '0.85rem',
      fontWeight: 500,
      color: isSelected ? mood.accentColor : TOKENS.colors.goldMuted,
      fontFamily: TOKENS.fonts.body,
    }}>
      {mood.name}
    </span>
  </motion.button>
);

// ========================================
// DROPZONE COMPONENT
// ========================================
const Dropzone = ({ onUpload, count, type = 'photo' }) => {
  const [isDragging, setIsDragging] = useState(false);
  const isPhoto = type === 'photo';

  return (
    <motion.label
      onDragEnter={() => setIsDragging(true)}
      onDragLeave={() => setIsDragging(false)}
      onDrop={() => setIsDragging(false)}
      animate={{
        borderColor: isDragging ? TOKENS.colors.gold : TOKENS.colors.umber,
        background: isDragging ? 'rgba(245,230,211,0.08)' : 'rgba(255,255,255,0.02)',
        scale: isDragging ? 1.02 : 1,
      }}
      whileHover={{ borderColor: TOKENS.colors.bronze }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isPhoto ? '2.5rem 2rem' : '1.5rem',
        borderRadius: 16,
        border: '2px dashed',
        cursor: 'pointer',
        textAlign: 'center',
        backdropFilter: 'blur(12px)',
      }}
    >
      <input
        type="file"
        multiple={isPhoto}
        accept={isPhoto ? 'image/*' : 'audio/*'}
        onChange={onUpload}
        style={{ display: 'none' }}
      />
      <motion.div
        animate={{ y: isDragging ? -5 : 0 }}
        style={{ fontSize: isPhoto ? '3rem' : '2rem', marginBottom: '0.75rem' }}
      >
        {isPhoto ? '📸' : '🎵'}
      </motion.div>
      <div style={{
        fontSize: isPhoto ? '1.1rem' : '1rem',
        color: TOKENS.colors.goldMuted,
        fontFamily: TOKENS.fonts.body,
        marginBottom: '0.25rem',
      }}>
        {isPhoto ? 'Drop Your Photos Here' : 'Add Music (Optional)'}
      </div>
      <div style={{
        fontSize: '0.85rem',
        color: TOKENS.colors.bronze,
        fontFamily: TOKENS.fonts.body,
      }}>
        {isPhoto
          ? (count > 0 ? `${count} photos ready` : 'or click to browse')
          : 'We\'ll choose a soundtrack for you'
        }
      </div>
    </motion.label>
  );
};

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
// MAIN COMPONENT
// ========================================
const CinematicMemoriesComplete = () => {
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

  const audioRef = useRef(null);
  const progressIntervalRef = useRef(null);

  const mood = MOOD_PRESETS[selectedMood];

  // Handle photo upload
  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files);
    const imageFiles = files.filter(f => f.type.startsWith('image/'));

    const loadedPhotos = await Promise.all(
      imageFiles.map(file => new Promise((resolve) => {
        const reader = new FileReader();
        const img = new Image();
        reader.onload = (e) => {
          img.onload = () => resolve({ url: e.target.result, file, imageElement: img });
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      }))
    );

    setPhotos(prev => [...prev, ...loadedPhotos]);
  };

  // Handle music upload
  const handleMusicUpload = (e) => {
    const file = e.target.files[0];
    if (file?.type.startsWith('audio/')) {
      setMusic({ url: URL.createObjectURL(file), name: file.name, isCustom: true });
    }
  };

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
      .filter(p => !p.quality.isScreenshot && p.quality.score >= 20)
      .sort((a, b) => b.score - a.score);

    const topN = Math.min(50, filtered.length);
    let curated = filtered.slice(0, topN);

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
    const x = e.clientX - rect.left;
    const percent = x / rect.width;

    if (audioRef.current && music) {
      audioRef.current.currentTime = percent * audioRef.current.duration;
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
    if (targetSlide !== -1) {
      setCurrentIndex(targetSlide);
    }
  };

  const reset = () => {
    setPhotos([]);
    setProcessedPhotos([]);
    setMusic(null);
    setIsPlaying(false);
    setIsAnalyzing(false);
    setCurrentIndex(0);
    setProgress(0);
    setTimeline([]);
    startTimeRef.current = null;
    setMemoryStarted(false);
  };

  // Track if we've started a memory (to keep player visible when paused)
  const [memoryStarted, setMemoryStarted] = useState(false);

  // Update memoryStarted when we start playing
  useEffect(() => {
    if (isPlaying && processedPhotos.length > 0) {
      setMemoryStarted(true);
    }
  }, [isPlaying, processedPhotos.length]);

  const showUploader = !memoryStarted && !isAnalyzing;
  const showPlayer = memoryStarted && processedPhotos.length > 0;

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      <AmbientBackground mood={mood} />
      <FilmGrain opacity={mood?.filmGrain || 0.05} />

      {music && (
        <audio ref={audioRef} src={music.url} onEnded={handleAudioEnd} preload="auto" />
      )}

      <AnimatePresence mode="wait">
        {/* UPLOAD INTERFACE */}
        {showUploader && (
          <motion.div
            key="uploader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2rem',
              zIndex: 10,
            }}
          >
            <motion.h1
              initial={{ y: -40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.8, ease: 'easeOut' }}
              style={{
                fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
                fontWeight: 300,
                fontFamily: TOKENS.fonts.display,
                color: TOKENS.colors.gold,
                letterSpacing: '0.08em',
                marginBottom: '0.5rem',
                textShadow: '0 4px 30px rgba(245,230,211,0.2)',
              }}
            >
              Cinematic Memories
            </motion.h1>

            <motion.p
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.8 }}
              style={{
                fontSize: '1.1rem',
                color: TOKENS.colors.champagne,
                fontFamily: TOKENS.fonts.body,
                fontWeight: 300,
                marginBottom: '2.5rem',
              }}
            >
              AI-powered photo choreography synchronized to music
            </motion.p>

            {/* Mood Selector */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.8 }}
              style={{
                display: 'flex',
                gap: '0.75rem',
                marginBottom: '2.5rem',
                flexWrap: 'wrap',
                justifyContent: 'center',
                maxWidth: 700,
              }}
            >
              {Object.entries(MOOD_PRESETS).map(([key, m]) => (
                <MoodCard
                  key={key}
                  moodKey={key}
                  mood={m}
                  isSelected={selectedMood === key}
                  onSelect={setSelectedMood}
                />
              ))}
            </motion.div>

            {/* Upload Area */}
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                width: '100%',
                maxWidth: 480,
              }}
            >
              <Dropzone onUpload={handlePhotoUpload} count={photos.length} type="photo" />
              <Dropzone onUpload={handleMusicUpload} count={0} type="music" />

              {photos.length > 0 && (
                <motion.button
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileHover={{ scale: 1.03, boxShadow: '0 8px 40px rgba(245,230,211,0.25)' }}
                  whileTap={{ scale: 0.98 }}
                  onClick={generateMemory}
                  style={{
                    padding: '1.25rem 2.5rem',
                    fontSize: '1.1rem',
                    fontFamily: TOKENS.fonts.body,
                    fontWeight: 600,
                    color: TOKENS.colors.black,
                    background: TOKENS.gradients.gold,
                    border: 'none',
                    borderRadius: 12,
                    cursor: 'pointer',
                    letterSpacing: '0.05em',
                    marginTop: '0.5rem',
                  }}
                >
                  Create Memory ✨
                </motion.button>
              )}
            </motion.div>
          </motion.div>
        )}

        {/* ANALYZING INTERFACE */}
        {isAnalyzing && (
          <motion.div
            key="analyzing"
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
              zIndex: 20,
              background: 'rgba(10, 10, 10, 0.95)',
              backdropFilter: 'blur(30px)',
            }}
          >
            <div style={{ position: 'relative', marginBottom: '2rem' }}>
              <CircularProgress progress={analysisStep.progress} size={140} />
              <motion.div
                animate={{ scale: [1, 1.1, 1], opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 2, repeat: Infinity }}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  fontSize: '2.5rem',
                }}
              >
                ✨
              </motion.div>
            </div>

            <motion.p
              key={analysisStep.text}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                fontSize: '1.2rem',
                color: TOKENS.colors.gold,
                fontFamily: TOKENS.fonts.body,
              }}
            >
              {analysisStep.text}
            </motion.p>

            <p style={{
              fontSize: '0.9rem',
              color: TOKENS.colors.bronze,
              marginTop: '0.5rem',
              fontFamily: TOKENS.fonts.body,
            }}>
              {photos.length} photos • {mood.name} mood
            </p>
          </motion.div>
        )}

        {/* PLAYER INTERFACE */}
        {showPlayer && (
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
    </div>
  );
};

export default CinematicMemoriesComplete;