import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getClusterList, getTrainingMetrics } from '../../../utils/photoClusteringApi';
import ClusterCard from './ClusterCard';
import './ClusterGrid.css';
import Sidebar from '../../layout/Sidebar';
import Footer from '../../layout/Footer';
import HeroBackground from '../../landing/HeroBackground';
import { Search, ChevronDown, ChevronLeft, AlertCircle, Loader2 } from 'lucide-react';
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
  const { eventId: eventIdParam } = useParams();
  const eventId = eventIdProp || eventIdParam || 1; // Default to event ID 1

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
    <div className="landing-page">
      <HeroBackground />
      {/* Sidebar is provided by AppLayout */}

      <div style={{ position: 'relative', zIndex: 10, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <div className="container" style={{ padding: '6rem 2rem 4rem' }}>

          {/* Header */}
          <div style={{ marginBottom: '3rem' }}>
            <Link to="/photo-clustering" style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: 'var(--color-text-dim)',
              marginBottom: '1.5rem',
              textDecoration: 'none',
              fontWeight: '600',
              fontSize: '0.9rem'
            }}>
              <ChevronLeft size={16} /> RETURN_TO_DASHBOARD
            </Link>

            <div className="hero-badge" style={{ marginBottom: '1.5rem', display: 'inline-block' }}>
              SYSTEM_LEVEL // CLUSTER_VIEW
            </div>

            <h1 style={{
              fontSize: '3.5rem',
              fontWeight: '800',
              letterSpacing: '-0.04em',
              lineHeight: 1,
              marginBottom: '1rem',
              color: 'var(--color-text)'
            }}>
              Identified Clusters
            </h1>
            <p style={{ color: 'var(--color-text-dim)', fontSize: '1.25rem', maxWidth: '600px' }}>
              Review and manage recognized identity groups from the neural vector space.
            </p>
          </div>

          {/* Error State */}
          {error && (
            <div style={{
              padding: '2rem',
              border: '2px solid #ef4444',
              background: '#fef2f2',
              color: '#b91c1c',
              marginBottom: '2rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem'
            }}>
              <AlertCircle size={24} />
              <div>
                <div style={{ fontWeight: 'bold' }}>ERROR_LOADING_CLUSTERS</div>
                <div>{error}</div>
              </div>
            </div>
          )}

          {/* Loading / Training State */}
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
              <div className="loading-spinner" style={{ borderTopColor: '#000', borderLeftColor: '#000' }}></div>
            </div>
          ) : trainingState.inProgress ? (
            <div style={{
              padding: '4rem',
              border: '2px solid #000',
              background: '#fff',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              boxShadow: '4px 4px 0px 0px #000'
            }}>
              <Loader2 className="animate-spin" size={48} style={{ marginBottom: '1.5rem' }} />
              <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem', fontFamily: 'Space Mono, monospace' }}>
                TRAINING_IN_PROGRESS
              </h3>
              <p style={{ color: '#666', marginBottom: '2rem', maxWidth: '500px' }}>
                The neural network is currently analyzing photos and grouping identities. This may take a few minutes depending on the dataset size.
              </p>

              {/* Progress Bar */}
              <div style={{ width: '100%', maxWidth: '400px', height: '24px', border: '2px solid #000', padding: '2px', marginBottom: '1rem' }}>
                <div style={{
                  width: `${trainingState.progress}%`,
                  height: '100%',
                  background: '#000',
                  transition: 'width 0.5s ease-out'
                }} />
              </div>
              <div style={{ fontFamily: 'Space Mono, monospace', fontWeight: 'bold' }}>
                {trainingState.progress}% COMPLETE
              </div>
            </div>
          ) : (
            <>
              {/* Controls Bar & Content */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1.5rem',
                marginBottom: '2.5rem',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                padding: '1.5rem',
                borderRadius: '12px',
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ flex: 1, minWidth: '300px', position: 'relative' }}>
                  <Search size={20} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                  <input
                    type="text"
                    placeholder="SEARCH_IDENTITIES..."
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem 0.75rem 2.5rem',
                      border: '1px solid var(--color-border)',
                      fontFamily: 'inherit',
                      background: 'var(--color-bg)',
                      color: 'var(--color-text)',
                      borderRadius: '8px',
                      outline: 'none',
                      fontSize: '0.9rem'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span style={{ fontFamily: 'Space Mono, monospace', fontWeight: 'bold', fontSize: '0.9rem' }}>SORT_BY:</span>
                  <div style={{ position: 'relative' }}>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      style={{
                        appearance: 'none',
                        padding: '0.75rem 2.5rem 0.75rem 1rem',
                        border: '2px solid #000',
                        background: '#fff',
                        fontFamily: 'Space Mono, monospace',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        fontSize: '0.9rem',
                        minWidth: '180px'
                      }}
                    >
                      <option value="faces">FACE_COUNT (DESC)</option>
                      <option value="name">NAME (A-Z)</option>
                    </select>
                    <ChevronDown size={16} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                  </div>
                </div>
              </div>

              {clusters.length === 0 ? (
                <div style={{
                  padding: '4rem',
                  textAlign: 'center',
                  border: '2px dashed #000',
                  background: '#f9f9f9'
                }}>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>NO_CLUSTERS_FOUND</h3>
                  <p style={{ color: '#666', marginBottom: '2rem' }}>No identity clusters have been generated for this event yet.</p>
                  <Link to="/photo-clustering" style={{
                    display: 'inline-block',
                    padding: '1rem 2rem',
                    background: '#000',
                    color: '#fff',
                    textDecoration: 'none',
                    fontWeight: 'bold',
                    fontFamily: 'Space Mono, monospace'
                  }}>
                    INITIATE_TRAINING
                  </Link>
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: '1rem', fontFamily: 'Space Mono, monospace', color: '#666', fontSize: '0.9rem' }}>
                    DISPLAYING {sortedClusters.length} OF {clusters.length} IDENTITIES
                  </div>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '1rem',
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
        <div style={{ marginTop: 'auto' }}>
          <Footer />
        </div>
      </div>
    </div>
  );
};

export default ClusterGrid;
