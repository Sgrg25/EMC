import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Camera, User, Mail, Phone, Shield, CheckCircle } from 'lucide-react';

function AttendeeRegistration() {
  const [formData, setFormData] = useState({
    eventId: '',
    fullName: '',
    email: '',
    phone: '',
    consent: false
  });

  const [selfie, setSelfie] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      });
      
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
        setVideoReady(false);
      }
    } catch (err) {
      alert('Unable to access camera. Please ensure camera permissions are granted.');
      console.error('Camera error:', err);
    }
  };

  const handleVideoLoaded = () => {
    setVideoReady(true);
  };

  const captureSelfie = () => {
    if (videoRef.current && canvasRef.current && videoReady) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const context = canvas.getContext('2d');
      
      // Flip the image horizontally to match the mirror view
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
      
      // Draw the video frame to canvas
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Reset transform
      context.setTransform(1, 0, 0, 1, 0, 0);
      
      // Get image data
      const imageData = canvas.toDataURL('image/jpeg', 0.9);
      setSelfie(imageData);
      
      // Stop camera
      stopCamera();
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setVideoReady(false);
  };

  const retakeSelfie = () => {
    setSelfie(null);
    startCamera();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selfie) {
      alert('Please capture your selfie before submitting');
      return;
    }
    
    // In real implementation, this would upload to server
    const registrationId = 'REG-' + Date.now().toString(36).toUpperCase();
    console.log('Attendee Registration:', { ...formData, selfie, registrationId });
    setSubmitted(true);
  };

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  if (submitted) {
    return (
      <motion.div 
        className="page"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="card" style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
          <CheckCircle size={64} style={{ color: 'var(--color-primary)', margin: '0 auto 1.5rem' }} />
          <h2 style={{ fontSize: '2rem', fontWeight: '700', marginBottom: '1rem' }}>
            Registration Successful!
          </h2>
          <p style={{ color: 'var(--color-text-dim)', marginBottom: '2rem' }}>
            You're all set! Our AI system will automatically identify you in event photos and send them to your registered email/WhatsApp.
          </p>
          
          <div style={{ 
            background: 'var(--color-bg)', 
            padding: '1.5rem', 
            borderRadius: '8px',
            textAlign: 'left'
          }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
              What happens next:
            </h3>
            <ol style={{ paddingLeft: '1.5rem', color: 'var(--color-text-dim)' }}>
              <li style={{ marginBottom: '0.5rem' }}>Enjoy the event - no need to worry about photos!</li>
              <li style={{ marginBottom: '0.5rem' }}>Our AI will scan all uploaded photos for your face</li>
              <li style={{ marginBottom: '0.5rem' }}>Within 1-2 days, you'll receive your personalized photo collection</li>
              <li>Download and keep your memories forever</li>
            </ol>
          </div>

          <div className="alert alert-success" style={{ marginTop: '2rem' }}>
            <Shield size={20} />
            <div style={{ textAlign: 'left' }}>
              <strong>Privacy Protected:</strong> Your facial data is encrypted and will be deleted within the specified retention period.
            </div>
          </div>

          <button 
            className="btn btn-primary" 
            style={{ marginTop: '2rem' }}
            onClick={() => {
              setSubmitted(false);
              setSelfie(null);
              setFormData({
                eventId: '',
                fullName: '',
                email: '',
                phone: '',
                consent: false
              });
            }}
          >
            Register Another Attendee
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      className="page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="page-header">
        <h1 className="page-title">Attendee Registration</h1>
        <p className="page-description">
          Register for an event to receive your personalized photo collection via AI recognition
        </p>
      </div>

      <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Event ID / Scan QR Code</label>
            <input
              type="text"
              name="eventId"
              className="form-input"
              placeholder="e.g., EVT-ABC123 or scan event QR code"
              value={formData.eventId}
              onChange={handleChange}
              required
            />
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-dim)', marginTop: '0.5rem' }}>
              Enter the event ID or scan the QR code provided at the event entrance
            </p>
          </div>

          <div className="form-group">
            <label className="form-label">
              <User size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
              Full Name
            </label>
            <input
              type="text"
              name="fullName"
              className="form-input"
              placeholder="Your full name"
              value={formData.fullName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">
                <Mail size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
                Email Address
              </label>
              <input
                type="email"
                name="email"
                className="form-input"
                placeholder="your@email.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                <Phone size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
                WhatsApp Number
              </label>
              <input
                type="tel"
                name="phone"
                className="form-input"
                placeholder="+673 XXX XXXX"
                value={formData.phone}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              <Camera size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
              Capture Selfie for AI Recognition
            </label>
            
            {!selfie && !cameraActive && (
              <div className="upload-zone" onClick={startCamera}>
                <Camera className="upload-icon" />
                <div className="upload-text">Click to start camera</div>
                <div className="upload-hint">We'll use this to identify you in event photos</div>
              </div>
            )}

            {cameraActive && (
              <div style={{ position: 'relative', background: 'var(--color-bg)', borderRadius: '12px', overflow: 'hidden' }}>
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline
                  muted
                  onLoadedMetadata={handleVideoLoaded}
                  style={{ 
                    width: '100%',
                    display: 'block',
                    transform: 'scaleX(-1)', // Mirror effect
                    minHeight: '300px',
                    backgroundColor: '#000'
                  }}
                />
                {!videoReady && (
                  <div style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    color: 'var(--color-text-dim)',
                    fontSize: '1rem'
                  }}>
                    Loading camera...
                  </div>
                )}
                <div style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  padding: '1.5rem',
                  display: 'flex',
                  gap: '1rem',
                  justifyContent: 'center',
                  background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)'
                }}>
                  <button 
                    type="button"
                    className="btn btn-primary"
                    onClick={captureSelfie}
                    disabled={!videoReady}
                  >
                    <Camera size={20} />
                    Capture Photo
                  </button>
                  <button 
                    type="button"
                    className="btn btn-secondary"
                    onClick={stopCamera}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {selfie && (
              <div>
                <img 
                  src={selfie} 
                  alt="Captured selfie" 
                  style={{ 
                    width: '100%', 
                    borderRadius: '12px',
                    marginBottom: '1rem',
                    border: '2px solid var(--color-primary)'
                  }} 
                />
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={retakeSelfie}
                >
                  <Camera size={20} />
                  Retake Photo
                </button>
              </div>
            )}

            <canvas ref={canvasRef} style={{ display: 'none' }} />
          </div>

          <div className="form-checkbox-group">
            <input
              type="checkbox"
              id="consent"
              name="consent"
              className="form-checkbox"
              checked={formData.consent}
              onChange={handleChange}
              required
            />
            <label htmlFor="consent" className="form-checkbox-label">
              <strong>I consent to facial recognition processing</strong>
              <br />
              <span style={{ fontSize: '0.875rem', color: 'var(--color-text-dim)' }}>
                I understand that my facial image will be used solely to identify me in event photos. 
                My data will be encrypted and deleted within the event's retention period. I can request 
                data deletion at any time.
              </span>
            </label>
          </div>

          <div className="alert alert-warning">
            <Shield size={20} />
            <div>
              <strong>Privacy & Data Protection:</strong> Your facial recognition data is encrypted, 
              stored securely, and will be automatically deleted after the event's retention period 
              (typically 2-4 days). We comply with GDPR and local data protection regulations.
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '1rem' }}
            disabled={!selfie || !formData.consent}
          >
            <User size={20} />
            Complete Registration
          </button>
        </form>
      </div>
    </motion.div>
  );
}

export default AttendeeRegistration;
