import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, Play, CheckCircle, Database, Server,
  RefreshCw, Camera, Users, Image as ImageIcon,
  ChevronRight, MapPin, Calendar, User, Zap, ArrowLeft, Loader2
} from 'lucide-react';
import '../landing.css';
import { trainingAPI, organizerAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { getEventCover } from '../utils/eventConstants';

// --- Reusable "Mature SaaS" Components ---

const SkeletonMetric = () => (
  <div style={{
    background: '#FFF7ED', padding: '1rem', borderRadius: '12px', border: '1px solid #FFEDD5', display: 'flex', gap: '1rem', alignItems: 'center'
  }}>
    <div className="animate-pulse" style={{ width: '36px', height: '36px', background: '#FFEDD5', borderRadius: '8px' }} />
    <div style={{ flex: 1 }}>
      <div className="animate-pulse" style={{ height: '20px', width: '60%', background: '#FFEDD5', borderRadius: '4px', marginBottom: '0.25rem' }} />
      <div className="animate-pulse" style={{ height: '12px', width: '40%', background: '#FFEDD5', borderRadius: '4px' }} />
    </div>
  </div>
);

const AIProcessingVisualizer = () => (
  <div style={{
    width: '100%', height: '140px',
    background: 'linear-gradient(180deg, rgba(249, 115, 22, 0.08) 0%, rgba(249, 115, 22, 0) 100%)',
    borderBottom: '1.5px solid #FED7AA',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    position: 'relative', overflow: 'hidden', marginBottom: '2.5rem',
    borderRadius: '24px'
  }}>
    <div style={{ position: 'absolute', width: '100%', height: '2px', background: '#F97316', top: '50%', boxShadow: '0 0 20px rgba(249, 115, 22, 0.4)' }}>
      <motion.div
        animate={{ x: ['-100%', '100%'] }}
        transition={{ repeat: Infinity, duration: 2.5, ease: "linear" }}
        style={{ width: '30%', height: '100%', background: 'linear-gradient(90deg, transparent, #fff, transparent)', opacity: 0.6 }}
      />
    </div>
    <div style={{ display: 'flex', gap: '4rem', zIndex: 1 }}>
      {[1, 2, 3].map(i => (
        <motion.div
          key={i}
          animate={{ scale: [1, 1.25, 1], opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 2, delay: i * 0.4 }}
          style={{
            width: '14px', height: '14px',
            background: '#F97316', borderRadius: '50%',
            boxShadow: '0 0 15px rgba(249, 115, 22, 0.5)'
          }}
        />
      ))}
    </div>
    <div style={{ position: 'absolute', bottom: '12px', fontSize: '0.8rem', color: '#F97316', letterSpacing: '0.15em', fontWeight: '800', textTransform: 'uppercase' }}>
      Neural Engine Active
    </div>
  </div>
);

const StandardCard = ({ children, className = "", style = {}, onClick }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className={`standard-card ${className}`}
    onClick={onClick}
    style={{
      background: 'white',
      border: '1.5px solid #FED7AA',
      borderRadius: '24px',
      padding: '2.5rem',
      boxShadow: '0 10px 25px -5px rgba(249, 115, 22, 0.08)',
      overflow: 'hidden',
      position: 'relative',
      ...style
    }}
  >
    {children}
  </motion.div>
);

const MetricItem = ({ icon: Icon, label, value, color = "#F97316" }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: '1.25rem',
    background: 'white',
    padding: '1.25rem',
    borderRadius: '16px',
    border: '1.5px solid #FED7AA',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    cursor: 'default'
  }}
    onMouseEnter={(e) => {
      e.currentTarget.style.borderColor = '#F97316';
      e.currentTarget.style.transform = 'translateY(-2px)';
      e.currentTarget.style.boxShadow = '0 4px 12px rgba(249, 115, 22, 0.1)';
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.borderColor = '#FED7AA';
      e.currentTarget.style.transform = 'translateY(0)';
      e.currentTarget.style.boxShadow = 'none';
    }}
  >
    <div style={{
      width: '42px', height: '42px', borderRadius: '10px',
      background: 'white',
      border: '1.2px solid #FFEDD5',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: color,
      boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
    }}>
      <Icon size={20} />
    </div>
    <div>
      <div style={{ fontSize: '1.25rem', fontWeight: '800', color: '#1E293B', lineHeight: 1.1 }}>{value}</div>
      <div style={{ fontSize: '0.8rem', color: '#F97316', marginTop: '0.2rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</div>
    </div>
  </div>
);

const SuccessModal = ({ isOpen, onClose }) => (
  <AnimatePresence>
    {isOpen && (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}>
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'rgba(15, 23, 42, 0.5)',
            backdropFilter: 'blur(10px)',
          }}
          onClick={onClose}
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 30 }}
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '480px',
            background: '#FFFFFF',
            borderRadius: '32px',
            padding: '3rem 2.5rem',
            textAlign: 'center',
            boxShadow: '0 25px 50px -12px rgba(249, 115, 22, 0.2)',
            border: '1.5px solid #FED7AA',
          }}
        >
          <div style={{
            width: '88px',
            height: '88px',
            background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 2rem',
            boxShadow: '0 15px 30px -5px rgba(249, 115, 22, 0.4)',
          }}>
            <CheckCircle size={44} color="white" strokeWidth={2.5} />
          </div>

          <h3 style={{
            fontSize: '1.8rem',
            fontWeight: '900',
            color: '#1E293B',
            marginBottom: '1rem',
            letterSpacing: '-0.03em',
            fontFamily: '"Outfit", sans-serif'
          }}>
            Success initiated
          </h3>

          <p style={{
            fontSize: '1.05rem',
            color: '#64748B',
            lineHeight: 1.6,
            marginBottom: '2.5rem',
            fontWeight: '500'
          }}>
            Photo clustering has been successfully initiated. <br></br>
            <br></br>
            Processing continues in the background. You'll receive an email notification once your albums are ready.
          </p>

          <button
            onClick={onClose}
            style={{
              padding: '1rem 3.5rem',
              background: 'white',
              color: '#F97316',
              border: '2px solid #F97316',
              borderRadius: '100px',
              fontSize: '1.1rem',
              fontWeight: '800',
              cursor: 'pointer',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: '0 4px 10px rgba(249, 115, 22, 0.15)',
              width: '100%'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0) scale(1)';
            }}
          >
            OK
          </button>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

const PhotoClusteringPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const deepEventId = searchParams.get('eventId');
  const { addToast } = useToast();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isClustering, setIsClustering] = useState(false);
  const [status, setStatus] = useState('idle');
  const [progress, setProgress] = useState({ percentage: '0%', processed: 0, total: 0 });
  const [showModal, setShowModal] = useState(false);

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
              const initialId = deepEventId || res.events[0].id;
              setSelectedEventId(initialId);
              const found = res.events.find(e => e.id.toString() === initialId.toString());
              if (found) setSelectedEvent(found);
            }
          }
        } catch (e) {
          addToast("Failed to fetch events", "error");
        }
      }
    };
    fetchEvents();
  }, [deepEventId]);

  useEffect(() => {
    if (selectedEventId) {
      const event = events.find(e => e.id.toString() === selectedEventId.toString());
      setSelectedEvent(event);
      checkEventStatus(selectedEventId);
    } else {
      setSelectedEvent(null);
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

      setSelectedEvent(prev => prev ? ({
        ...prev,
        photo_count: metrics.total_photos || metrics.totalPhotos || prev.photo_count,
        face_count: metrics.total_faces || metrics.totalFaces || prev.face_count,
        cluster_count: metrics.unique_identities || metrics.uniqueIdentities || prev.cluster_count
      }) : null);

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
        setShowModal(true);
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

            setSelectedEvent(prev => prev ? ({
              ...prev,
              photo_count: metrics.total_photos || metrics.totalPhotos || prev.photo_count,
              face_count: metrics.total_faces || metrics.totalFaces || prev.face_count,
              cluster_count: metrics.unique_identities || metrics.uniqueIdentities || prev.cluster_count
            }) : null);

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
      minHeight: '100vh',
      backgroundColor: '#FFFFFF',
      color: '#1E293B',
      fontFamily: '"Inter", -apple-system, sans-serif',
      position: 'relative',
      overflowX: 'hidden'
    }}>

      {/* Ambient Background */}
      <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundImage: 'radial-gradient(#FED7AA 1px, transparent 1px)', backgroundSize: '32px 32px', opacity: 0.3, pointerEvents: 'none', zIndex: 0 }}></div>
      <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', height: '600px', background: 'radial-gradient(50% 50% at 50% 0%, rgba(249, 115, 22, 0.08) 0%, transparent 100%)', pointerEvents: 'none', zIndex: 0 }} />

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
        </div>
        <div style={{ fontSize: '0.8rem', color: '#F97316', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          AI Vision Engine v2.0
        </div>
      </header>

      {/* Content Container */}
      <div style={{ padding: '5rem 2rem', maxWidth: '900px', margin: '0 auto', width: '100%', position: 'relative', zIndex: 1 }}>
        <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
          {isClustering ? (
            <AIProcessingVisualizer />
          ) : null}
          <h2 style={{ fontSize: '2.5rem', fontWeight: '900', color: '#1E293B', marginBottom: '1.25rem', letterSpacing: '-0.04em', fontFamily: '"Outfit", sans-serif' }}>
            {isClustering ? 'Analyzing Biometric Data...' : 'Identify & Group Guests'}
          </h2>
          <p style={{ fontSize: '1.15rem', color: '#64748B', maxWidth: '550px', margin: '0 auto', lineHeight: 1.6, fontWeight: '500' }}>
            {isClustering ? 'Our neural network is currently deep-scanning facial vectors and organizing clusters for personalized delivery.' : 'Leverage state-of-the-art vision models to automatically organize event photography into private albums for every guest.'}
          </p>
        </div>

        <StandardCard>
          {/* Selected Event Display */}
          {selectedEvent && (
            <div style={{
              marginBottom: '3rem',
              padding: '1.5rem',
              background: 'white',
              borderRadius: '16px',
              border: '1.5px solid #FED7AA',
              color: '#EA580C',
              fontWeight: '800',
              fontSize: '1.2rem',
              textAlign: 'center',
              boxShadow: '0 4px 12px rgba(249, 115, 22, 0.05)',
              fontFamily: '"Outfit", sans-serif'
            }}>
              {selectedEvent.name}
            </div>
          )}

          {/* Stats Grid with Skeleton State */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '3rem' }}>
            {selectedEvent ? (
              <>
                <MetricItem label="Total Photos" value={selectedEvent.photo_count || 0} icon={ImageIcon} color="#F97316" />
                <MetricItem label="Faces Found" value={selectedEvent.face_count || 0} icon={Users} color="#F97316" />
                <MetricItem label="Albums" value={selectedEvent.cluster_count || 0} icon={Database} color="#F97316" />
                <MetricItem
                  label="Status"
                  value={status === 'complete' ? 'Ready' : status === 'processing' ? 'Running' : 'Idle'}
                  icon={status === 'complete' ? CheckCircle : Server}
                  color={status === 'complete' ? '#22C55E' : '#F97316'}
                />
              </>
            ) : (
              <>
                <SkeletonMetric />
                <SkeletonMetric />
                <SkeletonMetric />
                <SkeletonMetric />
              </>
            )}
          </div>

          {/* Action Area */}
          <div style={{
            background: '#FFF7ED',
            borderRadius: '20px',
            padding: '3rem 2rem',
            border: '2px dashed #FED7AA',
            textAlign: 'center',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {isClustering ? (
              <div style={{ maxWidth: '450px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '1rem', fontWeight: '800', color: '#EA580C', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <span>Neural Sequence Progress</span>
                  <span>{progress.percentage}</span>
                </div>
                <div style={{ height: '12px', width: '100%', background: '#FFEDD5', borderRadius: '100px', overflow: 'hidden', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.05)' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: progress.percentage }}
                    transition={{ duration: 0.5 }}
                    style={{ height: '100%', background: 'linear-gradient(90deg, #F97316, #EA580C)', borderRadius: '100px' }}
                  />
                </div>
                <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: '#EA580C', fontWeight: '700', fontSize: '0.9rem' }}>
                  <Loader2 size={18} className="animate-spin" />
                  Analyzing Facial Vectors...
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
                <button
                  onClick={startClusteringProtocol}
                  disabled={!selectedEventId || status === 'complete'}
                  style={{
                    background: (!selectedEventId || status === 'complete') ? '#E2E8F0' : '#F97316',
                    color: (!selectedEventId || status === 'complete') ? '#94A3B8' : 'white',
                    border: 'none',
                    padding: '1.25rem 3.5rem',
                    borderRadius: '100px',
                    fontSize: '1.15rem',
                    fontWeight: '800',
                    cursor: (!selectedEventId || status === 'complete') ? 'not-allowed' : 'pointer',
                    boxShadow: (selectedEventId && status !== 'complete') ? '0 4px 10px rgba(249, 115, 22, 0.3)' : 'none',
                    display: 'flex', alignItems: 'center', gap: '1rem',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                  onMouseOver={(e) => {
                    if (!(!selectedEventId || status === 'complete')) {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 10px 20px rgba(249, 115, 22, 0.4)';
                    }
                  }}
                  onMouseOut={(e) => {
                    if (!(!selectedEventId || status === 'complete')) {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 10px rgba(249, 115, 22, 0.3)';
                    }
                  }}
                >
                  {status === 'complete' ? (
                    <> <CheckCircle size={22} strokeWidth={2.5} /> Processing Complete </>
                  ) : (
                    <> <Play size={22} fill="currentColor" /> Start Processing Chain </>
                  )}
                </button>
                <p style={{ fontSize: '0.9rem', color: '#F97316', fontWeight: '700', letterSpacing: '0.02em' }}>Neural optimization takes approximately 120 seconds.</p>
              </div>
            )}

            {status === 'complete' && !isClustering && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{ marginTop: '3rem', paddingTop: '3rem', borderTop: '1.5px solid #FED7AA' }}
              >
                <button
                  onClick={() => navigate(`/clusters/${selectedEventId}`)}
                  style={{
                    background: 'white',
                    border: '2.5px solid #F97316',
                    padding: '1.5rem 4rem',
                    borderRadius: '100px',
                    color: '#F97316',
                    fontSize: '1.25rem',
                    fontWeight: '900',
                    cursor: 'pointer',
                    display: 'inline-flex', alignItems: 'center', gap: '1rem',
                    boxShadow: '0 6px 15px rgba(249, 115, 22, 0.15)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    fontFamily: '"Outfit", sans-serif'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.transform = 'translateY(-3px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  View Generated Albums <ChevronRight size={28} strokeWidth={3} />
                </button>
              </motion.div>
            )}
          </div>
        </StandardCard>
      </div>

      <SuccessModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </div>
  );
};
export default PhotoClusteringPage;
