import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, Play, CheckCircle, Database, Server,
  RefreshCw, Camera, Users, Image as ImageIcon,
  ChevronRight, MapPin, Calendar, User, Zap, ArrowLeft
} from 'lucide-react';
import '../landing.css';
import { trainingAPI, organizerAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { getEventCover } from '../utils/eventConstants';

<<<<<<< HEAD
// --- Constants ---
=======

// --- Reusable "Mature SaaS" Components (Locally Defined for now) ---
>>>>>>> 6cd8ddb (Feature : Collage)

const StandardCard = ({ children, className = "", style = {}, onClick }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className={`standard-card ${className}`}
    onClick={onClick}
    style={{
      background: 'white',
      border: '1px solid #E2E8F0',
      borderRadius: '16px',
      padding: '2rem',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
      overflow: 'hidden',
      ...style
    }}
  >
    {children}
  </motion.div>
);

const MetricItem = ({ icon: Icon, label, value, color = "#6366F1" }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: '1rem',
    background: '#F8FAFC',
    padding: '1rem',
    borderRadius: '12px',
    border: '1px solid #E2E8F0'
  }}>
    <div style={{
      width: '36px', height: '36px', borderRadius: '8px',
      background: 'white',
      border: '1px solid #E2E8F0',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: color
    }}>
      <Icon size={18} />
    </div>
    <div>
      <div style={{ fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', lineHeight: 1.1 }}>{value}</div>
      <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.1rem', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.02em' }}>{label}</div>
    </div>
  </div>
);

const PhotoClusteringPage = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isClustering, setIsClustering] = useState(false);
  const [status, setStatus] = useState('idle');
  const [progress, setProgress] = useState({ percentage: '0%', processed: 0, total: 0 });

  useEffect(() => {
    const fetchEvents = async () => {
      const userStr = localStorage.getItem('organizer_user');
      if (userStr) {
        const user = JSON.parse(userStr);
        try {
          const res = await organizerAPI.getEvents(user.id);
          if (res.status === 'success') {
            setEvents(res.events);
            if (res.events.length > 0) {
              setSelectedEventId(res.events[0].id);
              setSelectedEvent(res.events[0]);
            }
          }
        } catch (e) {
          addToast("Failed to fetch events", "error");
        }
      }
    };
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      const event = events.find(e => e.id.toString() === selectedEventId.toString());
      setSelectedEvent(event);
      checkEventStatus(selectedEventId);
    }
  }, [selectedEventId, events]);

  const checkEventStatus = async (eventId) => {
    if (!eventId || status === 'processing') return;
    try {
      const metrics = await trainingAPI.getMetrics(eventId);
      const inProgress = metrics.training_in_progress || metrics.trainingInProgress;
      const uniqueIds = metrics.unique_identities || metrics.uniqueIdentities || 0;
      const percentage = metrics.completion_status || '0%';
      setProgress(prev => ({
        ...prev,
        total: metrics.total_photos || metrics.totalPhotos || 0,
        processed: metrics.photos_processed || metrics.photosProcessed || 0,
        percentage: percentage
      }));

      if (inProgress) {
        setStatus('processing');
        setIsClustering(true);
      } else if (uniqueIds > 0) {
        setStatus('complete');
      } else {
        setStatus('idle');
      }
    } catch (e) {
      console.error("Failed to check status", e);
    }
  };

  const startClusteringProtocol = async () => {
    if (!selectedEventId) {
      addToast("Please select an event.", "error");
      return;
    }

    setIsClustering(true);
    setStatus('processing');

    try {
      const result = await trainingAPI.startTraining(selectedEventId);
      if (result.status === 'success' || result.success === true) {
        addToast("Processing started...", "success");
        const pollInterval = setInterval(async () => {
          try {
            const metrics = await trainingAPI.getMetrics(selectedEventId);
            const inProgress = metrics.training_in_progress || metrics.trainingInProgress;
            const percentage = metrics.completion_status || '0%';

            setProgress({
              percentage,
              processed: metrics.photos_processed || 0,
              total: metrics.total_photos || 0
            });

            if (!inProgress) {
              clearInterval(pollInterval);
              setIsClustering(false);
              setStatus('complete');
              addToast("Processing complete.", "success");
            }
          } catch (err) {
            console.error("Polling error", err);
          }
        }, 1000);
      } else {
        throw new Error(result.message || "Unknown error");
      }
    } catch (error) {
      setIsClustering(false);
      setStatus('idle');
      addToast("Failed: " + error.message, "error");
    }
  };


  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflowY: 'auto',
      backgroundColor: '#F8FAFC',
      backgroundImage: 'radial-gradient(#CBD5E1 1.5px, transparent 1.5px)',
      backgroundSize: '24px 24px',
      color: '#1E293B',
      fontFamily: '"Inter", -apple-system, sans-serif',
      position: 'relative'
    }}>

      {/* Ambient Glows */}
      <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', height: '500px', background: 'radial-gradient(50% 50% at 50% 0%, rgba(99, 102, 241, 0.1) 0%, transparent 100%)', pointerEvents: 'none', zIndex: 0 }} />

      {/* Header */}
      <header style={{
        padding: '1rem 2rem',
        borderBottom: '1px solid #E2E8F0',
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(12px)',
        position: 'sticky', top: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {/* Back button logic might need adjustment if Sidebar provides navigation, but keeping for now */}
          <Link to="/organizer/dashboard" style={{ padding: '0.5rem', borderRadius: '8px', color: '#64748B', display: 'flex' }}>
            <ArrowLeft size={20} />
          </Link>
          <h1 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1E293B', margin: 0 }}>Processing & Clustering</h1>
        </div>
        <div style={{ fontSize: '0.9rem', color: '#64748B' }}>
          AI Vision Engine v2.0
        </div>
      </header>

      {/* Main Content */}
      <div style={{ flex: 1, padding: '3rem 2rem', maxWidth: '1000px', margin: '0 auto', width: '100%', position: 'relative', zIndex: 1 }}>

        {/* ... (existing content: Icon, Title, StandardCard, etc.) ... */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <div style={{ width: '64px', height: '64px', background: 'white', borderRadius: '16px', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
            <Brain size={32} color="#6366F1" />
          </div>
          <h2 style={{ fontSize: '2rem', fontWeight: '800', color: '#1E293B', marginBottom: '1rem', letterSpacing: '-0.02em' }}>Identify & Group Guests</h2>
          <p style={{ fontSize: '1.1rem', color: '#64748B', maxWidth: '500px', margin: '0 auto', lineHeight: 1.6 }}>
            Run our advanced facial recognition model to automatically sort event photos into personalized albums.
          </p>
        </div>

        <StandardCard>
          {/* ... (rest of the card content) ... */}
          {/* Event Selector */}
          <div style={{ marginBottom: '2.5rem' }}>
            {/* ... */}
            <label style={{ display: 'block', color: '#475569', fontSize: '0.9rem', fontWeight: '600', marginBottom: '0.75rem' }}>Select Event to Process</label>
            <div style={{ position: 'relative' }}>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '1rem',
                  paddingRight: '2.5rem',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '12px',
                  color: '#1E293B',
                  fontSize: '1rem',
                  outline: 'none',
                  appearance: 'none',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                <option value="">Choose an event...</option>
                {events.map(e => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
              <ChevronRight size={20} color="#64748B" style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%) rotate(90deg)', pointerEvents: 'none' }} />
            </div>
          </div>

          {/* Stats Grid */}
          {selectedEvent && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem', marginBottom: '2.5rem' }}>
              <MetricItem label="Total Photos" value={selectedEvent.photo_count || 0} icon={ImageIcon} color="#3B82F6" />
              <MetricItem label="Faces Found" value={selectedEvent.face_count || 0} icon={Users} color="#8B5CF6" />
              <MetricItem label="Albums" value={selectedEvent.cluster_count || 0} icon={Database} color="#EC4899" />
              <MetricItem
                label="Status"
                value={status === 'complete' ? 'Ready' : status === 'processing' ? 'Running' : 'Idle'}
                icon={status === 'complete' ? CheckCircle : Server}
                color={status === 'complete' ? '#10B981' : '#64748B'}
              />
            </div>
          )}

          {/* Action Area */}
          <div style={{ background: '#F8FAFC', borderRadius: '12px', padding: '2rem', border: '1px dashed #E2E8F0', textAlign: 'center' }}>
            {isClustering ? (
              <div style={{ maxWidth: '400px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.9rem', fontWeight: '500', color: '#475569' }}>
                  <span>Processing Biometrics...</span>
                  <span style={{ color: '#6366F1' }}>{progress.percentage}</span>
                </div>
                <div style={{ height: '8px', width: '100%', background: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: progress.percentage }}
                    transition={{ duration: 0.5 }}
                    style={{ height: '100%', background: '#6366F1', borderRadius: '4px' }}
                  />
                </div>
<<<<<<< HEAD
              )}
              <button
                className="btn-primary"
                onClick={startClusteringProtocol}
                disabled={isClustering || !selectedEventId || (progress.total === 0 && status !== 'processing')}
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  opacity: (isClustering || !selectedEventId || (progress.total === 0 && status !== 'processing')) ? 0.7 : 1,
                  marginBottom: '1rem'
                }}
              >
                {isClustering ? (
                  <>Processing Batch...</>
                ) : (
                  <><Play size={18} fill="currentColor" style={{ marginRight: '0.5rem' }} /> Start Processing</>
                )}
              </button>

              {progress.total === 0 && selectedEventId && !isClustering && (
                <div style={{
                  padding: '1rem',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.2)',
                  borderRadius: '12px',
                  color: '#fca5a5',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  marginBottom: '1.5rem',
                  marginTop: '0.5rem'
                }}>
                  <ImageIcon size={18} />
                  <span>No photos found for this event. Please upload photos before processing.</span>
                </div>
              )}

              {isClustering && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{ width: '100%' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                    <span style={{ color: 'rgba(255,255,255,0.6)' }}>Neural Clustering Progress</span>
                    <span style={{ color: '#38bdf8', fontWeight: '700' }}>{progress.percentage}</span>
                  </div>
                  <div style={{ height: '8px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: progress.percentage }}
                      transition={{ duration: 0.5 }}
                      style={{ height: '100%', background: 'linear-gradient(90deg, #38bdf8, #818cf8)', borderRadius: '10px' }}
                    />
                  </div>
                  <div style={{ marginTop: '0.5rem', textAlign: 'center', fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)' }}>
                    Processed {progress.processed} of {progress.total} assets
                  </div>
                </motion.div>
              )}
              {status === 'complete' && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: '1.5rem' }}
                  style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '1rem', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#10b981' }}>
                    <CheckCircle size={20} />
                    <span style={{ fontWeight: '500' }}>Processing Complete</span>
                  </div>
                  <button
                    onClick={() => navigate(`/clusters/${selectedEventId}`)}
                    style={{ background: '#10b981', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', color: '#000', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}
                  >
                    View Albums <ChevronRight size={16} />
                  </button>
                </motion.div>
              )}
            </GlassCard>
          </div>

          {/* Right Column: Event Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {selectedEvent && (
              <GlassCard style={{ padding: '1.5rem' }}>
                <h3 style={{ fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'rgba(255,255,255,0.5)', marginBottom: '1rem' }}>Event Details</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', marginBottom: '0.25rem' }}>Location</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fff', fontWeight: '500' }}>
                      <MapPin size={16} color="#38bdf8" /> {selectedEvent.location || 'N/A'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', marginBottom: '0.25rem' }}>Date</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fff', fontWeight: '500' }}>
                      <Calendar size={16} color="#38bdf8" /> {selectedEvent.date || 'N/A'}
                    </div>
                  </div>
=======
                <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#94A3B8' }}>
                  Analyzing {progress.processed} of {progress.total} items
>>>>>>> 6cd8ddb (Feature : Collage)
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                <button
                  onClick={startClusteringProtocol}
                  disabled={!selectedEventId}
                  style={{
                    background: selectedEventId ? 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)' : '#E2E8F0',
                    color: selectedEventId ? 'white' : '#94A3B8',
                    border: 'none',
                    padding: '1rem 2.5rem',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    fontWeight: '600',
                    cursor: selectedEventId ? 'pointer' : 'not-allowed',
                    boxShadow: selectedEventId ? '0 10px 15px -3px rgba(79, 70, 229, 0.3)' : 'none',
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    transition: 'all 0.2s'
                  }}
                >
                  <Play size={20} fill="currentColor" /> Start Processing Chain
                </button>
                <p style={{ fontSize: '0.85rem', color: '#94A3B8' }}>Estimated time: ~2 mins depending on load.</p>
              </div>
            )}

            {status === 'complete' && !isClustering && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ marginTop: '2rem', paddingTop: '2rem', borderTop: '1px solid #E2E8F0' }}
              >
                <button
                  onClick={() => navigate(`/clusters/${selectedEventId}`)}
                  style={{
                    background: 'white',
                    border: '1px solid #CBD5E1',
                    padding: '0.75rem 1.5rem',
                    borderRadius: '8px',
                    color: '#334155',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'inline-flex', alignItems: 'center', gap: '0.5rem'
                  }}
                >
                  View Generated Albums <ChevronRight size={16} />
                </button>
              </motion.div>
            )}
          </div>
        </StandardCard>

      </div>
    </div>

  );
};

export default PhotoClusteringPage;
