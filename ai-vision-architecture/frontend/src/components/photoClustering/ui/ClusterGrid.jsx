import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getClusterList, getTrainingMetrics } from '../../../utils/photoClusteringApi';
import ClusterCard from './ClusterCard';
import './ClusterGrid.css';
// Sidebar removed

import { Search, ChevronDown, ChevronLeft, AlertCircle, Loader2, Users, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';

/**
 * ClusterGrid Component
 * 
 * Displays a grid of face clusters for an event with filtering and sorting options.
 * Now supports real-time polling for training status.
 * 
 * @param {Object} props
 * @param {number} props.eventId - Optional event ID override (defaults to URL param)
 */
const ClusterGrid = ({ eventId: eventIdProp }) => {
  const navigate = useNavigate();
  const { eventId: eventIdParam } = useParams();
  const [derivedEventId, setDerivedEventId] = useState(eventIdProp || eventIdParam);

  useEffect(() => {
    if (!derivedEventId) {
      const storedUser = localStorage.getItem('organizer_user');
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        // We'll import organizerAPI dynamically or assume it's available via props/window if needed
        // But let's use a simpler approach if possible.
        // For now, I'll just check if there's a quick way to get events.
        // Let's assume we can fetch them.
      }
    }
  }, [eventIdProp, eventIdParam]);

  const eventId = derivedEventId;

  const [clusters, setClusters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState('faces'); // faces, name
  const [filterText, setFilterText] = useState('');

  // Training status state
  const [trainingState, setTrainingState] = useState({
    inProgress: false,
    progress: 0,
    status: ''
  });

  // Use ref to clear interval on unmount
  const pollIntervalRef = useRef(null);

  // Load clusters and check training status
  useEffect(() => {
    async function initializeGrid() {
      if (!eventId) {
        setError('No event ID provided. Please select an event from the dashboard.');
        setLoading(false);
        return;
      }
      console.log('🎯 ClusterGrid: Initializing for event:', eventId);
      setLoading(true);
      setError(null);

      try {
        // 1. Check if training is currently in progress
        const metrics = await getTrainingMetrics(eventId);
        console.log('📊 ClusterGrid: Training metrics:', metrics);

        if (metrics.trainingInProgress) {
          console.log('⏳ ClusterGrid: Training is in progress. Starting poller.');
          setTrainingState({
            inProgress: true,
            progress: parseInt(metrics.completionStatus) || 0,
            status: 'AI Model Training in Progress...'
          });
          setLoading(false); // Stop main loading spinner, show progress UI instead
          startPolling();
          return;
        }

        // 2. If not training, fetch existing clusters
        await fetchClusters();

      } catch (err) {
        console.error('❌ ClusterGrid: Initialization failed:', err);
        setError('Failed to load system status. Please try again later.');
        setLoading(false);
      }
    }

    initializeGrid();

    return () => stopPolling();
  }, [eventId]);

  const fetchClusters = async () => {
    try {
      const data = await getClusterList(eventId);
      console.log('✅ ClusterGrid: Loaded clusters:', data.clusters?.length);
      setClusters(data.clusters || []);
    } catch (err) {
      console.error('❌ ClusterGrid: Failed to fetch clusters:', err);
      // Don't set error here if we just want to show empty state
      // setError('Failed to load clusters.'); 
    } finally {
      setLoading(false);
    }
  };

  const startPolling = () => {
    stopPolling(); // Clear existing if any

    pollIntervalRef.current = setInterval(async () => {
      try {
        const metrics = await getTrainingMetrics(eventId);

        if (!metrics.trainingInProgress) {
          console.log('✅ ClusterGrid: Training completed!');
          stopPolling();
          setTrainingState(prev => ({ ...prev, inProgress: false, progress: 100 }));
          setLoading(true); // Briefly show loading while fetching clusters
          await fetchClusters();
        } else {
          setTrainingState({
            inProgress: true,
            progress: parseInt(metrics.completionStatus) || 0,
            status: 'Processing identities...'
          });
        }
      } catch (err) {
        console.error('⚠️ ClusterGrid: Polling error:', err);
        // Don't stop polling on transient errors
      }
    }, 3000); // Poll every 3 seconds
  };

  const stopPolling = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  };

  // Handle cluster name update
  const handleClusterUpdate = (updatedCluster) => {
    setClusters(clusters.map(cluster =>
      cluster.id === updatedCluster.id ? updatedCluster : cluster
    ));
  };

  // Filter clusters based on search text
  const filteredClusters = clusters.filter(cluster =>
    cluster.name.toLowerCase().includes(filterText.toLowerCase())
  );

  // Sort clusters based on selected sort option
  const sortedClusters = [...filteredClusters].sort((a, b) => {
    if (sortBy === 'faces') {
      return b.total_faces - a.total_faces;
    } else if (sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }
    return 0;
  });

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
      position: 'relative'
    }}>
      {/* Ambient Background Glow */}
      <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', height: '600px', background: 'radial-gradient(50% 50% at 50% 0%, rgba(249, 115, 22, 0.08) 0%, transparent 100%)', pointerEvents: 'none', zIndex: 0 }} />

      <div style={{ position: 'relative', zIndex: 10, flex: 1, display: 'flex', flexDirection: 'column' }}>

        {/* Header */}
        <header style={{
          padding: '1.5rem 2.5rem',
          borderBottom: '1.5px solid #FED7AA',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(12px)',
          position: 'sticky', top: 0, zIndex: 50,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <img
              src="/images/logo.png"
              alt="Logo"
              style={{ height: '40px', width: 'auto', objectFit: 'contain' }}
            />
            <button
              onClick={() => navigate(-1)}
              style={{
                padding: '0.35rem 0.8rem',
                borderRadius: '100px',
                backgroundColor: '#F97316',
                color: 'white',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 10px rgba(249, 115, 22, 0.3)',
                cursor: 'pointer',
                fontSize: '0.75rem',
                fontWeight: '700',
                marginLeft: '0.5rem'
              }}
              title="Go Back"
            >
              <ArrowLeft size={14} style={{ marginRight: '4px' }} /> Back
            </button>
            <div style={{ marginLeft: '1rem', borderLeft: '1.2px solid #FED7AA', paddingLeft: '1.5rem' }}>
              <h1 style={{ fontSize: '1.1rem', fontWeight: '900', color: '#1E293B', margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em', fontFamily: '"Outfit", sans-serif' }}>Identified Clusters</h1>
              <div style={{ fontSize: '0.7rem', color: '#F97316', fontWeight: '700', letterSpacing: '0.05em' }}>Event Ref: {eventId}</div>
            </div>
          </div>

          <div style={{
            fontSize: '0.8rem',
            color: '#EA580C',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            background: '#FFF7ED',
            padding: '0.6rem 1.25rem',
            borderRadius: '100px',
            border: '1.2px solid #FED7AA',
            fontWeight: '800',
            boxShadow: '0 2px 8px rgba(249, 115, 22, 0.05)'
          }}>
            <Users size={18} strokeWidth={2.5} />
            <span>{clusters.length} GROUPS DISCOVERED</span>
          </div>
        </header>

        <div className="container" style={{ padding: '3rem 2rem', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>

          {/* Error State */}
          {error && (
            <div style={{
              padding: '1.5rem',
              border: '1.5px solid #FED7AA',
              background: '#FFF7ED',
              borderRadius: '16px',
              color: '#EA580C',
              marginBottom: '2.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1.25rem',
              boxShadow: '0 10px 20px -5px rgba(249, 115, 22, 0.1)'
            }}>
              <AlertCircle size={28} strokeWidth={2.5} />
              <div>
                <div style={{ fontWeight: '800', fontSize: '1.1rem' }}>Processing Anomaly Detected</div>
                <div style={{ fontSize: '0.95rem', fontWeight: '500' }}>{error}</div>
              </div>
            </div>
          )}

          {/* Loading / Training State */}
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '10rem 0' }}>
              <div className="loading-spinner" style={{ borderTopColor: '#F97316', borderLeftColor: '#FED7AA', width: '50px', height: '50px', borderWidth: '4px' }}></div>
            </div>
          ) : trainingState.inProgress ? (
            <div style={{
              padding: '5rem 3rem',
              border: '1.5px solid #FED7AA',
              borderRadius: '32px',
              background: 'white',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              boxShadow: '0 25px 50px -12px rgba(249, 115, 22, 0.1)',
              maxWidth: '700px',
              margin: '2rem auto'
            }}>
              <div style={{ position: 'relative', marginBottom: '2.5rem' }}>
                <div style={{ position: 'absolute', inset: '-15px', borderRadius: '50%', border: '2px dashed #FED7AA', animation: 'spin 10s linear infinite' }}></div>
                <div style={{
                  position: 'relative',
                  width: '100px', height: '100px',
                  background: '#FFF7ED',
                  borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '2px solid #FED7AA'
                }}>
                  <Loader2 className="animate-spin" size={48} color="#F97316" strokeWidth={2.5} />
                </div>
              </div>

              <h3 style={{ fontSize: '2rem', fontWeight: '900', marginBottom: '1rem', color: '#1E293B', fontFamily: '"Outfit", sans-serif' }}>
                Neural Training Active
              </h3>
              <p style={{ color: '#64748B', marginBottom: '3rem', maxWidth: '450px', fontSize: '1.1rem', fontWeight: '500', lineHeight: 1.6 }}>
                Our vision models are precision-mapping facial identities across your event photography.
              </p>

              {/* Progress Bar */}
              <div style={{ width: '100%', maxWidth: '450px', height: '12px', background: '#FFF7ED', borderRadius: '100px', overflow: 'hidden', marginBottom: '1.5rem', border: '1.2px solid #FFEDD5', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.05)' }}>
                <div style={{
                  width: `${trainingState.progress}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #F97316, #EA580C)',
                  transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
                  borderRadius: '100px'
                }} />
              </div>
              <div style={{ fontWeight: '900', color: '#F97316', fontSize: '1.1rem', letterSpacing: '0.05em' }}>
                {trainingState.progress}% OPTIMIZED
              </div>
            </div>
          ) : (
            <>
              {/* Controls Bar */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '2rem',
                marginBottom: '3rem',
                background: 'white',
                border: '1.5px solid #FED7AA',
                padding: '1.25rem',
                borderRadius: '20px',
                boxShadow: '0 10px 25px -5px rgba(249, 115, 22, 0.05)'
              }}>
                <div style={{ flex: 1, minWidth: '320px', position: 'relative' }}>
                  <Search size={22} style={{ position: 'absolute', left: '1.25rem', top: '50%', transform: 'translateY(-50%)', color: '#F97316', opacity: 0.7 }} />
                  <input
                    type="text"
                    placeholder="Search identified guests..."
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.85rem 1.25rem 0.85rem 3.5rem',
                      border: '1.5px solid #FFF7ED',
                      fontFamily: 'inherit',
                      background: '#FFF7ED',
                      color: '#1E293B',
                      borderRadius: '14px',
                      outline: 'none',
                      fontSize: '1rem',
                      fontWeight: '600',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#F97316';
                      e.target.style.background = 'white';
                      e.target.style.boxShadow = '0 0 0 4px rgba(249, 115, 22, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#FFF7ED';
                      e.target.style.background = '#FFF7ED';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                  <span style={{ fontSize: '0.9rem', color: '#EA580C', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Sort Sequence:</span>
                  <div style={{ position: 'relative' }}>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      style={{
                        appearance: 'none',
                        padding: '0.85rem 3.5rem 0.85rem 1.5rem',
                        border: '1.5px solid #FFF7ED',
                        background: '#FFF7ED',
                        color: '#EA580C',
                        borderRadius: '14px',
                        cursor: 'pointer',
                        fontSize: '0.95rem',
                        fontWeight: '800',
                        minWidth: '200px',
                        outline: 'none',
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => e.target.style.borderColor = '#F97316'}
                      onMouseOut={(e) => e.target.style.borderColor = '#FFF7ED'}
                    >
                      <option value="faces">Highest Density</option>
                      <option value="name">Alpha Sequence (A-Z)</option>
                    </select>
                    <ChevronDown size={18} style={{ position: 'absolute', right: '1.25rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#F97316' }} />
                  </div>
                </div>
              </div>

              {clusters.length === 0 ? (
                <div style={{
                  padding: '8rem 2rem',
                  textAlign: 'center',
                  border: '2px dashed #FED7AA',
                  borderRadius: '32px',
                  background: 'white',
                  boxShadow: '0 15px 35px -10px rgba(249, 115, 22, 0.05)'
                }}>
                  <div style={{ width: '96px', height: '96px', background: '#FFF7ED', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 2rem', border: '1.5px solid #FED7AA' }}>
                    <Users size={40} color="#F97316" strokeWidth={2.5} />
                  </div>
                  <h3 style={{ fontSize: '1.75rem', fontWeight: '900', marginBottom: '1rem', color: '#1E293B', fontFamily: '"Outfit", sans-serif' }}>Zero Clusters Detected</h3>
                  <p style={{ color: '#64748B', marginBottom: '3rem', maxWidth: '450px', margin: '0 auto 3rem', fontSize: '1.1rem', fontWeight: '500', lineHeight: 1.6 }}>No neural groups have been synthesized for this event yet. Initiate processing to begin discovery.</p>
                  <Link to="/photo-clustering" style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '1.25rem 3rem',
                    background: 'white',
                    color: '#F97316',
                    textDecoration: 'none',
                    fontWeight: '900',
                    borderRadius: '100px',
                    fontSize: '1.1rem',
                    border: '2.5px solid #F97316',
                    boxShadow: '0 6px 15px rgba(249, 115, 22, 0.12)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.transform = 'translateY(-3px)';
                      e.currentTarget.style.backgroundColor = 'rgba(249, 115, 22, 0.05)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.backgroundColor = 'white';
                    }}
                  >
                    Synthesize Clusters
                  </Link>
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.95rem', color: '#F97316', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Mapping {sortedClusters.length} synthesized identities
                    </span>
                  </div>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '1.5rem',
                    width: '100%'
                  }}>
                    {sortedClusters.map(cluster => (
                      <div key={cluster.id} style={{ minWidth: 0 }}>
                        <ClusterCard
                          cluster={cluster}
                          onClusterUpdated={handleClusterUpdate}
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

        </div>

      </div>
    </div>
  );
};

export default ClusterGrid;
