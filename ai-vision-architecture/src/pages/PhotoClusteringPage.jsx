import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, Play, CheckCircle, Database, Server,
  RefreshCw, Camera, Users, Image as ImageIcon,
  ChevronRight, MapPin, Calendar, User, Zap
} from 'lucide-react';
import '../landing.css';
import HeroBackground from '../components/landing/HeroBackground';
import { trainingAPI, organizerAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { getEventCover } from '../utils/eventConstants';

// --- Constants ---

const GlassCard = ({ children, className = "", style = {}, onClick }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className={`glass-card ${className}`}
    onClick={onClick}
    style={{
      background: 'rgba(255, 255, 255, 0.03)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(255, 255, 255, 0.05)',
      boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.2)',
      borderRadius: '24px',
      overflow: 'hidden',
      ...style
    }}
  >
    {children}
  </motion.div>
);

const StatBadge = ({ icon: Icon, label, value, color = "#38bdf8" }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: '1rem',
    background: 'rgba(255,255,255,0.03)',
    padding: '1.25rem',
    borderRadius: '16px',
    border: '1px solid rgba(255,255,255,0.05)'
  }}>
    <div style={{
      width: '40px', height: '40px', borderRadius: '10px',
      background: `rgba(${color === '#38bdf8' ? '56, 189, 248' : '16, 185, 129'}, 0.1)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <Icon size={20} color={color} />
    </div>
    <div>
      <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#fff', lineHeight: 1.1 }}>{value}</div>
      <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.5)', marginTop: '0.25rem' }}>{label}</div>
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
  }, [selectedEventId, events]); // Added 'events' to dependency array for robustness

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

  const eventCover = selectedEvent ? getEventCover(selectedEvent.id) : null;

  return (
    <div className="landing-page" style={{ minHeight: '100vh', padding: 0, position: 'relative' }}>
      {/* Background Layer */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 0 }}>
        <HeroBackground />
        {eventCover && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            transition={{ duration: 1.5 }}
            style={{
              position: 'absolute', inset: 0,
              backgroundImage: `url(${eventCover})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              mixBlendMode: 'overlay',
            }}
          />
        )}
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.6)' }} />
      </div>

      {/* AILoader removed for localized progress bar */}

      <div className="container" style={{ paddingTop: '120px', paddingBottom: '4rem', position: 'relative', zIndex: 10, maxWidth: '1200px' }}>

        {/* Header */}
        <div style={{ marginBottom: '3rem', textAlign: 'center' }}>
          <h1 style={{ fontSize: '3rem', fontWeight: '800', lineHeight: 1.1, marginBottom: '1rem', background: 'linear-gradient(to right, #fff, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Photo Clustering
          </h1>
          <p style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.6)', maxWidth: '600px', margin: '0 auto' }}>
            Organize your event photos into smart albums using face recognition.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '2rem' }}>

          {/* Left Column: Controls & Stats */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <GlassCard style={{ padding: '2rem' }}>
              <div style={{ marginBottom: '2rem' }}>
                <label style={{ display: 'block', color: 'rgba(255,255,255,0.7)', marginBottom: '0.75rem', fontSize: '0.9rem' }}>Select Event</label>
                <select
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '1rem',
                    outline: 'none'
                  }}
                >
                  <option value="" style={{ color: '#000' }}>Choose Event...</option>
                  {events.map(e => (
                    <option key={e.id} value={e.id} style={{ color: '#000' }}>{e.name}</option>
                  ))}
                </select>
              </div>

              {selectedEvent && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
                  <StatBadge label="Total Photos" value={selectedEvent.photo_count || 0} icon={ImageIcon} />
                  <StatBadge label="Faces Found" value={selectedEvent.face_count || 0} icon={Users} />
                  <StatBadge label="Albums Created" value={selectedEvent.cluster_count || 0} icon={Brain} color="#a855f7" />
                  <StatBadge
                    label="Status"
                    value={status === 'complete' ? 'Ready' : status === 'processing' ? 'Processing' : 'Idle'}
                    icon={status === 'complete' ? CheckCircle : status === 'processing' ? RefreshCw : Server}
                    color={status === 'complete' ? '#10b981' : status === 'processing' ? '#f59e0b' : '#94a3b8'}
                  />
                </div>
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
                </div>
              </GlassCard>
            )}

            <GlassCard style={{ padding: '1.5rem', background: 'rgba(56, 189, 248, 0.05)', border: '1px solid rgba(56, 189, 248, 0.1)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                <Zap size={20} color="#38bdf8" />
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#fff' }}>How it works</h3>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>
                Our system analyzes all uploaded photos, detects faces, and groups them into unique identities. This allows you to privately share specific albums with attendees.
              </p>
            </GlassCard>
          </div>

        </div>
      </div>
    </div>
  );
};

export default PhotoClusteringPage;
