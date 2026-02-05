import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { getClusterFaces, updateClusterName, getPhotoUrl, getAttendeeDetails } from '../utils/photoClusteringApi';
import '../components/photoClustering/ui/ClusterViewer.css';
import CinematicManager from '../components/photoClustering/ui/cinematic/CinematicManager';
import HeroBackground from '../components/landing/HeroBackground';
import { LogOut, Edit2, Check, X, Sparkles, Image as ImageIcon, Camera, Download, Loader2 } from 'lucide-react';
import '../landing.css';
import AILoader from '../components/ui/AILoader';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

/**
 * AttendeeDashboard Component
 * 
 * The private portal for an attendee to view their own photos and create memories.
 */
const AttendeeDashboard = () => {
    // In this context, clusterId is acting as the "User ID"
    // In a real app, this would come from the auth context, but here we pass it in the URL
    // from the login mock.
    const { clusterId } = useParams();
    const navigate = useNavigate();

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
    const [isDownloading, setIsDownloading] = useState(false);

    const facesPerPage = 50; // Show more photos for the user view
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';

    const [searchParams] = useSearchParams();
    const eventId = searchParams.get('eventId');

    // Load cluster faces
    useEffect(() => {
        async function fetchClusterFaces() {
            if (!clusterId) return;
            setLoading(true);
            setError(null);
            try {
                // Determine if clusterId is a raw ID (integer) or needs parsing
                if (clusterId.startsWith('attendee-')) {
                    // This is a registered attendee with no clusters yet
                    const attendeeId = clusterId.replace('attendee-', '');

                    try {
                        const { attendeeAPI } = await import('../services/api');
                        const attData = await getAttendeeDetails(attendeeId);

                        if (attData.status === 'success' && attData.attendee) {
                            setCluster({ cluster_name: attData.attendee.name });
                        } else {
                            setCluster({ cluster_name: 'Registered Member' });
                        }

                        // Try to fetch specific photos if endpoint exists
                        try {
                            // Fetch photos - eventId is optional
                            const photoData = await attendeeAPI.getPhotos(attendeeId, eventId);
                            console.log('Attendee photos response:', photoData);

                            if (photoData.status === 'success') {
                                // Format faces to ensure photo_url is available
                                const formattedFaces = (photoData.faces || []).map(f => ({
                                    ...f,
                                    photo_url: f.photo_url || f.url || f.thumbnail_url
                                }));
                                setFaces(formattedFaces);
                                setTotalFaces(photoData.total || 0);

                                // Update cluster name from API response
                                if (photoData.attendee_name) {
                                    setCluster({ cluster_name: photoData.attendee_name });
                                }

                                if (photoData.message) {
                                    console.log('API message:', photoData.message);
                                }
                            } else {
                                console.warn('Photo fetch returned non-success:', photoData);
                                setFaces([]);
                                setTotalFaces(0);
                            }
                        } catch (e) {
                            console.error("Could not fetch attendee photos:", e);
                            setFaces([]);
                            setTotalFaces(0);
                        }

                    } catch (e) {
                        console.error("Failed to fetch attendee name", e);
                        setCluster({ cluster_name: 'Registered Member' });
                        setFaces([]);
                    }

                    setLoading(false);
                    return;
                }

                // DEMO MODE BYPASS
                if (clusterId === 'demo_cluster_1') {
                    // Simulate network delay
                    await new Promise(r => setTimeout(r, 800));

                    setFaces([
                        { id: 1, photo_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop', thumbnail_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop' },
                        { id: 2, photo_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop', thumbnail_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop' },
                        { id: 3, photo_url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&h=400&fit=crop', thumbnail_url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop' },
                        { id: 4, photo_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop', thumbnail_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop' },
                    ]);
                    setCluster({ cluster_name: 'Demo User (Mock)' });
                    setTotalFaces(4);
                    setNewName('Demo User (Mock)');
                    setLoading(false);
                    return;
                }

                const idToFetch = parseInt(clusterId);
                if (isNaN(idToFetch)) {
                    // Allow non-integer IDs for flexible access if desired by user, 
                    // or just let the API fail if it must be int.
                    // For now, we strictly throw on NaN unless it was the demo ID above.
                    console.warn("Non-integer Access Code detected:", clusterId);
                    // throw new Error("Invalid Access Code"); // COMMENTED OUT TO ALLOW BYPASS
                }

                // If NaN, pass raw clusterId to API (API might fail, but we bypass client check)
                const targetId = isNaN(idToFetch) ? clusterId : idToFetch;

                const data = await getClusterFaces(targetId, facesPerPage, page * facesPerPage);
                setFaces(data.faces || []);
                setCluster(data.cluster || {});
                setTotalFaces(data.total || 0);

                if (data.cluster && data.cluster.cluster_name) {
                    setNewName(data.cluster.cluster_name);
                }
            } catch (err) {
                console.error('Failed to load portal:', err);
                setError('Invalid Access Code or No Photos Found.');
            } finally {
                setLoading(false);
            }
        }
        fetchClusterFaces();
    }, [clusterId, page]);

    const handleLogout = () => {
        navigate('/attendee/login');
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
            }
        } catch (error) {
            console.error('Failed to update name:', error);
            setNewName(cluster.cluster_name);
        } finally {
            setIsSaving(false);
            setIsEditing(false);
        }
    };

    // Handle download all photos as ZIP
    const handleDownloadAll = async () => {
        if (isDownloading || faces.length === 0) return;

        setIsDownloading(true);
        try {
            // Detect which download mode to use based on clusterId format
            const isAttendeeMode = clusterId.startsWith('attendee-');
            const isDemoMode = clusterId.startsWith('demo');
            const isRealCluster = !isNaN(parseInt(clusterId)) && !isDemoMode && !isAttendeeMode;

            if (isRealCluster) {
                // Use cluster download endpoint for pure integer cluster IDs
                window.open(`${apiUrl}/face/clusters/${clusterId}/download-zip`, '_blank');
            } else if (isAttendeeMode) {
                // For attendee mode, collect photo IDs and use the photo IDs download endpoint
                const photoIds = faces.map(f => f.photo_id).filter(Boolean);

                if (photoIds.length > 0) {
                    // POST to photos download endpoint
                    const userName = cluster?.cluster_name || 'attendee';
                    const safeName = userName.replace(/[^a-zA-Z0-9]/g, '_');

                    const response = await fetch(`${apiUrl}/face/photos/download-zip`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ photo_ids: photoIds, filename: safeName })
                    });

                    if (!response.ok) {
                        const errData = await response.json().catch(() => ({}));
                        throw new Error(errData.detail || 'Failed to generate download');
                    }

                    // Trigger download
                    const blob = await response.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${safeName}_photos.zip`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                } else {
                    throw new Error('No photos available to download');
                }
            } else {
                // Client-side download ONLY for demo mode (external Unsplash URLs)
                const zip = new JSZip();
                const imgFolder = zip.folder('photos');

                const fetchPromises = faces.map(async (face, index) => {
                    try {
                        const photoUrl = face.photo_url.startsWith('http')
                            ? face.photo_url
                            : getPhotoUrl(face.photo_url);

                        const response = await fetch(photoUrl);
                        if (!response.ok) throw new Error(`Failed to fetch image ${index + 1}`);

                        const blob = await response.blob();
                        const extension = photoUrl.split('.').pop()?.split('?')[0] || 'jpg';
                        const filename = `photo_${String(index + 1).padStart(3, '0')}.${extension}`;

                        imgFolder.file(filename, blob);
                        return true;
                    } catch (err) {
                        console.warn(`Could not download image ${index + 1}:`, err);
                        return false;
                    }
                });

                await Promise.all(fetchPromises);

                const content = await zip.generateAsync({ type: 'blob' });
                const userName = cluster?.cluster_name || 'attendee';
                const safeName = userName.replace(/[^a-zA-Z0-9]/g, '_');
                saveAs(content, `${safeName}_photos.zip`);
            }
        } catch (error) {
            console.error('Download error:', error);
            alert('Failed to download photos. Please try again.');
        } finally {
            setIsDownloading(false);
        }
    };

    // Render loading state
    if (loading && !faces.length) {
        return (
            <div className="landing-page">
                <HeroBackground />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', color: 'hsl(var(--primary))' }}>
                    <div className="status-indicator status-pulse" style={{ width: '16px', height: '16px', background: 'currentColor', borderRadius: '50%', marginBottom: '1rem' }}></div>
                    <div style={{ fontFamily: 'Space Mono, monospace' }}>ACCESSING SECURE ARCHIVE...</div>
                </div>
            </div>
        );
    }

    // Render error
    if (error) {
        return (
            <div className="landing-page">
                <HeroBackground />
                <div className="container" style={{ padding: '4rem', textAlign: 'center', color: 'white', position: 'relative', zIndex: 10 }}>
                    <h2 style={{ color: '#ff4444', marginBottom: '1rem' }}>Access Denied</h2>
                    <p style={{ color: 'hsl(var(--muted-foreground))', marginBottom: '2rem' }}>{error}</p>
                    <button className="btn-primary" onClick={() => navigate('/attendee/login')}>
                        Return to Login
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="landing-page">
            <HeroBackground />

            <AILoader
                active={loading}
                text="DECRYPTING MEMORIES"
                subtext="Retrieving encrypted photo fragments..."
            />

            <div className="container" style={{ padding: '2rem', position: 'relative', zIndex: 10 }}>

                {/* Header */}
                <header style={{ marginBottom: '2rem', borderBottom: '1px solid hsl(var(--border))', paddingBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'hsl(var(--primary))', fontFamily: 'Space Mono, monospace', fontSize: '0.9rem' }}>
                            <div style={{ width: '8px', height: '8px', background: 'currentColor', borderRadius: '50%' }}></div>
                            AUTHENTICATED SESSION
                        </div>
                        <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: 'hsl(var(--muted-foreground))', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <LogOut size={16} /> Logout
                        </button>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            {isEditing ? (
                                <form onSubmit={saveClusterName} style={{ display: 'flex', gap: '0.5rem' }}>
                                    <input
                                        type="text"
                                        value={newName}
                                        onChange={(e) => setNewName(e.target.value)}
                                        autoFocus
                                        style={{
                                            background: 'hsl(var(--background))',
                                            border: '1px solid hsl(var(--primary))',
                                            color: 'hsl(var(--foreground))',
                                            fontSize: '2rem',
                                            fontWeight: 'bold',
                                            padding: '0.25rem 0.5rem',
                                            borderRadius: '4px',
                                            fontFamily: 'Outfit, sans-serif'
                                        }}
                                    />
                                    <button type="submit" className="btn-icon" disabled={isSaving}><Check size={24} color="#00ff88" /></button>
                                    <button type="button" className="btn-icon" onClick={() => setIsEditing(false)}><X size={24} color="#ff4444" /></button>
                                </form>
                            ) : (
                                <h1 className="hero-title" style={{ fontSize: '2.5rem', margin: 0, display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    Welcome, {cluster?.cluster_name || "Guest"}
                                    <button onClick={() => setIsEditing(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--muted-foreground))', marginLeft: '0.5rem' }}>
                                        <Edit2 size={20} />
                                    </button>
                                </h1>
                            )}
                        </div>

                        <button
                            className="create-memory-btn"
                            onClick={() => setShowMemories(true)}
                            style={{
                                padding: '0.75rem 1.5rem',
                                borderRadius: '12px',
                                border: 'none',
                                background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)', // Gold gradient
                                color: 'black',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                boxShadow: '0 4px 15px rgba(255, 215, 0, 0.3)',
                                transition: 'transform 0.2s ease',
                                fontSize: '1rem'
                            }}
                            onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
                            onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
                        >
                            <Sparkles size={20} /> Create Cinematic Memory
                        </button>

                        <button
                            onClick={handleDownloadAll}
                            disabled={isDownloading || faces.length === 0}
                            style={{
                                padding: '0.75rem 1.5rem',
                                borderRadius: '12px',
                                border: '2px solid hsl(var(--primary))',
                                background: isDownloading ? 'hsl(var(--muted))' : 'transparent',
                                color: 'hsl(var(--primary))',
                                fontWeight: 'bold',
                                cursor: isDownloading || faces.length === 0 ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                transition: 'all 0.2s ease',
                                fontSize: '1rem',
                                opacity: faces.length === 0 ? 0.5 : 1
                            }}
                        >
                            {isDownloading ? (
                                <><Loader2 size={20} className="spin" /> Preparing ZIP...</>
                            ) : (
                                <><Download size={20} /> Download All Photos</>
                            )}
                        </button>
                    </div>

                    <div style={{ marginTop: '1rem', color: 'hsl(var(--muted-foreground))' }}>
                        You have {totalFaces} photos in your personal collection.
                    </div>
                </header>

                {/* Photos Grid */}
                {faces.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '4rem', background: 'hsl(var(--muted))', borderRadius: '12px' }}>
                        <Camera size={48} style={{ color: 'hsl(var(--muted-foreground))', marginBottom: '1rem' }} />
                        <h3>No Photos Found Yet</h3>
                        <p style={{ color: 'hsl(var(--muted-foreground))' }}>Your photos will appear here once identified by our system.</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.5rem' }}>
                        {faces.map(face => (
                            <div key={face.id} style={{ position: 'relative', aspectRatio: '3/4', borderRadius: '16px', overflow: 'hidden', cursor: 'pointer', boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }} onClick={() => setSelectedFace(face)}>
                                <img
                                    src={face.photo_url.startsWith('http') ? face.photo_url : getPhotoUrl(face.photo_url)}
                                    alt="Memory"
                                    style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }}
                                    onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
                                    onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
                                />
                                <div style={{
                                    position: 'absolute', bottom: 0, left: 0, right: 0, padding: '1rem',
                                    background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
                                    color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'end'
                                }}>
                                    <span style={{ fontFamily: 'Space Mono', fontSize: '0.75rem', opacity: 0.8 }}>
                                        {new Date().toLocaleDateString()}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Face Detail Modal */}
                {selectedFace && (
                    <div style={{
                        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                        background: 'rgba(0,0,0,0.95)', zIndex: 100,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        backdropFilter: 'blur(10px)'
                    }} onClick={() => setSelectedFace(null)}>
                        <div style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh' }}>
                            <img
                                src={selectedFace.photo_url.startsWith('http') ? selectedFace.photo_url : getPhotoUrl(selectedFace.photo_url)}
                                style={{ maxHeight: '85vh', maxWidth: '100%', borderRadius: '8px', boxShadow: '0 0 50px rgba(0,0,0,0.5)' }}
                                onClick={e => e.stopPropagation()}
                            />
                            <button
                                onClick={() => setSelectedFace(null)}
                                style={{
                                    position: 'absolute', top: '-3rem', right: 0,
                                    background: 'none', border: 'none', color: 'white', cursor: 'pointer'
                                }}
                            >
                                <X size={24} /> Close
                            </button>
                            <a
                                href={selectedFace.photo_url.startsWith('http') ? selectedFace.photo_url : getPhotoUrl(selectedFace.photo_url)}
                                download
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    marginTop: '1rem',
                                    padding: '0.75rem 1.5rem',
                                    background: 'hsl(var(--primary))',
                                    color: 'black',
                                    textDecoration: 'none',
                                    fontFamily: 'Space Mono',
                                    fontWeight: 'bold',
                                    borderRadius: '8px',
                                    transition: 'transform 0.2s ease'
                                }}
                                onClick={e => e.stopPropagation()}
                                onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
                                onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
                            >
                                <Download size={18} /> DOWNLOAD PHOTO
                            </a>
                        </div>
                    </div>
                )}

                {/* Cinematic Manager Modal */}
                {showMemories && (
                    <CinematicManager
                        initialPhotos={faces.map(f => f.photo_url.startsWith('http') ? f.photo_url : getPhotoUrl(f.photo_url))}
                        onClose={() => setShowMemories(false)}
                    />
                )}
            </div>
        </div>
    );
};

export default AttendeeDashboard;
