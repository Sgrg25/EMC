import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getClusterFaces, updateClusterName, getPhotoUrl } from '../../../utils/photoClusteringApi';
import CinematicManager from './cinematic/CinematicManager';
import CollageManager from './collage/CollageManager';
import FlipbookManager from './flipbook/FlipbookManager';
import { useToast } from '../../../context/ToastContext';
import { Layout, BookOpen } from 'lucide-react';
import Footer from '../../layout/Footer';
import { ChevronLeft, Edit2, Check, X, AlertCircle, Sparkles, Image as ImageIcon, Loader2, ArrowLeft, ChevronRight, ChevronDown, ChevronUp } from 'lucide-react';
import { motion } from 'framer-motion';

/*
 * ClusterViewer Component
 * 
 * Displays all photos containing a specific person (cluster) with pagination
 * and name editing functionality. Shows full photos where the person appears.
 */
const ClusterViewer = () => {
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const handleNextPhoto = (e) => {
    if (e) e.stopPropagation();
    if (!selectedFace || !faces.length) return;
    const currentIndex = faces.findIndex(f => f.id === selectedFace.id);
    const nextIndex = (currentIndex + 1) % faces.length;
    setSelectedFace(faces[nextIndex]);
  };

  const handlePrevPhoto = (e) => {
    if (e) e.stopPropagation();
    if (!selectedFace || !faces.length) return;
    const currentIndex = faces.findIndex(f => f.id === selectedFace.id);
    const prevIndex = (currentIndex - 1 + faces.length) % faces.length;
    setSelectedFace(faces[prevIndex]);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!selectedFace) return;
      if (e.key === 'ArrowRight') {
        const currentIndex = faces.findIndex(f => f.id === selectedFace.id);
        setSelectedFace(faces[(currentIndex + 1) % faces.length]);
      }
      if (e.key === 'ArrowLeft') {
        const currentIndex = faces.findIndex(f => f.id === selectedFace.id);
        setSelectedFace(faces[(currentIndex - 1 + faces.length) % faces.length]);
      }
      if (e.key === 'Escape') setSelectedFace(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedFace, faces]);

  const openPremiumView = async (type) => {
    // If we already loaded them, just open
    if (allPhotos && allPhotos.length > 0) {
      if (type === 'collage') setShowCollage(true);
      if (type === 'flipbook') setShowFlipbook(true);
      return;
    }

    setIsOpeningPremiumView(true);
    try {
      // Fetch up to 1000 photos for the full preview explicitly
      const data = await getClusterFaces(clusterId, 1000, 0);

      if (!data.faces || data.faces.length === 0) {
        throw new Error("No photos found in this cluster to view.");
      }

      const fullFaceList = data.faces;
      const urls = fullFaceList.map(f => f.photo_url.startsWith('http') ? f.photo_url : getPhotoUrl(f.photo_url));

      setAllPhotos(urls);

      if (type === 'collage') setShowCollage(true);
      if (type === 'flipbook') setShowFlipbook(true);
    } catch (err) {
      console.error('Failed to load all photos for view:', err);
      addToast("Failed to load all photos. Please try again.", "error");
    } finally {
      setIsOpeningPremiumView(false);
    }
  };

  // Render loading state
  if (loading && !faces.length) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', background: '#FFFFFF' }}>
        <div className="loading-spinner" style={{ borderTopColor: '#F97316', borderLeftColor: '#FED7AA', width: '40px', height: '40px', borderWidth: '3.5px', marginBottom: '1.5rem' }}></div>
        <div style={{ fontFamily: '"Outfit", sans-serif', color: '#F97316', fontSize: '1rem', fontWeight: '800', letterSpacing: '0.05em' }}>SYNTHESIZING IDENTITY MATRIX...</div>
      </div>
    );
  }

  // Render error
  if (error) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', background: '#FFFFFF' }}>
        <div style={{ maxWidth: '450px', textAlign: 'center', padding: '3rem', background: 'white', borderRadius: '32px', border: '1.5px solid #FED7AA', boxShadow: '0 25px 50px -12px rgba(249, 115, 22, 0.1)' }}>
          <div style={{ width: '64px', height: '64px', background: '#FFF7ED', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', border: '1.5px solid #FED7AA' }}>
            <AlertCircle size={32} color="#EA580C" strokeWidth={2.5} />
          </div>
          <h2 style={{ color: '#1E293B', marginBottom: '1rem', fontSize: '1.5rem', fontWeight: '900', fontFamily: '"Outfit", sans-serif' }}>Retrieval Interrupted</h2>
          <p style={{ color: '#64748B', marginBottom: '2rem', fontWeight: '500', lineHeight: 1.6 }}>{error}</p>
          <button
            onClick={() => window.location.reload()}
            style={{ padding: '1rem 2.5rem', background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)', color: 'white', border: 'none', borderRadius: '14px', cursor: 'pointer', fontWeight: '900', boxShadow: '0 10px 20px -5px rgba(249, 115, 22, 0.3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}
          >
            Re-Sync Identity
          </button>
          <Link to="/photo-clustering" style={{ display: 'block', marginTop: '1.5rem', color: '#F97316', fontSize: '0.95rem', textDecoration: 'none', fontWeight: '700' }}>
            Return to Cluster Map
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100dvh',
      width: '100%',
      backgroundColor: '#FFFFFF',
      backgroundImage: 'radial-gradient(#FED7AA 1px, transparent 1px)',
      backgroundSize: '32px 32px',
      color: '#1E293B',
      fontFamily: '"Inter", -apple-system, sans-serif',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflowX: 'hidden',
      boxSizing: 'border-box'
    }}>
      <style>{`
        .cv-header {
          padding: 1.5rem 2.5rem 1.5rem 12rem;
        }
        .cv-header-inner {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 1.5rem;
        }
        .cv-title-area {
          display: flex;
          align-items: center;
          gap: 1.25rem;
        }
        .cv-actions-container {
          display: flex;
          align-items: center;
          gap: 1.25rem;
        }
        .cv-stats-box {
          align-items: flex-end;
        }
        .cv-btn-group {
          display: flex;
          gap: 0.75rem;
        }
        .cv-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1.5rem;
          width: 100%;
        }

        .cv-title-wrapper {
          display: flex;
        }
        .mobile-menu-toggle {
          display: none;
        }

        @media (max-width: 1024px) {
          .cv-header {
            padding: 5rem 1.5rem 1.5rem 1.5rem !important; /* Pushes content down on mobile below floating back button */
          }
          .cv-header-inner {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 0 !important;
          }
          .cv-title-wrapper {
            width: 100%;
            justify-content: center;
          }
          .cv-title-area {
            justify-content: center !important;
          }
          .cv-title-area h1 {
            font-size: 1.7rem !important;
            text-align: center;
          }
          .mobile-menu-toggle {
            display: flex !important;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            width: 100%;
            box-sizing: border-box;
            background: #FFF7ED;
            color: #EA580C;
            border: 1.5px solid #FED7AA;
            padding: 0.75rem 1rem;
            border-radius: 12px;
            font-weight: 800;
            font-size: 0.9rem;
            cursor: pointer;
            margin-top: 1.25rem;
            transition: all 0.2s;
          }
          .cv-actions-container {
            display: none !important;
          }
          .cv-actions-container.open {
            display: flex !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 0.8rem !important;
            margin-top: 1rem;
            animation: fadeInDown 0.3s ease forwards;
            width: 100%;
            box-sizing: border-box;
          }
          .cv-stats-box {
            align-items: center !important;
            width: 100%;
            box-sizing: border-box;
          }
          .cv-btn-group {
            flex-direction: column !important;
            gap: 0.6rem !important;
            width: 100%;
          }
          .cv-btn-group button {
            width: 100% !important;
            box-sizing: border-box !important;
            justify-content: center !important;
            font-size: 1rem !important;
            padding: 0.9rem !important;
          }
          .cv-grid {
            grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)) !important;
            gap: 0.8rem !important;
          }
          .cv-main-padding {
            padding: 1.5rem 1rem !important;
            padding-bottom: 200px !important;
          }
        }
        @keyframes fadeInDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Ambient Background Glow */}
      <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', height: '600px', background: 'radial-gradient(50% 50% at 50% 0%, rgba(249, 115, 22, 0.08) 0%, transparent 100%)', pointerEvents: 'none', zIndex: 0 }} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 10 }}>

        {/* Header */}
        <header className="cv-header" style={{
          borderBottom: '1.5px solid #FED7AA',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(12px)',
          position: 'sticky', top: 0, zIndex: 50
        }}>
          <div style={{ maxWidth: '1400px', margin: '0 auto', width: '100%' }}>
            <div className="cv-header-inner">
              <div className="cv-title-wrapper">
                <div className="cv-title-area">
                  {isEditing ? (
                    <form onSubmit={saveClusterName} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      <input
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        autoFocus
                        style={{
                          background: 'white',
                          border: '2px solid #F97316',
                          color: '#1E293B',
                          fontSize: '1.75rem',
                          fontWeight: '900',
                          padding: '0.5rem 1.25rem',
                          borderRadius: '14px',
                          outline: 'none',
                          boxShadow: '0 0 0 4px rgba(249, 115, 22, 0.1)',
                          minWidth: '350px',
                          fontFamily: '"Outfit", sans-serif'
                        }}
                      />
                      <button type="submit" style={{ background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', border: 'none', borderRadius: '12px', padding: '0.75rem', cursor: 'pointer', color: 'white', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.2)' }}><Check size={24} strokeWidth={2.5} /></button>
                      <button type="button" onClick={() => setIsEditing(false)} style={{ background: '#FFF7ED', border: '1.5px solid #FED7AA', borderRadius: '12px', padding: '0.75rem', cursor: 'pointer', color: '#EA580C' }}><X size={24} strokeWidth={2.5} /></button>
                    </form>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <h1 style={{ fontSize: '2.25rem', fontWeight: '900', margin: 0, color: '#1E293B', letterSpacing: '-0.03em', fontFamily: '"Outfit", sans-serif' }}>
                        {cluster?.cluster_name || "Unknown Identity"}
                      </h1>
                      <button
                        onClick={() => setIsEditing(true)}
                        style={{ background: '#FFF7ED', border: '1.5px solid #FED7AA', cursor: 'pointer', color: '#F97316', padding: '0.5rem', borderRadius: '10px', display: 'flex', alignItems: 'center', transition: 'all 0.2s' }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#FFEDD5'; e.currentTarget.style.transform = 'scale(1.05)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#FFF7ED'; e.currentTarget.style.transform = 'scale(1)'; }}
                      >
                        <Edit2 size={20} strokeWidth={2.5} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <button
                className="mobile-menu-toggle"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? 'Hide Tools' : 'Show Actions & Tools'}
                {mobileMenuOpen ? <ChevronUp size={18} strokeWidth={3} /> : <ChevronDown size={18} strokeWidth={3} />}
              </button>

              <div className={`cv-actions-container ${mobileMenuOpen ? 'open' : ''}`}>
                <div className="cv-stats-box" style={{ fontSize: '0.95rem', color: '#EA580C', display: 'flex', flexDirection: 'column', background: '#FFF7ED', padding: '0.6rem 1.25rem', borderRadius: '16px', border: '1.2px solid #FED7AA' }}>
                  <span style={{ fontWeight: '900', letterSpacing: '0.02em' }}>{totalFaces} ARCHIVED ASSETS</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: '700', opacity: 0.8 }}>VECTOR: {clusterId.substring(0, 12).toUpperCase()}</span>
                </div>

                <div className="cv-btn-group">
                  <button
                    onClick={() => openPremiumView('collage')}
                    disabled={isOpeningPremiumView}
                    style={{
                      padding: '0.75rem 1.5rem',
                      borderRadius: '14px',
                      border: '1.5px solid #FED7AA',
                      background: 'white',
                      color: '#1E293B',
                      fontWeight: '800',
                      cursor: isOpeningPremiumView ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      boxShadow: '0 4px 6px rgba(249, 115, 22, 0.05)',
                      fontSize: '0.9rem',
                      transition: 'all 0.2s',
                      opacity: isOpeningPremiumView ? 0.7 : 1,
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#F97316'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#FED7AA'; e.currentTarget.style.transform = 'translateY(0)'; }}
                  >
                    <Layout size={18} color="#F97316" strokeWidth={2.5} /> Collage
                  </button>
                  <button
                    onClick={() => openPremiumView('flipbook')}
                    disabled={isOpeningPremiumView}
                    style={{
                      padding: '0.75rem 1.5rem',
                      borderRadius: '14px',
                      border: '1.5px solid #FED7AA',
                      background: 'white',
                      color: '#1E293B',
                      fontWeight: '800',
                      cursor: isOpeningPremiumView ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      boxShadow: '0 4px 6px rgba(249, 115, 22, 0.05)',
                      fontSize: '0.9rem',
                      transition: 'all 0.2s',
                      opacity: isOpeningPremiumView ? 0.7 : 1,
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#F97316'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#FED7AA'; e.currentTarget.style.transform = 'translateY(0)'; }}
                  >
                    {isOpeningPremiumView ? <Loader2 size={18} className="animate-spin" color="#F97316" /> : <BookOpen size={18} color="#F97316" strokeWidth={2.5} />} Flipbook
                  </button>
                  <button
                    onClick={() => setShowMemories(true)}
                    style={{
                      padding: '0.75rem 1.75rem',
                      borderRadius: '14px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                      color: 'white',
                      fontWeight: '900',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      boxShadow: '0 10px 20px -5px rgba(249, 115, 22, 0.4)',
                      fontSize: '0.9rem',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 15px 30px -5px rgba(249, 115, 22, 0.5)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 10px 20px -5px rgba(249, 115, 22, 0.4)'; }}
                  >
                    <Sparkles size={18} color="white" strokeWidth={2.5} /> Cinematic Memory
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="cv-main-padding" style={{ padding: '3.5rem 2rem', paddingBottom: '400px', maxWidth: '1400px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
          {/* Photos Grid */}
          <div className="cv-grid">
            {faces.map(face => {
              const hasBbox = face.bbox && face.bbox.length === 4 && face.photo_width && face.photo_height;
              return (
                <motion.div
                  key={face.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                  style={{
                    position: 'relative',
                    aspectRatio: '1',
                    borderRadius: '24px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    background: '#FFF7ED',
                    border: '1.5px solid #FED7AA',
                    boxShadow: '0 10px 25px -10px rgba(249, 115, 22, 0.1)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                  onClick={() => setSelectedFace(face)}
                  whileHover={{ scale: 1.04, y: -8, boxShadow: '0 25px 40px -15px rgba(249, 115, 22, 0.25)', zIndex: 30 }}
                >
                  <img
                    src={face.photo_url.startsWith('http') ? face.photo_url : getPhotoUrl(face.photo_url)}
                    alt="Face"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                  />
                  {hasBbox && (
                    <div style={{
                      position: 'absolute',
                      left: `${(face.bbox[0] / face.photo_width) * 100}%`,
                      top: `${(face.bbox[1] / face.photo_height) * 100}%`,
                      width: `${(face.bbox[2] / face.photo_width) * 100}%`,
                      height: `${(face.bbox[3] / face.photo_height) * 100}%`,
                      border: '2.5px solid #F97316',
                      borderRadius: '6px',
                      pointerEvents: 'none',
                      boxShadow: '0 0 0 1px white, inset 0 0 0 1px white',
                      zIndex: 10
                    }} />
                  )}
                  <div style={{
                    position: 'absolute', bottom: 0, left: 0, right: 0, padding: '1rem',
                    background: 'linear-gradient(to top, rgba(234, 88, 12, 0.9), transparent)',
                    color: 'white', fontSize: '0.8rem', fontWeight: '900',
                    display: 'flex', justifyContent: 'flex-end',
                    letterSpacing: '0.05em'
                  }}>
                    MATCH: {Math.round(face.confidence > 1 ? face.confidence : face.confidence * 100)}%
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Pagination - Premium Style */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '5rem', gap: '1.5rem', alignItems: 'center' }}>
              <button
                disabled={page === 0}
                onClick={() => { setPage(p => p - 1); window.scrollTo(0, 0); }}
                style={{
                  padding: '0.85rem 2rem',
                  borderRadius: '16px',
                  border: '1.5px solid #FED7AA',
                  background: page === 0 ? '#F9FAFB' : 'white',
                  color: page === 0 ? '#CBD5E1' : '#F97316',
                  cursor: page === 0 ? 'not-allowed' : 'pointer',
                  fontWeight: '900',
                  fontSize: '0.95rem',
                  transition: 'all 0.2s',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}
                onMouseEnter={(e) => page !== 0 && (e.currentTarget.style.background = '#FFF7ED')}
                onMouseLeave={(e) => page !== 0 && (e.currentTarget.style.background = 'white')}
              >
                Previous
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#FFF7ED', padding: '0.85rem 1.5rem', borderRadius: '16px', border: '1.2px solid #FED7AA' }}>
                <span style={{ fontSize: '1rem', color: '#EA580C', fontWeight: '900' }}>PAGE {page + 1}</span>
                <span style={{ fontSize: '0.9rem', color: '#FED7AA', fontWeight: '700' }}>OF</span>
                <span style={{ fontSize: '1rem', color: '#EA580C', fontWeight: '900' }}>{totalPages}</span>
              </div>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => { setPage(p => p + 1); window.scrollTo(0, 0); }}
                style={{
                  padding: '0.85rem 2rem',
                  borderRadius: '16px',
                  border: '1.5px solid #FED7AA',
                  background: page >= totalPages - 1 ? '#F9FAFB' : 'white',
                  color: page >= totalPages - 1 ? '#CBD5E1' : '#F97316',
                  cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer',
                  fontWeight: '900',
                  fontSize: '0.95rem',
                  transition: 'all 0.2s',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}
                onMouseEnter={(e) => !(page >= totalPages - 1) && (e.currentTarget.style.background = '#FFF7ED')}
                onMouseLeave={(e) => !(page >= totalPages - 1) && (e.currentTarget.style.background = 'white')}
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <Footer style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 40 }} />

      </div>

      {/* Face Detail Modal */}
      {selectedFace && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(12, 10, 9, 0.96)', zIndex: 100,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          backdropFilter: 'blur(12px)'
        }} onClick={() => setSelectedFace(null)}>
          <div style={{ position: 'relative', maxHeight: '92vh', maxWidth: '92vw', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {/* Close Button */}
            <button
              onClick={() => setSelectedFace(null)}
              style={{ position: 'fixed', top: '2rem', right: '2rem', background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white', cursor: 'pointer', zIndex: 110, padding: '0.75rem', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(234, 88, 12, 0.8)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
            >
              <X size={28} strokeWidth={2.5} />
            </button>

            {/* Navigation Buttons */}
            <button
              onClick={handlePrevPhoto}
              style={{
                position: 'fixed', left: '2rem', top: '50%', transform: 'translateY(-50%)',
                background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.1)', borderRadius: '50%',
                padding: '1.5rem', color: 'white', cursor: 'pointer', backdropFilter: 'blur(10px)',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', zIndex: 110, display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(234, 88, 12, 0.2)'; e.currentTarget.style.borderColor = '#F97316'; e.currentTarget.style.transform = 'translateY(-50%) scale(1.1)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.transform = 'translateY(-50%) scale(1)'; }}
            >
              <ChevronLeft size={42} strokeWidth={2.5} />
            </button>

            <button
              onClick={handleNextPhoto}
              style={{
                position: 'fixed', right: '2rem', top: '50%', transform: 'translateY(-50%)',
                background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.1)', borderRadius: '50%',
                padding: '1.5rem', color: 'white', cursor: 'pointer', backdropFilter: 'blur(10px)',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', zIndex: 110, display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(234, 88, 12, 0.2)'; e.currentTarget.style.borderColor = '#F97316'; e.currentTarget.style.transform = 'translateY(-50%) scale(1.1)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.transform = 'translateY(-50%) scale(1)'; }}
            >
              <ChevronRight size={42} strokeWidth={2.5} />
            </button>

            <img
              src={selectedFace.photo_url.startsWith('http') ? selectedFace.photo_url : getPhotoUrl(selectedFace.photo_url)}
              style={{ maxHeight: '88vh', maxWidth: '88vw', borderRadius: '32px', boxShadow: '0 40px 100px -20px rgba(0, 0, 0, 0.8)', objectFit: 'contain', border: '2px solid rgba(254, 215, 170, 0.1)' }}
              onClick={e => e.stopPropagation()}
            />

            {/* Modal Footer Info */}
            <div style={{ position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)', background: 'rgba(234, 88, 12, 0.9)', padding: '0.75rem 2rem', borderRadius: '100px', color: 'white', fontWeight: '900', fontSize: '0.9rem', letterSpacing: '0.1em', backdropFilter: 'blur(8px)', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.5)', zIndex: 110 }}>
              SYNCHRONIZED ASSET | MATCH CONFIDENCE: {Math.round(selectedFace.confidence > 1 ? selectedFace.confidence : selectedFace.confidence * 100)}%
            </div>
          </div>
        </div>
      )}

      {/* Cinematic Manager Modal */}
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
              /* On small screens: fill the full viewport height minus safe areas */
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
              initialPhotos={faces.map(f => f.photo_url.startsWith('http') ? f.photo_url : getPhotoUrl(f.photo_url))}
              onClose={() => setShowMemories(false)}
              mode="modal"
              eventName={cluster?.event_name || cluster?.cluster_name || "Event Photos"}
            />
          </div>
        </div>
      )}

      {/* Collage Manager Modal */}
      {showCollage && (
        <CollageManager
          initialPhotos={allPhotos || faces.map(f => f.photo_url.startsWith('http') ? f.photo_url : getPhotoUrl(f.photo_url))}
          onClose={() => setShowCollage(false)}
          backLabel="Back to Clusters"
        />
      )}

      {/* Flipbook Manager Modal */}
      {showFlipbook && (
        <FlipbookManager
          initialPhotos={allPhotos || faces.map(f => f.photo_url.startsWith('http') ? f.photo_url : getPhotoUrl(f.photo_url))}
          onClose={() => setShowFlipbook(false)}
          backLabel="Back to Clusters"
          eventName={cluster?.event_name || cluster?.cluster_name || "Event Photos"}
        />
      )}
    </div>
  );
};

export default ClusterViewer;