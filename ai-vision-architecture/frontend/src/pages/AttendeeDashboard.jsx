import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getClusterFaces, updateClusterName, getPhotoUrl, getAttendeeDetails } from '../utils/photoClusteringApi';
import { attendeeAPI } from '../services/api';
import '../components/photoClustering/ui/ClusterViewer.css';
import CinematicManager from '../components/photoClustering/ui/cinematic/CinematicManager';
import CollageManager from '../components/photoClustering/ui/collage/CollageManager';
import FlipbookManager from '../components/photoClustering/ui/flipbook/FlipbookManager';
import { LogOut, Edit2, Check, X, Sparkles, Image as ImageIcon, Camera, Download, Loader2, Play, Home, ChevronRight, User, Layout, ChevronLeft, Upload, BookOpen } from 'lucide-react';
import '../landing.css';
import AILoader from '../components/ui/AILoader';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { useToast } from '../context/ToastContext';

// --- Shared Components (Mature SaaS) ---

const StandardCard = ({ children, style = {} }) => (
    <div style={{
        background: 'white',
        border: '1px solid #E2E8F0',
        borderRadius: '16px',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
        overflow: 'hidden',
        ...style
    }}>
        {children}
    </div>
);

const AttendeeDashboard = () => {
    const { clusterId } = useParams();
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [faces, setFaces] = useState([]);
    const [cluster, setCluster] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [page, setPage] = useState(0);
    const [totalFaces, setTotalFaces] = useState(0);
    const [isEditing, setIsEditing] = useState(false);
    const [newName, setNewName] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [selectedFace, setSelectedFace] = useState(null);
    const [showMemories, setShowMemories] = useState(false);
    const [showCollage, setShowCollage] = useState(false);
    const [showFlipbook, setShowFlipbook] = useState(false);
    const [allPhotos, setAllPhotos] = useState(null);
    const [isOpeningPremiumView, setIsOpeningPremiumView] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);

    const facesPerPage = 50;
    const apiUrl = import.meta.env.VITE_API_URL || 'https://events.digitalnexusai.com/api';

    const [searchParams] = useSearchParams();
    const eventId = searchParams.get('eventId');

    // Load content
    useEffect(() => {
        async function fetchClusterFaces() {
            if (!clusterId) return;
            setLoading(true);
            setError(null);
            try {
                if (clusterId.startsWith('attendee-')) {
                    const attendeeId = clusterId.replace('attendee-', '');
                    try {
                        const attData = await getAttendeeDetails(attendeeId);

                        if (attData.status === 'success' && attData.attendee) {
                            setCluster({ cluster_name: attData.attendee.name, event_name: attData.attendee.event_name });
                        } else {
                            setCluster({ cluster_name: 'Attendee' });
                        }

                        try {
                            const photoData = await attendeeAPI.getPhotos(attendeeId, eventId);
                            if (photoData.status === 'success') {
                                const formattedFaces = (photoData.faces || []).map(f => ({
                                    ...f,
                                    photo_url: f.photo_url || f.url || f.thumbnail_url || ''
                                }));
                                setFaces(formattedFaces);
                                setTotalFaces(photoData.total || 0);
                                if (photoData.attendee_name) {
                                    setCluster(prev => ({
                                        ...prev,
                                        cluster_name: photoData.attendee_name,
                                        event_name: prev?.event_name || photoData.event_name
                                    }));
                                }
                            }
                        } catch (e) {
                            console.error("Photo fetch error", e);
                        }
                    } catch (e) {
                        console.error("Attendee fetch error", e);
                        setCluster({ cluster_name: 'Attendee' });
                    }
                    setLoading(false);
                    return;
                }


                const idToFetch = parseInt(clusterId);
                const targetId = isNaN(idToFetch) ? clusterId : idToFetch;

                const data = await getClusterFaces(targetId, facesPerPage, page * facesPerPage);
                setFaces(data.faces || []);
                setCluster(data.cluster || {});
                setTotalFaces(data.total || 0);
                if (data.cluster?.cluster_name) setNewName(data.cluster.cluster_name);
            } catch (err) {
                console.error('Portal load error', err);
                setError('Unable to load your photos.');
            } finally {
                setLoading(false);
            }
        }
        fetchClusterFaces();
    }, [clusterId, page, eventId]);

    const handleLogout = () => {
        navigate('/attendee/login');
    };

    const openPremiumView = async (type) => {
        if (allPhotos && allPhotos.length > 0) {
            if (type === 'collage') setShowCollage(true);
            if (type === 'flipbook') setShowFlipbook(true);
            return;
        }

        setIsOpeningPremiumView(true);
        try {
            let fullUrls = [];
            
            // If attendee ID route, we can try to get all from standard getClusterFaces or getPhotos
            if (clusterId.startsWith('attendee-')) {
                const attendeeId = clusterId.replace('attendee-', '');
                const photoData = await attendeeAPI.getPhotos(attendeeId, eventId);
                fullUrls = (photoData.faces || []).map(f => {
                    const url = f.photo_url || f.url || f.thumbnail_url || '';
                    return url.startsWith('http') ? url : getPhotoUrl(url);
                });
            } else {
                const targetId = isNaN(parseInt(clusterId)) ? clusterId : parseInt(clusterId);
                const data = await getClusterFaces(targetId, 1000, 0);
                fullUrls = (data.faces || []).map(f => {
                    const url = f.photo_url || '';
                    return url.startsWith('http') ? url : getPhotoUrl(url);
                });
            }
            
            setAllPhotos(fullUrls);
            if (type === 'collage') setShowCollage(true);
            if (type === 'flipbook') setShowFlipbook(true);
        } catch (err) {
            console.error('Failed to load all photos for view:', err);
            const fallbackUrls = faces.map(f => {
                const url = f.photo_url || '';
                return url.startsWith('http') ? url : getPhotoUrl(url);
            });
            setAllPhotos(fallbackUrls);
            if (type === 'collage') setShowCollage(true);
            if (type === 'flipbook') setShowFlipbook(true);
        } finally {
            setIsOpeningPremiumView(false);
        }
    };

    const saveClusterName = async (e) => {
        e.preventDefault();
        if (!newName.trim() || newName.trim() === cluster.cluster_name) {
            setIsEditing(false);
            return;
        }
        setIsSaving(true);
        try {
            const result = await updateClusterName(clusterId, newName.trim());
            if (result.success) {
                setCluster({ ...cluster, cluster_name: newName.trim() });
                addToast('Profile name updated', 'success');
            }
        } catch (error) {
            addToast('Failed to update name', 'error');
        } finally {
            setIsSaving(false);
            setIsEditing(false);
        }
    };

    const handleNextPhoto = (e) => {
        if (e) e.stopPropagation();
        if (!selectedFace || !faces.length) return;
        const currentIndex = faces.findIndex(f => (f.id || f.photo_id) === (selectedFace.id || selectedFace.photo_id));
        const nextIndex = (currentIndex + 1) % faces.length;
        setSelectedFace(faces[nextIndex]);
    };

    const handlePrevPhoto = (e) => {
        if (e) e.stopPropagation();
        if (!selectedFace || !faces.length) return;
        const currentIndex = faces.findIndex(f => (f.id || f.photo_id) === (selectedFace.id || selectedFace.photo_id));
        const prevIndex = (currentIndex - 1 + faces.length) % faces.length;
        setSelectedFace(faces[prevIndex]);
    };

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!selectedFace) return;
            if (e.key === 'ArrowRight') {
                const currentIndex = faces.findIndex(f => (f.id || f.photo_id) === (selectedFace.id || selectedFace.photo_id));
                setSelectedFace(faces[(currentIndex + 1) % faces.length]);
            }
            if (e.key === 'ArrowLeft') {
                const currentIndex = faces.findIndex(f => (f.id || f.photo_id) === (selectedFace.id || selectedFace.photo_id));
                setSelectedFace(faces[(currentIndex - 1 + faces.length) % faces.length]);
            }
            if (e.key === 'Escape') setSelectedFace(null);
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedFace, faces]);



    const handleDownloadAll = async () => {
        if (isDownloading || faces.length === 0) return;
        setIsDownloading(true);
        addToast('Preparing your download zip...', 'info');

        try {
            const isAttendeeMode = clusterId.startsWith('attendee-');
            const isRealCluster = !isNaN(parseInt(clusterId)) && !isAttendeeMode;

            if (isRealCluster) {
                window.open(`${apiUrl}/clustering/clusters/${clusterId}/download-zip`, '_blank');
            } else if (isAttendeeMode) {
                const photoIds = faces.map(f => f.photo_id).filter(Boolean);
                if (photoIds.length > 0) {
                    const userName = cluster?.cluster_name || 'attendee';
                    const safeName = userName.replace(/[^a-zA-Z0-9]/g, '_');
                    const response = await fetch(`${apiUrl}/attendees/photos/download-zip`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ photo_ids: photoIds, filename: safeName })
                    });
                    if (!response.ok) throw new Error('Failed to generate download');
                    const blob = await response.blob();
                    saveAs(blob, `${safeName}_photos.zip`);
                    addToast('Download started', 'success');
                }
            } else {
                const zip = new JSZip();
                const imgFolder = zip.folder('photos');
                await Promise.all(faces.map(async (face, index) => {
                    try {
                        const path = face.photo_url || '';
                        let url = path.startsWith('http') ? path : getPhotoUrl(path);
                        
                        try {
                            const res = await fetch(url);
                            if (!res.ok) throw new Error('CORS or Network error');
                            const blob = await res.blob();
                            imgFolder.file(`photo_${index + 1}.jpg`, blob);
                        } catch (fetchErr) {
                            console.warn("Retrying download from S3 for CORS issues", path);
                            // If CloudFront fails due to CORS, try S3 directly which often has proper CORS for downloads
                            try {
                                const s3Url = getPhotoUrl(path, true);
                                const res = await fetch(s3Url);
                                if (!res.ok) throw new Error('S3 also failed');
                                const blob = await res.blob();
                                imgFolder.file(`photo_${index + 1}.jpg`, blob);
                            } catch (s3Err) {
                                console.error("Final download failure for", path);
                            }
                        }
                    } catch (e) { }
                }));
                const content = await zip.generateAsync({ type: 'blob' });
                saveAs(content, 'my_photos.zip');
                addToast('Download complete', 'success');
            }
        } catch (error) {
            addToast('Failed to prepare download', 'error');
        } finally {
            setIsDownloading(false);
        }
    };

    if (loading && !faces.length) {
        return (
            <div style={{ minHeight: '80vh', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AILoader active={true} text="RETRIEVING MEMORIES" />
            </div>
        );
    }

    return (
        <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: '#FFFFFF', color: '#1E293B', fontFamily: '"Inter", -apple-system, sans-serif', boxSizing: 'border-box', position: 'relative', overflowX: 'hidden' }}>

            {/* Background elements removed per user request */}

            <header style={{
                position: 'sticky', top: 0, zIndex: 100,
                borderBottom: '1.5px solid #FED7AA',
                background: 'rgba(255,255,255,0.92)',
                backdropFilter: 'blur(12px)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxSizing: 'border-box'
            }}>
                <div style={{
                    width: '100%', maxWidth: '1200px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0 1rem', height: '64px',
                    boxSizing: 'border-box'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <button
                            onClick={() => navigate(-1)}
                            style={{
                                padding: '0.35rem 0.8rem', borderRadius: '100px',
                                backgroundColor: '#F97316', color: 'white', border: 'none',
                                display: 'flex', alignItems: 'center', gap: '4px',
                                boxShadow: '0 4px 10px rgba(249, 115, 22, 0.3)',
                                cursor: 'pointer', fontSize: '0.75rem', fontWeight: '700',
                                whiteSpace: 'nowrap', flexShrink: 0,
                            }}
                        >
                            <ChevronLeft size={14} /> Back
                        </button>
                        <div style={{ borderLeft: '1.5px solid #FED7AA', paddingLeft: '1rem', lineHeight: 1.2 }}>
                            <div style={{ fontSize: '1rem', fontWeight: '900', color: '#1E293B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                {isEditing ? (
                                    <form onSubmit={saveClusterName} style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={e => e.stopPropagation()}>
                                        <input
                                            type="text" value={newName} autoFocus
                                            onChange={e => setNewName(e.target.value)}
                                            style={{ fontSize: '0.95rem', fontWeight: '700', border: 'none', background: 'transparent', color: '#1E293B', borderBottom: '2px solid #f97316', outline: 'none', minWidth: 0, width: '160px' }}
                                        />
                                        <button type="submit" style={{ background: 'none', border: 'none', color: '#16a34a', cursor: 'pointer', padding: '2px', display: 'flex' }}><Check size={16}/></button>
                                        <button type="button" onClick={() => setIsEditing(false)} style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: '2px', display: 'flex' }}><X size={16}/></button>
                                    </form>
                                ) : (
                                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        {cluster?.cluster_name || 'My Photos'}
                                        <button onClick={() => setIsEditing(true)} style={{ background: 'none', border: 'none', color: '#CBD5E1', cursor: 'pointer', padding: 0, display: 'flex' }}><Edit2 size={13}/></button>
                                    </span>
                                )}
                            </div>
                            <div style={{ fontSize: '0.7rem', color: '#F97316', fontWeight: '700', letterSpacing: '0.04em' }}>
                                {totalFaces} photos found
                            </div>
                        </div>
                    </div>

                    {/* Stats pill — hidden on very small screens */}
                    <div className="ad-stats-pill" style={{
                        fontSize: '0.78rem', color: '#EA580C',
                        display: 'flex', alignItems: 'center', gap: '0.6rem',
                        background: '#FFF7ED', padding: '0.5rem 1rem',
                        borderRadius: '100px', border: '1.5px solid #FED7AA',
                        fontWeight: '800', whiteSpace: 'nowrap', flexShrink: 0,
                    }}>
                        <ImageIcon size={16} strokeWidth={2.5} />
                        <span>{totalFaces} PHOTOS</span>
                    </div>
                </div>
            </header>

            <main style={{ flex: 1, maxWidth: '1200px', margin: '0 auto', width: '100%', padding: '1.75rem 1rem', position: 'relative', zIndex: 10, boxSizing: 'border-box' }}>

                {/* ── Intro + Action Bar ── */}
                <div style={{ marginBottom: '2rem' }}>
                    {/* Welcome line */}
                    <div style={{ marginBottom: '1.25rem' }}>
                        <div style={{ fontSize: '0.78rem', color: '#F97316', fontWeight: '800', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                            Personal Collection
                        </div>
                        <h1 className="ad-welcome-title" style={{ fontSize: '1.75rem', fontWeight: '800', color: '#1E293B', margin: 0 }}>
                            Welcome back, {cluster?.cluster_name || 'Guest'} 👋
                        </h1>
                        <p style={{ color: '#64748B', marginTop: '0.35rem', fontSize: '0.9rem' }}>
                            We found <strong style={{ color: '#1E293B' }}>{totalFaces} photos</strong> of you from the event.
                        </p>
                    </div>

                    {/* Action buttons row */}
                    <div className="ad-action-buttons">
                        <button
                            onClick={() => openPremiumView('flipbook')}
                            disabled={isOpeningPremiumView || faces.length === 0}
                            className="ad-action-btn"
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.65rem 1.1rem', background: '#FFF7ED', color: '#EA580C', border: '1.5px solid #FED7AA', borderRadius: '12px', fontWeight: '700', cursor: (isOpeningPremiumView || faces.length === 0) ? 'not-allowed' : 'pointer', fontSize: '0.85rem', opacity: (isOpeningPremiumView || faces.length === 0) ? 0.55 : 1, whiteSpace: 'nowrap', transition: 'all 0.15s' }}
                        >
                            {isOpeningPremiumView ? <Loader2 size={16} className="animate-spin" /> : <BookOpen size={16} />}
                            <span>Flipbook</span>
                        </button>
                        <button
                            onClick={() => setShowMemories(true)}
                            className="ad-action-btn"
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.65rem 1.1rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #1E293B 0%, #334155 100%)', color: 'white', fontWeight: '700', cursor: 'pointer', fontSize: '0.85rem', boxShadow: '0 4px 10px rgba(30,41,59,0.2)', whiteSpace: 'nowrap' }}
                        >
                            <Sparkles size={16} /> Cinematic
                        </button>
                        <button
                            onClick={() => openPremiumView('collage')}
                            disabled={isOpeningPremiumView || faces.length === 0}
                            className="ad-action-btn"
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.65rem 1.1rem', borderRadius: '12px', border: '1.5px solid #E2E8F0', background: 'white', color: '#475569', fontWeight: '700', cursor: (isOpeningPremiumView || faces.length === 0) ? 'not-allowed' : 'pointer', fontSize: '0.85rem', opacity: (isOpeningPremiumView || faces.length === 0) ? 0.55 : 1, whiteSpace: 'nowrap', transition: 'all 0.15s' }}
                        >
                            {isOpeningPremiumView ? <Loader2 size={16} className="animate-spin" color="#6366F1" /> : <Layout size={16} color="#6366F1" />}
                            Collage
                        </button>
                        <button
                            onClick={handleDownloadAll}
                            disabled={isDownloading || faces.length === 0}
                            className="ad-action-btn"
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.65rem 1.1rem', borderRadius: '12px', border: '1.5px solid #E2E8F0', background: 'white', color: '#475569', fontWeight: '700', cursor: (isDownloading || faces.length === 0) ? 'not-allowed' : 'pointer', fontSize: '0.85rem', opacity: (isDownloading || faces.length === 0) ? 0.55 : 1, whiteSpace: 'nowrap', transition: 'all 0.15s' }}
                        >
                            {isDownloading ? <Loader2 size={16} className="spin-slow" /> : <Download size={16} />}
                            Download
                        </button>
                    </div>
                </div>

                {/* Photo Grid */}
                {faces.length === 0 ? (
                    <StandardCard style={{ padding: '3rem 2rem', textAlign: 'center' }}>
                        <div style={{ width: '64px', height: '64px', background: '#F1F5F9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', color: '#94A3B8' }}>
                            <ImageIcon size={32} />
                        </div>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.5rem' }}>No Photos Yet</h3>
                        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto' }}>Your photos will automatically appear here as they are processed by our AI system.</p>
                    </StandardCard>
                ) : (
                    <div className="ad-photo-grid">
                        {faces.map((face, idx) => (
                            <motion.div
                                key={idx}
                                whileHover={{ y: -4 }}
                                style={{ cursor: 'pointer' }}
                                onClick={() => setSelectedFace(face)}
                            >
                                <StandardCard style={{ height: '280px', position: 'relative' }}>
                                    <img
                                        src={face.photo_url?.startsWith('http') ? face.photo_url : getPhotoUrl(face.photo_url)}
                                        alt="Memory"
                                        loading="lazy"
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.4), transparent 50%)', opacity: 0.8 }} />
                                    <div style={{ position: 'absolute', bottom: '1rem', right: '1rem', color: 'white' }}>
                                        <Play size={16} style={{ opacity: 0.6 }} />
                                    </div>
                                </StandardCard>
                            </motion.div>
                        ))}
                    </div>
                )}
            </main>

            {/* Lightbox */}
            <AnimatePresence>
                {selectedFace && (
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(8px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}
                        onClick={() => setSelectedFace(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                            style={{ position: 'relative', maxWidth: '1000px', width: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
                            onClick={e => e.stopPropagation()}
                        >
                            {/* Navigation Buttons */}
                            <button
                                onClick={handlePrevPhoto}
                                style={{
                                    position: 'fixed', left: '2rem', top: '50%', transform: 'translateY(-50%)',
                                    background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%',
                                    padding: '1rem', color: 'white', cursor: 'pointer', backdropFilter: 'blur(4px)',
                                    transition: 'all 0.2s', zIndex: 110, display: 'flex', alignItems: 'center', justifyContent: 'center'
                                }}
                                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                            >
                                <ChevronLeft size={36} />
                            </button>

                            <button
                                onClick={handleNextPhoto}
                                style={{
                                    position: 'fixed', right: '2rem', top: '50%', transform: 'translateY(-50%)',
                                    background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%',
                                    padding: '1rem', color: 'white', cursor: 'pointer', backdropFilter: 'blur(4px)',
                                    transition: 'all 0.2s', zIndex: 110, display: 'flex', alignItems: 'center', justifyContent: 'center'
                                }}
                                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                            >
                                <ChevronRight size={36} />
                            </button>

                            <img
                                src={selectedFace.photo_url?.startsWith('http') ? selectedFace.photo_url : getPhotoUrl(selectedFace.photo_url)}
                                style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: '12px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', objectFit: 'contain' }}
                            />
                            <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center', gap: '1rem' }}>
                                <button
                                    onClick={() => setSelectedFace(null)}
                                    style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: 'white', padding: '0.75rem 1.5rem', borderRadius: '8px', cursor: 'pointer' }}
                                >
                                    Close
                                </button>
                                <button
                                    onClick={async () => {
                                        const rawPath = selectedFace.photo_url;
                                        const url = rawPath?.startsWith('http') ? rawPath : getPhotoUrl(rawPath);
                                        try {
                                            const res = await fetch(url);
                                            if (!res.ok) throw new Error('CORS or Network error');
                                            const blob = await res.blob();
                                            saveAs(blob, `photo_${selectedFace.photo_id || 'download'}.jpg`);
                                        } catch (err) {
                                            console.warn("CloudFront fetch failed, retrying with S3 URL for CORS bypass", err);
                                            try {
                                                const s3Url = getPhotoUrl(rawPath, true);
                                                const res = await fetch(s3Url);
                                                if (!res.ok) throw new Error('S3 also failed');
                                                const blob = await res.blob();
                                                saveAs(blob, `photo_${selectedFace.photo_id || 'download'}.jpg`);
                                            } catch (s3Err) {
                                                console.warn("S3 fetch also failed, falling back to new tab", s3Err);
                                                const anchor = document.createElement('a');
                                                anchor.href = url;
                                                anchor.download = `photo_${selectedFace.photo_id || 'download'}.jpg`;
                                                anchor.target = '_blank';
                                                document.body.appendChild(anchor);
                                                anchor.click();
                                                document.body.removeChild(anchor);
                                            }
                                        }
                                    }}
                                    style={{ background: 'white', color: '#1E293B', padding: '0.75rem 1.5rem', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                                >
                                    <Download size={18} /> Download
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Cinematic Modal */}
            {showMemories && (
                <div className="ad-cinematic-modal-overlay" style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0, 0, 0, 0.92)', zIndex: 9999,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    backdropFilter: 'blur(8px)',
                    padding: 'clamp(0px, 2vw, 2rem)',
                    overflow: 'hidden'
                }} onClick={() => setShowMemories(false)}>
                    <div
                        className="ad-cinematic-wrapper"
                        style={{
                            position: 'relative',
                            width: '100%',
                            maxWidth: 'min(1000px, 100vw)',
                            height: 'min(calc(100vw * 9 / 16), calc(100dvh - 32px))',
                            maxHeight: '90dvh',
                            background: '#000',
                            borderRadius: 'clamp(0px, 2vw, 16px)',
                            overflow: 'hidden',
                            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        <CinematicManager
                            initialPhotos={faces.map(f => f.photo_url?.startsWith('http') ? f.photo_url : getPhotoUrl(f.photo_url))}
                            onClose={() => setShowMemories(false)}
                            mode="modal"
                            eventName={cluster?.event_name || cluster?.cluster_name || "Event Memory"}
                        />
                    </div>
                </div>
            )}

            {/* Collage Modal */}
            {showCollage && (
                <CollageManager
                    initialPhotos={allPhotos || faces.map(f => f.photo_url?.startsWith('http') ? f.photo_url : getPhotoUrl(f.photo_url))}
                    onClose={() => setShowCollage(false)}
                    backLabel="Back to Dashboard"
                />
            )}

            {/* Flipbook Modal */}
            {showFlipbook && (
                <FlipbookManager
                    initialPhotos={allPhotos || faces.map(f => f.photo_url?.startsWith('http') ? f.photo_url : getPhotoUrl(f.photo_url))}
                    onClose={() => setShowFlipbook(false)}
                    backLabel="Back to Dashboard"
                    eventName={cluster?.event_name || cluster?.cluster_name || "Event Photos"}
                />
            )}

            <style>{`
                @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                .spin-slow { animation: spin-slow 2s linear infinite; }
                @keyframes animate-spin { to { transform: rotate(360deg); } }
                .animate-spin { animation: animate-spin 1s linear infinite; }

                /* Action buttons row */
                .ad-action-buttons {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 0.5rem;
                    align-items: center;
                }
                .ad-action-btn { flex: 0 0 auto; }

                /* Photo grid */
                .ad-photo-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
                    gap: 1.25rem;
                }

                /* Welcome title */
                .ad-welcome-title { font-size: 1.75rem; }

                /* Hide stats pill on very small screens */
                @media (max-width: 480px) {
                    .ad-stats-pill { display: none !important; }
                }

                /* Mobile */
                @media (max-width: 640px) {
                    .ad-welcome-title { font-size: 1.4rem !important; }
                    .ad-action-buttons { gap: 0.45rem; }
                    .ad-action-btn {
                        flex: 1 1 calc(50% - 0.45rem);
                        justify-content: center;
                        font-size: 0.8rem !important;
                        padding: 0.6rem 0.75rem !important;
                    }
                    .ad-photo-grid { grid-template-columns: repeat(2, 1fr); gap: 0.75rem; }

                    .ad-cinematic-modal-overlay { padding: 0 !important; }
                    .ad-cinematic-wrapper {
                        max-width: 100vw !important;
                        height: 100dvh !important;
                        max-height: 100dvh !important;
                        border-radius: 0 !important;
                    }
                }

                /* Very small screens */
                @media (max-width: 380px) {
                    .ad-action-btn { flex: 1 1 calc(50% - 0.45rem); }
                    .ad-photo-grid { grid-template-columns: 1fr; }
                }
            `}</style>
        </div>
    );
};

export default AttendeeDashboard;
