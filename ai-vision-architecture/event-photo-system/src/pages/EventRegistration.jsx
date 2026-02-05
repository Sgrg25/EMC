import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Mail, Phone, Camera, CheckCircle, Download } from 'lucide-react';
import QRCode from 'qrcode';

function EventRegistration() {
  const [formData, setFormData] = useState({
    eventName: '',
    eventDate: '',
    eventTime: '',
    eventType: 'wedding',
    facility: '',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    photographyService: true,
    dataRetention: '3'
  });

  const [submitted, setSubmitted] = useState(false);
  const [eventId, setEventId] = useState(null);
  const [qrCodeUrl, setQrCodeUrl] = useState(null);
  const canvasRef = useRef(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const generateQRCode = async (eventId) => {
    try {
      // Generate URL with event ID
      const registrationUrl = `https://digitalnexusai.com?eventId=${eventId}`;
      
      // Generate QR code with high quality settings
      const qrDataUrl = await QRCode.toDataURL(registrationUrl, {
        width: 400,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'H' // High error correction
      });
      
      setQrCodeUrl(qrDataUrl);
    } catch (err) {
      console.error('QR Code generation error:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Generate event ID
    const newEventId = 'EVT-' + Date.now().toString(36).toUpperCase();
    setEventId(newEventId);
    
    // Generate QR code
    await generateQRCode(newEventId);
    
    setSubmitted(true);
    
    // In real implementation, this would call an API
    console.log('Event Registration Data:', formData);
  };

  const downloadQRCode = () => {
    if (qrCodeUrl) {
      const link = document.createElement('a');
      link.download = `event-qr-${eventId}.png`;
      link.href = qrCodeUrl;
      link.click();
    }
  };

  if (submitted) {
    return (
      <motion.div 
        className="page"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="card" style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
          <CheckCircle size={64} style={{ color: 'white', margin: '0 auto 1.5rem' }} />
          <h2 style={{ fontSize: '2rem', fontWeight: '700', marginBottom: '1rem' }}>
            Event Created Successfully!
          </h2>
          <p style={{ color: 'var(--color-text-dim)', marginBottom: '2rem' }}>
            Your event has been registered. Share this QR code with attendees for registration.
          </p>
          
          <div style={{ 
            background: 'white', 
            padding: '2rem', 
            borderRadius: '12px',
            display: 'inline-block',
            margin: '0 auto 1.5rem'
          }}>
            {qrCodeUrl && (
              <img 
                src={qrCodeUrl} 
                alt="Event QR Code" 
                style={{ display: 'block', width: '300px', height: '300px' }}
              />
            )}
            <p style={{ 
              marginTop: '1rem', 
              fontFamily: 'var(--font-mono)', 
              color: 'black',
              fontWeight: '700',
              fontSize: '0.9rem'
            }}>
              {eventId}
            </p>
          </div>

          <button 
            className="btn btn-primary" 
            onClick={downloadQRCode}
            style={{ marginBottom: '2rem' }}
          >
            <Download size={20} />
            Download QR Code
          </button>

          <div style={{ 
            background: 'var(--color-bg)', 
            padding: '1.5rem', 
            borderRadius: '8px',
            marginTop: '2rem',
            textAlign: 'left'
          }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
              Next Steps:
            </h3>
            <ol style={{ paddingLeft: '1.5rem', color: 'var(--color-text-dim)' }}>
              <li style={{ marginBottom: '0.5rem' }}>Share the QR code at event entrance for attendee registration</li>
              <li style={{ marginBottom: '0.5rem' }}>Attendees scan and provide their selfie + contact info</li>
              <li style={{ marginBottom: '0.5rem' }}>Upload event photos within 1-2 days after the event</li>
              <li>System will process and distribute photos automatically</li>
            </ol>
          </div>

          <div style={{ 
            background: 'var(--color-bg)', 
            padding: '1.5rem', 
            borderRadius: '8px',
            marginTop: '1.5rem',
            textAlign: 'left'
          }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
              Registration URL:
            </h3>
            <p style={{ 
              fontFamily: 'var(--font-mono)', 
              fontSize: '0.9rem',
              color: 'var(--color-primary)',
              wordBreak: 'break-all'
            }}>
              https://digitalnexusai.com?eventId={eventId}
            </p>
          </div>

          <button 
            className="btn btn-primary" 
            style={{ marginTop: '2rem' }}
            onClick={() => {
              setSubmitted(false);
              setEventId(null);
              setQrCodeUrl(null);
            }}
          >
            Create Another Event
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
        <h1 className="page-title">Create Event</h1>
        <p className="page-description">
          Register a new event to enable AI-powered photo recognition and automated distribution
        </p>
      </div>

      <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">
              <Camera size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
              Event Name
            </label>
            <input
              type="text"
              name="eventName"
              className="form-input"
              placeholder="e.g., Sarah & John's Wedding"
              value={formData.eventName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">
                <Calendar size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
                Event Date
              </label>
              <input
                type="date"
                name="eventDate"
                className="form-input"
                value={formData.eventDate}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Event Time</label>
              <input
                type="time"
                name="eventTime"
                className="form-input"
                value={formData.eventTime}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Event Type</label>
              <select
                name="eventType"
                className="form-select"
                value={formData.eventType}
                onChange={handleChange}
                required
              >
                <option value="wedding">Wedding</option>
                <option value="birthday">Birthday Party</option>
                <option value="corporate">Corporate Event</option>
                <option value="conference">Conference</option>
                <option value="graduation">Graduation</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">
                <MapPin size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
                Facility/Venue
              </label>
              <input
                type="text"
                name="facility"
                className="form-input"
                placeholder="e.g., Grand Ballroom, EMC Hall A"
                value={formData.facility}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Event Owner Name</label>
            <input
              type="text"
              name="ownerName"
              className="form-input"
              placeholder="Full name of event organizer"
              value={formData.ownerName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">
                <Mail size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
                Email
              </label>
              <input
                type="email"
                name="ownerEmail"
                className="form-input"
                placeholder="owner@example.com"
                value={formData.ownerEmail}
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
                name="ownerPhone"
                className="form-input"
                placeholder="+673 XXX XXXX"
                value={formData.ownerPhone}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Data Retention Period</label>
            <select
              name="dataRetention"
              className="form-select"
              value={formData.dataRetention}
              onChange={handleChange}
              required
            >
              <option value="2">2 days (Quick cleanup)</option>
              <option value="3">3 days (Recommended)</option>
              <option value="4">4 days (Extended)</option>
              <option value="7">7 days (Maximum)</option>
            </select>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-dim)', marginTop: '0.5rem' }}>
              All event data and photos will be automatically deleted after this period
            </p>
          </div>

          <div className="form-checkbox-group">
            <input
              type="checkbox"
              id="photographyService"
              name="photographyService"
              className="form-checkbox"
              checked={formData.photographyService}
              onChange={handleChange}
            />
            <label htmlFor="photographyService" className="form-checkbox-label">
              <strong>Enable AI Photography Service</strong>
              <br />
              <span style={{ fontSize: '0.875rem', color: 'var(--color-text-dim)' }}>
                Automatically recognize and distribute photos to registered attendees
              </span>
            </label>
          </div>

          <div className="alert alert-warning">
            <span>⚠️</span>
            <div>
              <strong>Privacy Notice:</strong> By creating this event, you acknowledge that facial recognition 
              will be used to process attendee photos. All attendees will provide explicit consent during registration.
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
            <Camera size={20} />
            Create Event & Generate QR Code
          </button>
        </form>
      </div>
    </motion.div>
  );
}

export default EventRegistration;
