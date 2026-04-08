import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getClusterFaces, updateClusterName, getPhotoUrl, getAttendeeDetails } from '../utils/photoClusteringApi';
import { attendeeAPI } from '../services/api';
import '../components/photoClustering/ui/ClusterViewer.css';
import CinematicManager from '../components/photoClustering/ui/cinematic/CinematicManager';
import CollageManager from '../components/photoClustering/ui/collage/CollageManager';
import FlipbookManager from '../components/photoClustering/ui/flipbook/FlipbookManager';
import { LogOut, Edit2, Check, X, Sparkles, Image as ImageIcon, Camera, Download, Loader2, Play, Home, ChevronRight, User, Layout, ChevronLeft, Upload, BookOpen, ChevronUp, ChevronDown } from 'lucide-react';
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
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
            if (e.key === 'ArrowRight') handleNextPhoto();
            if (e.key === 'ArrowLeft') handlePrevPhoto();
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
        <div style={{ minHeight: '80vh', zIndex: 40, backgroundColor: '#F8FAFC', color: '#1E293B', fontFamily: '"Inter", sans-serif', paddingTop: '70px', boxSizing: 'border-box', position: 'relative' }}>

            {/* Ambient Background Elements */}
            <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
                <div style={{ position: 'absolute', width: '100%', height: '100%', backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '32px 32px', opacity: 0.4 }} />
                <div style={{
                    position: 'absolute', top: '-10%', left: '-5%', width: '600px', height: '600px',
                    background: 'radial-gradient(circle, rgba(234, 88, 12, 0.05) 0%, transparent 70%)',
                    filter: 'blur(80px)', borderRadius: '50%'
                }} />
            </div>

            {/* Internal header removed — global navbar handles navigation */}

            <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem', position: 'relative', zIndex: 10 }}>

                {/* Profile Section */}
                <div className="ad-header" style={{ marginBottom: '3rem' }}>
                    <div className="ad-header-inner">
                        <div className="ad-title-area">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#f97316', fontWeight: '700', fontSize: '0.85rem', letterSpacing: '0.05em', marginBottom: '0.5rem' }} className="ad-subtitle">
                                <ImageIcon size={16} /> PERSONAL COLLECTION
                            </div>
                            {isEditing ? (
                                <form onSubmit={saveClusterName} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <input
                                        type="text"
                                        value={newName}
                                        onChange={(e) => setNewName(e.target.value)}
                                        autoFocus
                                        style={{ width: '100%', fontSize: '2.5rem', fontWeight: '800', border: 'none', background: 'transparent', color: '#1E293B', borderBottom: '2px solid #f97316', outline: 'none' }}
                                        className="ad-input"
                                    />
                                    <button type="submit" style={{ background: '#fff7ed', border: 'none', color: '#ea580c', padding: '0.5rem', borderRadius: '50%', cursor: 'pointer', flexShrink: 0 }}><Check size={20} /></button>
                                    <button onClick={() => setIsEditing(false)} style={{ background: '#FEF2F2', border: 'none', color: '#EF4444', padding: '0.5rem', borderRadius: '50%', cursor: 'pointer', flexShrink: 0 }}><X size={20} /></button>
                                </form>
                            ) : (
                                <div className="ad-title-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                                    <h1 className="ad-h1" style={{ fontSize: '2.5rem', fontWeight: '800', color: '#1E293B', display: 'flex', alignItems: 'center', gap: '1rem', margin: 0 }}>
                                        Welcome, {cluster?.cluster_name || 'Guest'}
                                        <button onClick={() => setIsEditing(true)} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', flexShrink: 0, marginTop: '6px' }}><Edit2 size={20} /></button>
                                    </h1>
                                    <button 
                                        className="mobile-menu-toggle"
                                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Actions</span>
                                            {mobileMenuOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                        </div>
                                    </button>
                                </div>
                            )}
                            <p style={{ color: '#64748B', marginTop: '0.5rem', fontSize: '1rem' }} className="ad-desc">We found <strong>{totalFaces} photos</strong> of you from the event.</p>
                        </div>

                        <div className={`ad-actions-container ${mobileMenuOpen ? 'mobile-open' : ''}`}>
                            <button
                                onClick={() => openPremiumView('flipbook')}
                                disabled={isOpeningPremiumView || faces.length === 0}
                                className="ad-btn ad-btn-light"
                            >
                                {isOpeningPremiumView ? <Loader2 size={18} className="animate-spin" color="#f97316" /> : <BookOpen size={18} color="#f97316" />} 
                                <span className="hide-on-mobile">{isOpeningPremiumView ? 'Loading' : 'Flipbook'}</span>
                            </button>
                            <button
                                onClick={() => setShowMemories(true)}
                                className="ad-btn ad-btn-dark"
                            >
                                <Sparkles size={18} /> <span className="hide-on-mobile">Cinematic Memories</span>
                            </button>
                            <button
                                onClick={() => setShowCollage(true)}
                                className="ad-btn ad-btn-outline"
                            >
                                <Layout size={18} /> <span className="hide-on-mobile">Create Collage</span>
                            </button>
                            <button
                                onClick={handleDownloadAll}
                                disabled={isDownloading || faces.length === 0}
                                className="ad-btn ad-btn-outline"
                            >
                                {isDownloading ? <Loader2 size={18} className="spin-slow" /> : <Download size={18} />}
                                <span className="hide-on-mobile">Download All</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Grid */}
                {faces.length === 0 ? (
                    <StandardCard style={{ padding: '4rem', textAlign: 'center' }}>
                        <div style={{ width: '64px', height: '64px', background: '#F1F5F9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', color: '#94A3B8' }}>
                            <ImageIcon size={32} />
                        </div>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.5rem' }}>No Photos Yet</h3>
                        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto' }}>Your photos will automatically appear here as they are processed by our AI system.</p>
                    </StandardCard>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.5rem' }}>
                        {faces.map((face, idx) => (
                            <motion.div
                                key={idx}
                                whileHover={{ y: -5 }}
                                style={{ cursor: 'pointer' }}
                                onClick={() => setSelectedFace(face)}
                            >
                                <StandardCard style={{ height: '320px', position: 'relative' }}>
                                    <img
                                        src={face.photo_url?.startsWith('http') ? face.photo_url : getPhotoUrl(face.photo_url)}
                                        alt="Memory"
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
                                <a
                                    href={selectedFace.photo_url?.startsWith('http') ? selectedFace.photo_url : getPhotoUrl(selectedFace.photo_url)}
                                    download target="_blank" rel="noopener noreferrer"
                                    style={{ background: 'white', color: '#1E293B', padding: '0.75rem 1.5rem', borderRadius: '8px', fontWeight: '700', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                                >
                                    <Download size={18} /> Download
                                </a>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Cinematic Modal */}
            {showMemories && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0, 0, 0, 0.92)', zIndex: 100,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    backdropFilter: 'blur(8px)',
                    padding: 'clamp(0px, 2vw, 2rem)'
                }} onClick={() => setShowMemories(false)}>
                    <div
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
                 
                 /* Responsive Header Styles */
                 .ad-header-inner {
                     display: flex;
                     justify-content: space-between;
                     align-items: flex-end;
                     flex-wrap: wrap;
                     gap: 2rem;
                 }
                 .ad-title-area {
                     flex: 1;
                 }
                 .ad-btn {
                     display: flex; alignItems: center; gap: 0.5rem;
                     padding: 0.75rem 1.5rem; border-radius: 10px; font-weight: 600; cursor: pointer; transition: all 0.2s; box-sizing: border-box;
                 }
                 .ad-btn-light {
                     background: #F8FAFC; color: #1E293B; border: 1px solid #E2E8F0;
                 }
                 .ad-btn-light:hover:not(:disabled) { background: #F1F5F9; }
                 .ad-btn-dark {
                     background: linear-gradient(135deg, #1E293B 0%, #334155 100%); color: white; border: none; box-shadow: 0 4px 10px rgba(30, 41, 59, 0.2);
                 }
                 .ad-btn-outline {
                     background: white; color: #475569; border: 1px solid #E2E8F0;
                 }
                 .ad-actions-container {
                     display: flex;
                     gap: 0.75rem;
                     flex-wrap: wrap;
                     align-items: center;
                 }
                 .mobile-menu-toggle {
                     display: none;
                 }

                 @media (max-width: 1024px) {
                     .ad-header-inner {
                         flex-direction: column;
                         align-items: stretch;
                         gap: 1rem;
                     }
                     .ad-title-wrapper {
                         margin-top: 0.5rem;
                     }
                     .ad-h1 {
                         font-size: 1.6rem !important;
                     }
                     .ad-input {
                         font-size: 1.6rem !important;
                     }
                     .ad-subtitle {
                         margin-top: 1.25rem;
                     }
                     .mobile-menu-toggle {
                         display: flex;
                         align-items: center;
                         justify-content: center;
                         background: #F1F5F9;
                         border: 1px solid #E2E8F0;
                         color: #475569;
                         padding: 0.5rem 1rem;
                         border-radius: 12px;
                         cursor: pointer;
                     }
                     .ad-actions-container {
                         display: none;
                         flex-direction: column;
                         width: 100%;
                         background: white;
                         border: 1px solid #E2E8F0;
                         border-radius: 16px;
                         padding: 1rem;
                         box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1);
                         gap: 0.5rem;
                     }
                     .ad-actions-container.mobile-open {
                         display: flex;
                     }
                     .ad-actions-container.mobile-open .ad-btn {
                         width: 100%;
                         padding: 1rem;
                         justify-content: center;
                     }
                     .hide-on-mobile {
                         display: inline;
                     }
                 }
            `}</style>
        </div>
    );
};

export default AttendeeDashboard;
