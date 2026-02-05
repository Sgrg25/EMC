import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getClusterFaces, updateClusterName, getPhotoUrl } from '../../../utils/photoClusteringApi';
import './ClusterViewer.css';
import CinematicManager from './cinematic/CinematicManager';
import HeroBackground from '../../../components/landing/HeroBackground';
import { ChevronLeft, Edit2, Check, X, Sparkles, Image as ImageIcon } from 'lucide-react';
import '../../../landing.css';

/**
 * ClusterViewer Component
 * 
 * Displays all photos containing a specific person (cluster) with pagination
 * and name editing functionality. Shows full photos where the person appears.
 */
const ClusterViewer = () => {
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

  const facesPerPage = 20;

  // Load cluster faces
  useEffect(() => {
    async function fetchClusterFaces() {
      if (!clusterId) return;
      setLoading(true);
      setError(null);
      try {
        const data = await getClusterFaces(clusterId, facesPerPage, page * facesPerPage);
        setFaces(data.faces || []);
        setCluster(data.cluster || {});
        setTotalFaces(data.total || 0);

        if (data.cluster && data.cluster.cluster_name) {
          setNewName(data.cluster.cluster_name);
        }
      } catch (err) {
        console.error('Failed to load cluster faces:', err);
        setError('Failed to load identity matrix. Please retry.');
      } finally {
        setLoading(false);
      }
    }
    fetchClusterFaces();
  }, [clusterId, page]);

  const totalPages = Math.ceil(totalFaces / facesPerPage);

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

  // Render loading state
  if (loading && !faces.length) {
    return (
      <div className="landing-page">
        <HeroBackground />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', color: 'hsl(var(--primary))' }}>
          <div className="status-indicator status-pulse" style={{ width: '16px', height: '16px', background: 'currentColor', borderRadius: '50%', marginBottom: '1rem' }}></div>
          <div style={{ fontFamily: 'Space Mono, monospace' }}>LOADING_IDENTITY_MATRIX...</div>
        </div>
      </div>
    );
  }

  // Render error
  if (error) {
    return (
      <div className="landing-page">
        <HeroBackground />
        <div className="container" style={{ padding: '4rem', textAlign: 'center', color: 'white' }}>
          <h2 style={{ color: '#ff4444' }}>Error: {error}</h2>
          <button className="cta-button" onClick={() => window.location.reload()} style={{ marginTop: '1rem' }}>Retry</button>
          <Link to="/photo-clustering" style={{ display: 'block', marginTop: '1rem', color: 'hsl(var(--muted-foreground))' }}>Back to Clusters</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="landing-page">
      <HeroBackground />
      <div className="container" style={{ padding: '2rem', position: 'relative', zIndex: 10 }}>

        {/* Header */}
        <header style={{ marginBottom: '2rem', borderBottom: '1px solid hsl(var(--border))', paddingBottom: '1.5rem' }}>
          <Link to="/photo-clustering" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'hsl(var(--muted-foreground))', textDecoration: 'none', marginBottom: '1rem', fontSize: '0.9rem' }}>
            <ChevronLeft size={16} /> Back to Visualization
          </Link>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
                  {cluster?.cluster_name || "Unknown Identity"}
                  <button onClick={() => setIsEditing(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--muted-foreground))' }}>
                    <Edit2 size={24} />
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
          </div>
          <div style={{ marginTop: '0.5rem', color: 'hsl(var(--muted-foreground))', fontFamily: 'Space Mono, monospace' }}>
            ID: {clusterId.substring(0, 8)}... // {totalFaces} MATCHING_FRAMES_FOUND
          </div>
        </header>

        {/* Photos Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
          {faces.map(face => {
            const hasBbox = face.bbox && face.bbox.length === 4 && face.photo_width && face.photo_height;
            return (
              <div key={face.id} style={{ position: 'relative', aspectRatio: '1', borderRadius: '8px', overflow: 'hidden', cursor: 'pointer' }} onClick={() => setSelectedFace(face)}>
                <img
                  src={face.photo_url.startsWith('http') ? face.photo_url : getPhotoUrl(face.photo_url)}
                  alt="Face"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s ease' }}
                  className="cluster-photo" // Rely on landing.css or custom styles
                />
                {hasBbox && (
                  <div style={{
                    position: 'absolute',
                    left: `${(face.bbox[0] / face.photo_width) * 100}%`,
                    top: `${(face.bbox[1] / face.photo_height) * 100}%`,
                    width: `${(face.bbox[2] / face.photo_width) * 100}%`,
                    height: `${(face.bbox[3] / face.photo_height) * 100}%`,
                    border: '2px solid rgba(0, 255, 136, 0.6)',
                    borderRadius: '4px',
                    pointerEvents: 'none'
                  }} />
                )}
                <div style={{
                  position: 'absolute', bottom: 0, left: 0, right: 0, padding: '0.5rem',
                  background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
                  color: 'white', fontSize: '0.75rem', fontFamily: 'Space Mono'
                }}>
                  {Math.round(face.confidence * 100)}% MATCH
                </div>
              </div>
            );
          })}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '3rem', gap: '1rem', alignItems: 'center' }}>
            <button
              className="cta-button"
              disabled={page === 0}
              onClick={() => { setPage(p => p - 1); window.scrollTo(0, 0); }}
              style={{ padding: '0.5rem 1rem', opacity: page === 0 ? 0.5 : 1 }}
            >
              Previous
            </button>
            <span style={{ fontFamily: 'Space Mono', color: 'hsl(var(--muted-foreground))' }}>
              PAGE {page + 1} / {totalPages}
            </span>
            <button
              className="cta-button"
              disabled={page >= totalPages - 1}
              onClick={() => { setPage(p => p + 1); window.scrollTo(0, 0); }}
              style={{ padding: '0.5rem 1rem', opacity: page >= totalPages - 1 ? 0.5 : 1 }}
            >
              Next
            </button>
          </div>
        )}

        {/* Face Detail Modal */}
        {selectedFace && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.9)', zIndex: 100,
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }} onClick={() => setSelectedFace(null)}>
            <img
              src={selectedFace.photo_url.startsWith('http') ? selectedFace.photo_url : getPhotoUrl(selectedFace.photo_url)}
              style={{ maxHeight: '90vh', maxWidth: '90vw', borderRadius: '8px', boxShadow: '0 0 50px rgba(0,0,0,0.5)' }}
              onClick={e => e.stopPropagation()}
            />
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

export default ClusterViewer;