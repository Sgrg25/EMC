// ========================================
// DESIGN TOKENS
// ========================================
export const TOKENS = {
    colors: {
        black: '#0a0a0a',
        dark: '#121210',
        surface: '#1a1814',
        surfaceElevated: '#242018',
        gold: '#f5e6d3',
        goldMuted: '#d4c4b0',
        champagne: '#a89580',
        bronze: '#8a7560',
        sepia: '#6a5540',
        umber: '#4a3f30',
        shadow: '#2a2520',
    },
    gradients: {
        dark: 'linear-gradient(135deg, #0a0a0a 0%, #1a1410 50%, #0d0d0d 100%)',
        gold: 'linear-gradient(135deg, #f5e6d3 0%, #d4c4b0 100%)',
        glow: 'radial-gradient(ellipse at center, rgba(245, 230, 211, 0.08) 0%, transparent 70%)',
    },
    fonts: {
        display: "'Cinzel', serif",
        body: "'Inter', system-ui, sans-serif",
    },
    transitions: {
        cinematic: [0.43, 0.13, 0.23, 0.96],
    }
};

// ========================================
// MOOD PRESETS
// ========================================
export const MOOD_PRESETS = {
    cinematic: {
        name: 'Cinematic',
        icon: '🎬',
        description: 'Teal & orange film look',
        filmGrain: 0.08,
        vignette: 0.5,
        letterbox: 60,
        contrast: 1.1,
        saturation: 1.15,
        accentColor: '#f5a44c'
    },
    dreamy: {
        name: 'Dreamy',
        icon: '✨',
        description: 'Soft ethereal glow',
        filmGrain: 0.03,
        vignette: 0.3,
        letterbox: 0,
        contrast: 0.95,
        saturation: 1.05,
        blur: 0.3,
        accentColor: '#e8c4f5'
    },
    nostalgic: {
        name: 'Nostalgic',
        icon: '📷',
        description: 'Vintage memory feel',
        filmGrain: 0.15,
        vignette: 0.7,
        letterbox: 40,
        contrast: 1.05,
        saturation: 0.8,
        accentColor: '#d4a574'
    },
    vibrant: {
        name: 'Vibrant',
        icon: '🌈',
        description: 'Rich saturated colors',
        filmGrain: 0.02,
        vignette: 0.2,
        letterbox: 0,
        contrast: 1.2,
        saturation: 1.4,
        accentColor: '#ff6b6b'
    },
    minimal: {
        name: 'Minimal',
        icon: '◻️',
        description: 'Clean modern aesthetic',
        filmGrain: 0,
        vignette: 0.15,
        letterbox: 80,
        contrast: 1.15,
        saturation: 0.9,
        accentColor: '#ffffff'
    },
    dramatic: {
        name: 'Dramatic',
        icon: '🌙',
        description: 'High contrast shadows',
        filmGrain: 0.1,
        vignette: 0.8,
        letterbox: 50,
        contrast: 1.3,
        saturation: 1.1,
        accentColor: '#4a90d4'
    }
};

export const DEFAULT_MUSIC_TRACKS = [
    { name: 'Emotional Piano', url: 'https://cdn.pixabay.com/audio/2022/05/27/audio_1808fbf07a.mp3' },
    { name: 'Cinematic Strings', url: 'https://cdn.pixabay.com/audio/2022/03/10/audio_4db9e0bb94.mp3' },
    { name: 'Nostalgic Memories', url: 'https://cdn.pixabay.com/audio/2023/02/28/audio_550d815fa5.mp3' }
];
