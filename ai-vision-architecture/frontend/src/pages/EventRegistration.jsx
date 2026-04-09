import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Calendar, MapPin, Mail, Phone, Camera, CheckCircle,
    Download, QrCode, Shield, ArrowLeft, Settings,
    Share2, X, CreditCard, Smartphone, Zap, Globe, Instagram,
    Clock, ChevronDown, Home, XCircle
} from 'lucide-react';
import QRCode from 'qrcode';
import { Link, useNavigate } from 'react-router-dom';
import '../landing.css';
import { getEventCover } from '../utils/eventConstants';
import { authAPI, eventAPI, organizerAPI } from '../services/api.js';
import { useToast } from '../context/ToastContext';
import PaymentView from '../components/PaymentView';
import { validateEmail, validateEmailList } from '../utils/validation';

// --- Shared Components (Mature SaaS) ---

const ValidationErrorOverlay = ({ message, onClose }) => (
    <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(4px)',
            zIndex: 9999,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '2.5rem'
        }}
    >
        <motion.div
            initial={{ scale: 0.95, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            style={{
                backgroundColor: 'white',
                borderRadius: '24px',
                padding: '1.5rem 2rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1.5rem',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                border: '1px solid #FEE2E2',
                maxWidth: '420px',
                width: '100%',
                height: 'fit-content',
                position: 'relative'
            }}
        >
            <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#FEE2E2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#EF4444',
                flexShrink: 0
            }}>
                <XCircle size={36} strokeWidth={2.5} />
            </div>
            <div style={{ flex: 1 }}>
                <h3 style={{
                    color: '#EF4444',
                    fontSize: '1.5rem',
                    fontWeight: '800',
                    margin: '0 0 4px 0',
                    fontFamily: '"Outfit", sans-serif'
                }}>Error</h3>
                <p style={{
                    color: '#64748B',
                    fontSize: '1.05rem',
                    fontWeight: '600',
                    margin: 0,
                    lineHeight: '1.4'
                }}>{message || "Please Fill All The Details"}</p>
            </div>
        </motion.div>
    </motion.div>
);

const StandardCard = ({ children, style = {} }) => (
    <div style={{
        background: 'white',
        border: '1px solid #E2E8F0',
        borderRadius: '16px',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
        overflow: 'hidden',
        ...style
    }}>
        {children}
    </div>
);

const BackgroundDecoration = () => (
    <div style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <div style={{
            position: 'absolute', width: '100%', height: '100%',
            backgroundImage: 'radial-gradient(#CBD5E1 1.5px, transparent 1.5px)',
            backgroundSize: '24px 24px', opacity: 0.4
        }} />
        <div style={{
            position: 'absolute', top: '-10%', left: '50%', transform: 'translateX(-50%)',
            width: '120%', height: '600px',
            background: 'radial-gradient(50% 50% at 50% 50%, rgba(99, 102, 241, 0.12) 0%, transparent 100%)',
            zIndex: 0
        }} />
        <div style={{
            position: 'absolute', bottom: '-10%', right: '-10%', width: '800px', height: '800px',
            background: 'radial-gradient(50% 50% at 50% 50%, rgba(139, 92, 246, 0.08) 0%, transparent 100%)',
            zIndex: 0
        }} />
    </div>
);

function EventRegistration() {
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [activeTab, setActiveTab] = useState(0);
    const [photographers, setPhotographers] = useState([]);

    const getTomorrowDateString = () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        return tomorrow.toISOString().split('T')[0];
    };

    const [formData, setFormData] = useState({
        eventName: '',
        eventDate: getTomorrowDateString(),
        eventTime: '18:00',
        eventType: '',
        facility: '',
        ownerName: '',
        ownerEmail: '',
        ownerPhone: '',
        dataRetention: '3',
        photographerId: '',
        photographerIds: [],
        requireConsent: true,
        eventSize: '1-300'
    });

    const [submitted, setSubmitted] = useState(false);
    const [eventId, setEventId] = useState(null);
    const [eventDbId, setEventDbId] = useState(null); // Integer ID for API calls
    const [qrCodeUrl, setQrCodeUrl] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [inviteEmails, setInviteEmails] = useState('');
    const [isSendingInvites, setIsSendingInvites] = useState(false);
    const [showInviteSuccessModal, setShowInviteSuccessModal] = useState(false);
    const [showPayment, setShowPayment] = useState(false);
    const [bannerUrl, setBannerUrl] = useState(null);
    const [showError, setShowError] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [showSuccess, setShowSuccess] = useState(false);
    const [showSuccessBanner, setShowSuccessBanner] = useState(true);
    const [showLocationsDropdown, setShowLocationsDropdown] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [submitAttempted, setSubmitAttempted] = useState(false);
    const [inviteErrors, setInviteErrors] = useState([]);

    const inputRef = React.useRef(null);
    const autocompleteRef = React.useRef(null);

    useEffect(() => {
        // The user did not provide the maps API key in the prompt, so use a placeholder
        const API_KEY = "AIzaSyAokgmhlbu87bJZnsm_gHpKeIarBngoJp4";

        if (!API_KEY || API_KEY === "YOUR_GOOGLE_MAPS_API_KEY") {
            console.warn("Google Maps Autocomplete: Please provide your API key.");
        }

        if (window.google && window.google.maps && window.google.maps.places) {
            initAutocomplete();
            return;
        }

        const scriptId = 'google-maps-script';
        if (!document.getElementById(scriptId)) {
            const script = document.createElement('script');
            script.id = scriptId;
            script.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&libraries=places`;
            script.async = true;
            script.defer = true;
            script.onload = initAutocomplete;
            document.head.appendChild(script);
        } else {
            document.getElementById(scriptId).addEventListener('load', initAutocomplete);
        }

        function initAutocomplete() {
            if (!inputRef.current) return;
            autocompleteRef.current = new window.google.maps.places.Autocomplete(inputRef.current, {
                types: ['establishment', 'geocode'],
            });

            autocompleteRef.current.addListener('place_changed', () => {
                const place = autocompleteRef.current.getPlace();
                if (place && (place.name || place.formatted_address)) {
                    setFormData(prev => ({
                        ...prev,
                        facility: place.formatted_address || place.name
                    }));
                }
            });
        }
    }, []);

    const validateEventTime = () => {
        if (!formData.eventDate || !formData.eventTime) return { isPastDate: false, isPastTime: false };

        const now = new Date();
        const [year, month, day] = formData.eventDate.split('-').map(Number);
        const [hours, minutes] = formData.eventTime.split(':').map(Number);

        // Create date objects for comparison in local time
        const selectedDateTime = new Date(year, month - 1, day, hours, minutes);
        const todayAtMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const selectedDateAtMidnight = new Date(year, month - 1, day);

        return {
            isPastDate: selectedDateAtMidnight < todayAtMidnight,
            isPastTime: selectedDateTime < now
        };
    };

    const { isPastDate, isPastTime } = validateEventTime();

    const nameHasError = submitAttempted && !formData.eventName;
    const dateHasError = (submitAttempted && !formData.eventDate) || isPastDate;
    const timeHasError = (submitAttempted && !formData.eventTime) || isPastTime;
    const venueHasError = submitAttempted && !formData.facility;
    const typeHasError = submitAttempted && !formData.eventType;

    useEffect(() => {
        if (showSuccess || submitted) {
            const timer = setTimeout(() => {
                setShowSuccessBanner(false);
            }, 4000);
            return () => clearTimeout(timer);
        }
    }, [showSuccess, submitted]);


    const locations = [
        "Hotel Grand",
        "Hotel Simson",
        "Hotel Royal",
        "Hotel Holiday Inn"
    ];

    useEffect(() => {
        const fetchPhotographers = async () => {
            try {
                const { organizerAPI } = await import('../services/api.js');
                const result = await organizerAPI.getPhotographers();
                if (result?.status === 'success') {
                    setPhotographers(result.photographers || []);
                }
            } catch (err) {
                console.error('Failed to fetch photographers:', err);
            }
        };
        fetchPhotographers();
    }, []);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleTabClick = (targetTabIdx) => {
        if (targetTabIdx === 1 && activeTab === 0) {
            setSubmitAttempted(true);
            if (!formData.eventName || !formData.eventDate || !formData.facility || !formData.eventType || isPastDate || isPastTime) {
                setErrorMessage("Please fill all required fields.");
                setShowError(true);
                return;
            }
        }
        setActiveTab(targetTabIdx);
    };

    const generateQRCode = async (eventId) => {
        try {
            const registrationUrl = `${window.location.origin}/attendee-registration?eventId=${eventId}`;
            const qrDataUrl = await QRCode.toDataURL(registrationUrl, {
                width: 400,
                margin: 2,
                color: {
                    dark: '#000000',
                    light: '#FFFFFF'
                },
                errorCorrectionLevel: 'H'
            });
            setQrCodeUrl(qrDataUrl);
        } catch (err) {
            console.error('QR Code generation error:', err);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (activeTab === 0) setSubmitAttempted(true);

        // Professional Validation Check
        if (activeTab === 0 && (!formData.eventName || !formData.eventDate || !formData.facility || !formData.eventType)) {
            setErrorMessage("Please fill all required fields.");
            setShowError(true);
            return;
        }

        if (activeTab === 0 && isPastDate) {
            setErrorMessage("Event date cannot be in the past.");
            setShowError(true);
            return;
        }

        if (activeTab === 0 && isPastTime) {
            setErrorMessage("Event time cannot be in the past.");
            setShowError(true);
            return;
        }

        if (activeTab === 1 && !validateEmail(formData.ownerEmail)) {
            setErrorMessage("Please enter a complete and valid email address.");
            setShowError(true);
            return;
        }

        if (activeTab === 1 && (!formData.ownerPhone || !/^\d{10}$/.test(formData.ownerPhone))) {
            setErrorMessage("Please enter a valid 10-digit phone number.");
            setShowError(true);
            return;
        }

        if (activeTab < 1) {
            setActiveTab(activeTab + 1);
            return;
        }
        setShowPayment(true);
    };

    const handlePaymentSuccess = async (billingData) => {
        setIsSubmitting(true);
        setError(null);

        try {
            const { eventAPI } = await import('../services/api.js');
            const result = await eventAPI.create({
                name: formData.eventName,
                date: formData.eventDate,
                time: formData.eventTime,
                type: formData.eventType,
                facility: formData.facility,
                owner_name: formData.ownerName,
                owner_email: formData.ownerEmail,
                owner_phone: formData.ownerPhone,
                data_retention: formData.dataRetention,
                eventSize: formData.eventSize,
                photographer_id: formData.photographerIds[0] || '',
                photographer_ids: JSON.stringify(formData.photographerIds),
                // Transaction/Billing details
                billing_email: billingData?.email || '',
                billing_name: billingData?.fullName || '',
                street_address: billingData?.streetAddress || '',
                city: billingData?.city || '',
                state: billingData?.state || '',
                pincode: billingData?.pincode || '',
                amount: billingData?.amount || '0',
                owner_phone: billingData?.phone || formData.ownerPhone || ''
            });

            const newEventId = result?.event_uuid || result?.event_id || result?.id || 'EVT-' + Date.now().toString(36).toUpperCase();
            setEventId(newEventId);

            if (result?.id && typeof result.id === 'number') {
                setEventDbId(result.id);
            } else if (!isNaN(parseInt(result?.id))) {
                setEventDbId(parseInt(result.id));
            }

            // Save dummy setting for the frontend attendee registration flow
            localStorage.setItem(`requireConsent_${newEventId}`, formData.requireConsent);

            // Always generate QR code client-side (reliable, no filesystem dependency)
            await generateQRCode(newEventId);

            if (result?.banner_path) {
                setBannerUrl(`https://api.digitalnexusai.com${result.banner_path}`);
            } else {
                // Fallback: derive banner from event name
                const { getFinalEventCover } = await import('../utils/eventConstants');
                const cover = getFinalEventCover({ name: formData.eventName });
                if (cover && !cover.startsWith('http')) {
                    setBannerUrl(`https://api.digitalnexusai.com${cover}`);
                } else {
                    setBannerUrl(cover);
                }
            }


            addToast('Payment successful! Event created.', 'success');
            setSubmitted(true);
            setShowSuccess(true);
            // navigate(`/organizer/event/${newEventId}/upload`);
            setIsSubmitting(false);
        } catch (err) {
            console.error('Event creation error:', err);
            addToast(err.message || 'Failed to create event. Starting in offline mode.', 'error');
            const newEventId = 'EVT-' + Date.now().toString(36).toUpperCase();
            localStorage.setItem(`requireConsent_${newEventId}`, formData.requireConsent);
            setEventId(newEventId);
            setSubmitted(true);
            setShowSuccess(true);
            // navigate(`/organizer/event/${newEventId}/upload`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleShare = async () => {
        const shareData = {
            title: formData.eventName,
            text: `Join our event: ${formData.eventName}`,
            url: `${window.location.origin}/attendee-registration?eventId=${eventId}`
        };

        try {
            if (navigator.share) {
                await navigator.share(shareData);
            } else {
                await navigator.clipboard.writeText(shareData.url);
                addToast('Link copied to clipboard!', 'success');
            }
        } catch (err) {
            console.error('Sharing failed', err);
        }
    };

    const cardRef = React.useRef(null);
    const posterRef = React.useRef(null);
    const hiddenPosterRef = React.useRef(null);

    const downloadQRCode = async () => {
        if (!hiddenPosterRef.current) return;

        setIsDownloading(true);
        addToast('Generating high-quality poster...', 'info');

        try {
            const htmlToImage = await import('html-to-image');

            // Adding a small delay to ensure fonts and images are fully rendered
            await new Promise(resolve => setTimeout(resolve, 1000));

            const dataUrl = await htmlToImage.toPng(hiddenPosterRef.current, {
                cacheBust: true,
                pixelRatio: 2.0,
                style: {
                    transform: 'none', // Reset any CSS transforms that might interfere
                },
                filter: (node) => {
                    const isIgnored = node.getAttribute?.('data-html2canvas-ignore') === 'true';
                    return !isIgnored;
                }
            });

            const link = document.createElement('a');
            link.download = `event-poster-${eventId || 'download'}.png`;
            link.href = dataUrl;
            link.click();
            addToast('Poster downloaded successfully!', 'success');
        } catch (err) {
            console.error('Poster generation failed', err);
            addToast('Poster generation failed. Downloading QR Code instead.', 'error');

            // Fallback to QR only
            if (qrCodeUrl) {
                const link = document.createElement('a');
                link.download = `event-qr-${eventId || 'download'}.png`;
                link.href = qrCodeUrl;
                link.click();
            }
        } finally {
            setIsDownloading(false);
        }
    };

    // --- Success UI (Step 1688 Redesign) ---
    if (submitted || showSuccess) {
        return (
            <div style={{
                minHeight: '80vh',
                backgroundColor: '#FFFFFF',
                fontFamily: '"Inter", sans-serif',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative'
            }}>
                {/* Header with Logo and Home */}
                <header className="er-header" style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    padding: '1.5rem 2.5rem',
                    backgroundColor: 'white',
                    zIndex: 20
                }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                        {/* logo removed */}
                    </div>
                    <button
                        onClick={() => navigate('/')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            backgroundColor: '#F97316',
                            color: 'white',
                            padding: '0.6rem 1.25rem',
                            borderRadius: '10px',
                            border: 'none',
                            fontWeight: '700',
                            fontSize: '0.9rem',
                            cursor: 'pointer'
                        }}
                    >
                        <Home size={18} /> Home
                    </button>
                </header>
                <style>
                    {`
                        .er-container * {
                            box-sizing: border-box !important;
                        }

                        @media (max-width: 1024px) {
                            .er-container { padding: 2rem 2.5rem !important; }
                        }
                        @media (max-width: 768px) {
                            .er-header { padding: 1rem 1.25rem !important; }
                            .er-container { padding: 1rem 0 !important; width: 100% !important; max-width: 100% !important; }
                            .er-title { font-size: 1.8rem !important; padding: 0 1rem !important; }
                            .er-card { 
                                padding: 1.25rem !important; 
                                border-radius: 0 !important; 
                                width: 100% !important;
                                max-width: 100% !important;
                                margin: 0 !important;
                                box-sizing: border-box !important;
                                background-color: transparent !important;
                                border: none !important;
                                boxShadow: none !important;
                                box-shadow: none !important;
                            }
                            .er-grid-2col { grid-template-columns: 1fr !important; gap: 1.25rem !important; width: 100% !important; }
                            .er-button-row { flex-direction: column !important; gap: 1.5rem !important; padding: 0 1rem !important; }
                            .er-button-row button { min-width: 100% !important; width: 100% !important; }
                            .er-tab-btn { font-size: 1.1rem !important; }
                            .er-tabs { padding: 0 1rem !important; }
                            
                            /* Force inputs/selects to respect container width */
                            .er-card input, .er-card select, .er-card textarea {
                                width: 100% !important;
                                max-width: 100% !important;
                                box-sizing: border-box !important;
                                padding-left: 2.8rem !important;
                                padding-right: 0.75rem !important;
                                min-width: 0 !important;
                                display: block !important;
                            }

                            .er-card input[type="text"], .er-card select {
                                padding-left: 1rem !important;
                            }

                            /* Occasion Type / Venue dropdown fixes */
                            .er-card select {
                                background-position: right 0.75rem center !important;
                            }
                            
                            /* Adjust icon spacing for mobile icons */
                            .er-card div[style*="position: relative"] svg:not(.lucide-chevron-down) {
                                left: 0.75rem !important;
                            }

                            .success-outer-pad { padding: 1.5rem 1rem !important; }
                            .success-flex { flex-direction: column !important; gap: 2rem !important; }
                            .success-right-col { padding-top: 0 !important; }
                            .success-qr-card { min-height: 320px !important; }
                            .success-event-title { font-size: 1.8rem !important; }
                            .success-actions { max-width: 100% !important; }
                            .success-header { padding: 1rem 1.25rem !important; }
                            .success-banner { min-width: 100px !important; }
                        }
                        @media (max-width: 480px) {
                            .success-event-title { font-size: 1.5rem !important; }
                            .success-actions-row { flex-direction: column !important; }
                        }
                    `}
                </style>

                <div className="success-outer-pad" style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '2rem 4rem',
                    maxWidth: '1200px',
                    margin: '0 auto',
                    width: '100%',
                    position: 'relative'
                }}>
                    {/* Floating Success Banner */}
                    <AnimatePresence>
                        {showSuccessBanner && (
                            <motion.div
                                initial={{ opacity: 0, y: -20, x: 20 }}
                                animate={{ opacity: 1, y: 0, x: 0 }}
                                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.3 } }}
                                style={{
                                    position: 'absolute',
                                    top: '0',
                                    right: '0',
                                    backgroundColor: '#FFFFFF',
                                    border: '1.5px solid #22C55E',
                                    borderRadius: '12px',
                                    padding: '1rem 1.5rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '1rem',
                                    zIndex: 100,
                                    minWidth: '280px',
                                    boxShadow: '0 10px 15px -3px rgba(34, 197, 94, 0.1)'
                                }}
                            >
                                <CheckCircle size={28} color="#22C55E" strokeWidth={2.5} />
                                <div>
                                    <h4 style={{ margin: 0, color: '#22C55E', fontWeight: '800', fontSize: '1.1rem' }}>Success</h4>
                                    <p style={{ margin: 0, color: '#22C55E', fontSize: '0.85rem', fontWeight: '600' }}>Your Payment Was Successful</p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div className="success-flex" style={{ display: 'flex', gap: '4rem', width: '100%', alignItems: 'stretch' }}>
                        {/* Left Column: Event Media & Summary */}
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                            <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1E293B', marginBottom: '1.5rem' }}>Event Created</h2>

                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                style={{
                                    width: '100%',
                                    aspectRatio: '4/3',
                                    borderRadius: '20px',
                                    overflow: 'hidden',
                                    marginBottom: '2rem',
                                    boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)'
                                }}
                            >
                                {bannerUrl ? (
                                    <img src={bannerUrl} alt="Event" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                    <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #FFEDD5 0%, #FED7AA 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Camera size={64} color="#F97316" opacity={0.5} />
                                    </div>
                                )}
                            </motion.div>

                            <h1 className="success-event-title" style={{ fontSize: '2.5rem', fontWeight: '800', color: '#000', marginBottom: '0.5rem' }}>
                                {formData.eventName}
                            </h1>
                            <p style={{ fontSize: '1.2rem', fontWeight: '700', color: '#1E293B', marginBottom: formData.facility ? '1rem' : '3rem' }}>
                                {formData.eventDate ? new Date(formData.eventDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : ""}, {formData.eventTime}
                            </p>

                            {formData.facility && (
                                <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formData.facility)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px',
                                        color: '#F97316',
                                        fontWeight: '700',
                                        textDecoration: 'none',
                                        fontSize: '1.1rem',
                                        marginBottom: '3rem',
                                        transition: 'opacity 0.2s'
                                    }}
                                    onMouseOver={(e) => e.currentTarget.style.opacity = '0.8'}
                                    onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
                                >
                                    <MapPin size={20} strokeWidth={2.5} />
                                    {formData.facility}
                                </a>
                            )}

                            {/* Redesigned Actions Section (Matching the Image) */}
                            <div className="success-actions" style={{ width: '100%', maxWidth: '380px', marginTop: '1rem' }}>
                                <div className="success-actions-row" style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
                                    <button
                                        onClick={handleShare}
                                        style={{ flex: 1, padding: '0.85rem', borderRadius: '100px', backgroundColor: '#F97316', color: 'white', border: 'none', fontWeight: '700', fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 4px 6px -1px rgba(249, 115, 22, 0.2)', transition: 'all 0.2s' }}
                                        onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                                        onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                                    >
                                        <Share2 size={18} strokeWidth={2.5} /> Share QR Code
                                    </button>
                                    <button
                                        onClick={() => setShowInviteModal(true)}
                                        style={{ flex: 1, padding: '0.85rem', borderRadius: '100px', backgroundColor: '#F97316', color: 'white', border: 'none', fontWeight: '700', fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 4px 6px -1px rgba(249, 115, 22, 0.2)', transition: 'all 0.2s' }}
                                        onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                                        onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                                    >
                                        <Mail size={18} strokeWidth={2.5} /> Invite Guests
                                    </button>
                                </div>
                                <button
                                    onClick={downloadQRCode}
                                    disabled={isDownloading}
                                    style={{ width: '100%', padding: '0.85rem', borderRadius: '100px', backgroundColor: 'white', color: '#F97316', border: '2px solid #F97316', fontWeight: '700', fontSize: '1rem', cursor: isDownloading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', opacity: isDownloading ? '0.7' : '1', transition: 'all 0.2s', boxShadow: '0 4px 6px -1px rgba(249, 115, 22, 0.1)' }}
                                    onMouseOver={(e) => { if (!isDownloading) { e.currentTarget.style.backgroundColor = '#FFF7ED'; e.currentTarget.style.transform = 'translateY(-2px)'; } }}
                                    onMouseOut={(e) => { if (!isDownloading) { e.currentTarget.style.backgroundColor = 'white'; e.currentTarget.style.transform = 'translateY(0)'; } }}
                                >
                                    <Download size={20} strokeWidth={2.5} /> {isDownloading ? 'Generating...' : 'Download Poster'}
                                </button>
                            </div>
                        </div>

                        {/* Right Column: QR Code Card */}
                        <div className="success-right-col" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                            {/* Hidden spacer to match the "Event Created" header height and margin for perfect alignment */}
                            <h2 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '1.5rem', visibility: 'hidden', pointerEvents: 'none' }}>Spacer</h2>

                            <div className="success-qr-card" style={{
                                backgroundColor: 'white',
                                borderRadius: '24px',
                                border: '1.5px solid #FED7AA',
                                padding: '0 1rem 1rem 1rem',
                                display: 'flex',
                                flexDirection: 'column',
                                flex: 1,
                                minHeight: '600px',
                                boxShadow: '0 10px 25px -5px rgba(249, 115, 22, 0.08)'
                            }}>
                                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 2rem 2rem 2rem' }}>
                                    {qrCodeUrl ? (
                                        <img src={qrCodeUrl} alt="QR Code" style={{ width: '100%', maxWidth: '450px', height: 'auto' }} />
                                    ) : (
                                        <div style={{ width: '400px', height: '400px', backgroundColor: '#F8FAFC', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <QrCode size={100} color="#CBD5E1" />
                                        </div>
                                    )}
                                </div>

                                <div style={{
                                    borderTop: '1.5px solid #FED7AA',
                                    padding: '2rem',
                                    textAlign: 'center',
                                    fontSize: '1.4rem',
                                    fontWeight: '700',
                                    color: '#000',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em'
                                }}>
                                    Event ID : {eventId}
                                </div>
                            </div>
                        </div>
                    </div>

                    <AnimatePresence>
                        {showInviteModal && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(8px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                                <div style={{ 
                                    width: '100%', 
                                    maxWidth: '540px', 
                                    background: 'white', 
                                    padding: '3rem', 
                                    borderRadius: '24px', 
                                    position: 'relative',
                                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
                                }}>
                                    <button onClick={() => { setShowInviteModal(false); setInviteErrors([]); }} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: '#F8FAFC', border: 'none', color: '#64748B', cursor: 'pointer', padding: '0.5rem', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}>
                                        <X size={24} />
                                    </button>
                                    <h3 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#1E293B', marginBottom: '0.75rem' }}>Invite Guests</h3>
                                    <p style={{ color: '#64748B', marginBottom: '2rem', fontSize: '1rem', lineHeight: '1.6' }}>
                                        Send registration links directly to your guest list. 
                                        <span style={{ display: 'block', color: '#F97316', fontWeight: '600', marginTop: '0.75rem', fontSize: '0.9rem', backgroundColor: '#FFF7ED', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #FFEDD5' }}>
                                            ⚠️ Note: Emails must be comma-separated. Do not use spaces or other delimiters.
                                        </span>
                                    </p>
                                    
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                        <label style={{ fontSize: '0.9rem', fontWeight: '700', color: '#475569' }}>Guest Emails</label>
                                        <span style={{ 
                                            fontSize: '0.85rem', 
                                            fontWeight: '700', 
                                            color: (inviteEmails.split(',').filter(e => e.trim()).length > (parseInt(formData.eventSize?.split('-')[1]) || 300)) ? '#EF4444' : '#64748B',
                                            backgroundColor: '#F1F5F9',
                                            padding: '0.25rem 0.75rem',
                                            borderRadius: '100px'
                                        }}>
                                            {inviteEmails.split(',').filter(e => e.trim()).length} / {parseInt(formData.eventSize?.split('-')[1]) || 300} selected
                                        </span>
                                    </div>
                                    <textarea
                                        style={{ width: '100%', height: '120px', padding: '1rem', borderRadius: '12px', border: '1px solid #E2E8F0', background: '#F8FAFC', marginBottom: '1.5rem', outline: 'none', fontSize: '0.9rem' }}
                                        placeholder="Comma separated emails..."
                                        value={inviteEmails}
                                        onChange={(e) => {
                                            setInviteEmails(e.target.value);
                                            if (inviteErrors.length > 0) setInviteErrors([]);
                                        }}
                                    />

                                    {inviteErrors.length > 0 && (
                                        <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#FEF2F2', border: '1px solid #FEE2E2', borderRadius: '12px', maxHeight: '150px', overflowY: 'auto' }}>
                                            <p style={{ color: '#EF4444', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem' }}>Please fix the following errors:</p>
                                            <ul style={{ margin: 0, paddingLeft: '1.2rem', color: '#B91C1C', fontSize: '0.8rem', lineHeight: '1.5' }}>
                                                {inviteErrors.map((err, idx) => (
                                                    <li key={idx}><strong>{err.email}</strong>: {err.error}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    <button
                                        disabled={isSendingInvites || !inviteEmails.trim()}
                                        onClick={async () => {
                                            const capacity = parseInt(formData.eventSize?.split('-')[1]) || 300;
                                            const emails = inviteEmails.split(',').filter(e => e.trim());
                                            
                                            if (emails.length > capacity) {
                                                setInviteErrors([{ email: 'Limit Exceeded', error: `You can only invite up to ${capacity} guests for this event size.` }]);
                                                return;
                                            }

                                            const { isValid, errors } = validateEmailList(inviteEmails);
                                            if (!isValid) {
                                                setInviteErrors(errors);
                                                return;
                                            }
                                            setInviteErrors([]);
                                            if (!eventDbId) {
                                                addToast('Cannot send invites: API Event ID missing', 'error');
                                                return;
                                            }
                                            setIsSendingInvites(true);
                                            try {
                                                await authAPI.sendInvitations(inviteEmails, eventDbId);
                                                setShowInviteModal(false);
                                                setInviteEmails('');
                                                setShowInviteSuccessModal(true);
                                            } catch (err) {
                                                console.error(err);
                                                addToast(err.message || 'Failed to send invitations', 'error');
                                            } finally {
                                                setIsSendingInvites(false);
                                            }
                                        }}
                                        style={{ width: '100%', background: '#F97316', color: 'white', border: 'none', padding: '1rem', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}
                                    >
                                        {isSendingInvites ? "Sending..." : "Send Invitations"}
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <AnimatePresence>
                        {showInviteSuccessModal && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(8px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                                <motion.div
                                    initial={{ scale: 0.9, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.9, opacity: 0 }}
                                    style={{
                                        width: '100%',
                                        maxWidth: '460px',
                                        background: 'white',
                                        padding: '3rem 4rem',
                                        borderRadius: '24px',
                                        position: 'relative',
                                        textAlign: 'center',
                                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)'
                                    }}
                                >
                                    <div style={{
                                        width: '80px',
                                        height: '80px',
                                        borderRadius: '50%',
                                        background: '#F97316',
                                        color: 'white',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        margin: '0 auto 2rem',
                                        boxShadow: '0 8px 16px rgba(249, 115, 22, 0.25)'
                                    }}>
                                        <CheckCircle size={40} strokeWidth={3} />
                                    </div>
                                    <h3 style={{ fontSize: '2.25rem', fontWeight: '800', color: '#1E293B', marginBottom: '1rem' }}>Success</h3>
                                    <p style={{ color: '#64748B', marginBottom: '3rem', fontSize: '1.1rem', lineHeight: '1.5', fontWeight: '500' }}>
                                        Your invitation email has been sent successfully to the guest.
                                    </p>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
                                        <button
                                            onClick={() => setShowInviteSuccessModal(false)}
                                            style={{
                                                width: 'auto',
                                                minWidth: '200px',
                                                background: '#F97316',
                                                color: 'white',
                                                border: 'none',
                                                padding: '1rem 3.5rem',
                                                borderRadius: '100px',
                                                fontWeight: '700',
                                                fontSize: '1.1rem',
                                                cursor: 'pointer',
                                                boxShadow: '0 10px 15px -3px rgba(249, 115, 22, 0.3)',
                                                transition: 'all 0.2s'
                                            }}
                                            onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                                            onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                                        >
                                            Close
                                        </button>

                                        {/* <button
                                            onClick={() => {
                                                const emailHtml = `
                                                    <!DOCTYPE html>
                                                    <html>
                                                    <head><meta charset="utf-8"></head>
                                                    <body style="margin: 0; padding: 20px; background-color: #f8fafc; font-family: sans-serif;">
                                                        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);">
                                                            <div style="background-color: #FFEDD5; padding: 50px 20px; text-align: center;">
                                                                <h1 style="color: #000000; margin: 0; font-size: 32px; font-weight: 800;">✨ You're on<br>the Guest List!</h1>
                                                            </div>
                                                            <div style="padding: 40px 30px;">
                                                                <h2 style="font-size: 22px; font-weight: 700; color: #1E293B; margin-bottom: 15px;">Greetings,</h2>
                                                                <p style="color: #475569; line-height: 1.6;">We are delighted to confirm your invitation to <strong>${formData.eventName}</strong>. Get ready for a seamless experience...</p>
                                                                <div style="background-color: #FFF7ED; padding: 25px; border-radius: 16px; border-left: 6px solid #F97316; margin-bottom: 30px;">
                                                                    <h3 style="color: #1E293B; font-size: 16px; font-weight: 800; margin-bottom: 15px;">INVITATION OVERVIEW</h3>
                                                                    <div style="font-size: 15px; color: #334155;">
                                                                        <div><strong>Status:</strong> Priority Access</div>
                                                                        <div><strong>Role:</strong> Honored Guest</div>
                                                                        <div><strong>Date:</strong> ${new Date().toLocaleDateString()}</div>
                                                                    </div>
                                                                </div>
                                                                <div style="background-color: #FFF7ED; padding: 25px; border-radius: 16px; border-left: 6px solid #F97316; margin-bottom: 30px;">
                                                                    <h3 style="color: #1E293B; font-size: 16px; font-weight: 800; margin-bottom: 15px;">What to expect?</h3>
                                                                    <ul style="color: #334155; font-size: 15px; line-height: 1.8;">
                                                                        <li><strong>Instant Recognition:</strong> Our AI will identify you...</li>
                                                                        <li><strong>Private Gallery:</strong> Access your photos in real-time.</li>
                                                                        <li><strong>Secure Entry:</strong> Skip the long lines.</li>
                                                                    </ul>
                                                                </div>
                                                                <div style="background-color: #FFF7ED; padding: 30px; border-radius: 16px; border-left: 6px solid #F97316; text-align: center;">
                                                                    <h3 style="color: #1E293B; font-size: 18px; font-weight: 800; margin-bottom: 20px;">DIGITAL ACCESS KEY</h3>
                                                                    <div style="background-color: #ffffff; padding: 20px; border-radius: 20px; display: inline-block; border: 1px solid #FFEDD5; margin-bottom: 10px;">
                                                                        <img src="${qrCodeUrl}" style="width: 150px; height: 150px;" />
                                                                    </div>
                                                                    <p style="color: #64748B; font-weight: 600;">Scan at entrance</p>
                                                                </div>
                                                                <div style="text-align: center; margin-top: 40px;">
                                                                    <button style="background-color: #F97316; color: white; padding: 16px 45px; border: none; border-radius: 100px; font-weight: 700; font-size: 16px;">Secure My Access</button>
                                                                </div>
                                                            </div>
                                                            <div style="background-color: #FFEDD5; padding: 40px; text-align: center; font-weight: bold;">EVENT MANAGEMENT COMPANY</div>
                                                        </div>
                                                    </body>
                                                    </html>
                                                `;
                                                const blob = new Blob([emailHtml], { type: 'text/html' });
                                                const url = URL.createObjectURL(blob);
                                                window.open(url, '_blank');
                                            }}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: '#F97316',
                                                fontWeight: '600',
                                                fontSize: '0.95rem',
                                                cursor: 'pointer',
                                                textDecoration: 'underline'
                                            }}
                                        >
                                            Preview Invitation Design
                                        </button> */}
                                    </div>
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* HIDDEN POSTER FOR DOWNLOAD (Step 1957 Redesign to match mockup) */}
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: '-9999px',
                        zIndex: -9999,
                        pointerEvents: 'none'
                    }}
                >
                    <div
                        ref={hiddenPosterRef}
                        style={{
                            width: '800px',
                            minHeight: '1200px',
                            backgroundColor: '#FFFFFF',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            fontFamily: '"Inter", "Outfit", sans-serif',
                            boxSizing: 'border-box',
                            position: 'relative'
                        }}
                    >
                        {/* Top Image with Fade */}
                        <div style={{
                            width: '100%',
                            height: '450px',
                            position: 'relative'
                        }}>
                            <img
                                src={bannerUrl || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&q=80'}
                                alt="Event"
                                crossOrigin="anonymous"
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            {/* Fade gradient */}
                            <div style={{
                                position: 'absolute',
                                bottom: 0,
                                left: 0,
                                right: 0,
                                height: '200px',
                                background: 'linear-gradient(to bottom, rgba(255,255,255,0) 0%, rgba(255,255,255,1) 100%)'
                            }} />
                        </div>

                        {/* Event Details */}
                        <div style={{ textAlign: 'center', width: '100%', marginTop: '-20px', padding: '0 40px', zIndex: 1 }}>
                            <h1 style={{
                                fontSize: '64px',
                                fontWeight: '900',
                                color: '#111827',
                                margin: '0 0 15px 0',
                                lineHeight: '1.2'
                            }}>
                                {formData.eventName}
                            </h1>
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '12px',
                                color: '#4B5563',
                                fontSize: '26px',
                                fontWeight: '700'
                            }}>
                                <Calendar size={28} color="#4F46E5" strokeWidth={2.5} />
                                <span>
                                    {formData.eventDate ? new Date(formData.eventDate).toLocaleDateString('en-GB', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : ""} • {formData.eventTime}
                                </span>
                            </div>
                            {formData.facility && (
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '12px',
                                    color: '#4B5563',
                                    fontSize: '26px',
                                    fontWeight: '700',
                                    marginTop: '15px'
                                }}>
                                    <MapPin size={28} color="#4F46E5" strokeWidth={2.5} />
                                    <span>
                                        {formData.facility}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* QR Code Section */}
                        <div style={{
                            marginTop: '60px',
                            width: '500px',
                            border: '2px dashed #CBD5E1',
                            borderRadius: '32px',
                            padding: '40px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            backgroundColor: '#F8FAFC'
                        }}>
                            <div style={{
                                width: '380px',
                                height: '380px',
                                backgroundColor: 'white',
                                borderRadius: '24px',
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                                boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
                                padding: '20px'
                            }}>
                                {qrCodeUrl ? (
                                    <img src={qrCodeUrl} alt="QR" crossOrigin="anonymous" style={{ width: '100%', height: '100%' }} />
                                ) : (
                                    <div style={{ width: '100%', height: '100%', backgroundColor: '#F1F5F9', borderRadius: '16px' }} />
                                )}
                            </div>
                            <p style={{
                                marginTop: '30px',
                                fontSize: '24px',
                                color: '#64748B',
                                fontWeight: '500',
                                margin: '30px 0 0 0'
                            }}>
                                Scan to Experience
                            </p>
                        </div>

                        {/* Divider */}
                        <div style={{
                            width: '85%',
                            height: '1px',
                            background: '#E2E8F0',
                            margin: '40px 0'
                        }} />

                        {/* Footer Link */}
                        <div style={{ textAlign: 'center', paddingBottom: '40px' }}>
                            <p style={{
                                fontSize: '18px',
                                color: '#64748B',
                                margin: '0 0 15px 0'
                            }}>
                                Join us at:
                            </p>
                            <p style={{
                                fontSize: '24px',
                                color: '#4F46E5',
                                fontWeight: '700',
                                margin: '0 0 10px 0',
                                wordBreak: 'break-all',
                                padding: '0 40px'
                            }}>
                                {`https://events.digitalnexusai.com/attendee-registration?`}
                            </p>
                            <p style={{
                                fontSize: '24px',
                                color: '#4F46E5',
                                fontWeight: '700',
                                margin: 0
                            }}>
                                {`eventId=${eventId}`}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }


    const tabs = ["Basic Info", "Configuration", "Additional Details"];

    if (showPayment) {
        return (
            <PaymentView
                onBack={() => setShowPayment(false)}
                onSuccess={handlePaymentSuccess}
                formData={formData}
            />
        );
    }

    return (
        <div style={{
            minHeight: '80vh',
            width: '100%',
            backgroundColor: '#FFFFFF',
            color: '#1E293B',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: '"Inter", -apple-system, system-ui, sans-serif',
            position: 'relative',
            overflowX: 'hidden'
        }}>
            <style>
                {`
                    input[type="date"]::-webkit-calendar-picker-indicator,
                    input[type="time"]::-webkit-calendar-picker-indicator {
                        display: block !important;
                        -webkit-appearance: auto !important;
                        cursor: pointer !important;
                        opacity: 1 !important;
                        filter: invert(0%) sepia(0%) saturate(0%) hue-rotate(0deg) brightness(0%) contrast(100%) !important;
                    }
                    input[type="date"]::-webkit-inner-spin-button,
                    input[type="time"]::-webkit-inner-spin-button,
                    input[type="date"]::-webkit-clear-button,
                    input[type="time"]::-webkit-clear-button {
                        display: none !important;
                        -webkit-appearance: none !important;
                    }

                    .er-container * {
                        box-sizing: border-box !important;
                    }

                    @media (max-width: 1024px) {
                        .er-container { padding: 2.5rem 3rem !important; }
                    }
                    @media (max-width: 768px) {
                        .er-header { padding: 1rem 1.25rem !important; }
                        .er-container { padding: 1.5rem 1rem !important; width: 100% !important; max-width: 100% !important; }
                        .er-title { font-size: 1.8rem !important; }
                        .er-card {
                            padding: 1.25rem !important;
                            border-radius: 12px !important;
                            width: 100% !important;
                            max-width: 100% !important;
                            box-sizing: border-box !important;
                        }
                        .er-grid-2col { grid-template-columns: 1fr !important; gap: 1.25rem !important; width: 100% !important; }
                        .er-button-row { flex-direction: column !important; gap: 1rem !important; align-items: stretch !important; padding: 0 !important; }
                        .er-button-row button { min-width: unset !important; width: 100% !important; }
                        .er-tabs { gap: 1.5rem !important; padding-bottom: 0 !important; }
                        .er-tab-btn { font-size: 1.1rem !important; }

                        /* Force inputs/selects to respect container width */
                        .er-card input, .er-card select, .er-card textarea {
                            width: 100% !important;
                            max-width: 100% !important;
                            box-sizing: border-box !important;
                            min-width: 0 !important;
                        }

                        /* Success page */
                        .er-header { padding: 1rem 1.25rem !important; }
                        .success-outer-pad { padding: 1.5rem 1rem !important; }
                        .success-flex { flex-direction: column !important; gap: 2rem !important; }
                        .success-right-col { padding-top: 0 !important; }
                        .success-qr-card { min-height: 320px !important; }
                        .success-event-title { font-size: 1.8rem !important; }
                        .success-actions { max-width: 100% !important; }
                        .success-banner { min-width: 100px !important; }
                    }
                    @media (max-width: 480px) {
                        .er-container { padding: 1rem 0.75rem !important; }
                        .er-title { font-size: 1.5rem !important; }
                        .er-card { padding: 1rem !important; border-radius: 10px !important; }
                        .er-tabs { gap: 1rem !important; }
                        .success-event-title { font-size: 1.5rem !important; }
                        .success-actions-row { flex-direction: column !important; }
                    }
                `}
            </style>
            {/* Top Most Header with Logo and Home */}
            <header className="er-header" style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                padding: '1.5rem 2.5rem',
                backgroundColor: 'white',
                zIndex: 20
            }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    {/* logo removed */}
                </div>
                <button
                    onClick={() => navigate('/')}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        backgroundColor: '#F97316',
                        color: 'white',
                        padding: '0.6rem 1.25rem',
                        borderRadius: '10px',
                        border: 'none',
                        fontWeight: '700',
                        fontSize: '0.9rem',
                        cursor: 'pointer',
                        boxShadow: '0 4px 6px -1px rgba(249, 115, 22, 0.2)',
                        transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#EA580C'}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#F97316'}
                >
                    <Home size={18} /> Home
                </button>
            </header>

            <div className="er-container" style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                padding: '3rem 5rem',
                maxWidth: '1200px',
                margin: '0 auto',
                width: '100%',
                position: 'relative',
                zIndex: 1,
                boxSizing: 'border-box'
            }}>
                <div style={{ marginBottom: '2.5rem' }}>
                    <h1 className="er-title" style={{ fontSize: '2.5rem', fontWeight: '800', margin: '0 0 8px 0', color: '#1E293B' }}>New Event</h1>
                    <p style={{ color: '#64748B', fontSize: '0.95rem', fontWeight: '600', margin: 0 }}>Configure The Details For Your Upcoming Event.</p>
                </div>

                <div className="er-tabs" style={{ display: 'flex', gap: '2.5rem', marginBottom: '2rem', borderBottom: '1px solid #F1F5F9', overflowX: 'auto', whiteSpace: 'nowrap' }}>
                    {["Basic Info", "Additional Details"].map((tab, idx) => {
                        const isActive = activeTab === idx;
                        return (
                            <button
                                type="button"
                                key={idx}
                                className="er-tab-btn"
                                onClick={() => handleTabClick(idx === 0 ? 0 : 1)}
                                style={{
                                    padding: '0.75rem 0',
                                    background: 'none',
                                    border: 'none',
                                    color: isActive ? '#1E293B' : '#94A3B8',
                                    fontWeight: '800',
                                    fontSize: '1.4rem',
                                    cursor: 'pointer',
                                    position: 'relative',
                                    transition: 'all 0.2s',
                                    flexShrink: 0
                                }}
                            >
                                {tab}
                                {isActive && (
                                    <motion.div layoutId="activeTabUnderline" style={{ position: 'absolute', bottom: -1, left: 0, right: 0, height: '3px', backgroundColor: '#1E293B', borderRadius: '2px' }} />
                                )}
                            </button>
                        );
                    })}
                </div>

                <form onSubmit={handleSubmit} onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
                        e.preventDefault();
                    }
                }}>
                    <div className="er-card" style={{
                        backgroundColor: 'white',
                        borderRadius: '16px',
                        border: '1.5px solid #FED7AA',
                        padding: '3rem',
                        boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
                        position: 'relative'
                    }}>
                        <AnimatePresence mode="wait">
                            <motion.div key={activeTab === 0 ? 0 : 1} initial={{ opacity: 0, x: 5 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -5 }} transition={{ duration: 0.2 }}>
                                {activeTab === 0 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Event Name</label>
                                            <input type="text" name="eventName" placeholder="Enter Event Name" value={formData.eventName} onChange={handleChange} style={{ width: '100%', padding: '1.1rem', borderRadius: '12px', border: nameHasError ? '1.5px solid #EF4444' : '1.5px solid #FED7AA', fontSize: '1rem', background: nameHasError ? '#FEF2F2' : '#fff', outline: 'none', transition: 'all 0.2s', color: nameHasError ? '#EF4444' : 'inherit' }} onFocus={(e) => { e.target.style.borderColor = nameHasError ? '#EF4444' : '#F97316'; e.target.style.boxShadow = nameHasError ? '0 0 0 4px rgba(239, 68, 68, 0.1)' : '0 0 0 4px rgba(249,115,22,0.1)'; }} onBlur={(e) => { e.target.style.borderColor = nameHasError ? '#EF4444' : '#FED7AA'; e.target.style.boxShadow = 'none'; }} />
                                            {nameHasError && (
                                                <div style={{ color: '#EF4444', fontSize: '0.85rem', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
                                                    <XCircle size={14} /> Event Name is required.
                                                </div>
                                            )}
                                        </div>
                                        <div className="er-grid-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                                            <div>
                                                <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Date</label>
                                                <div style={{ position: 'relative' }}>
                                                    <Calendar size={18} style={{ position: 'absolute', left: '1.1rem', top: '50%', transform: 'translateY(-50%)', color: dateHasError ? '#EF4444' : '#000000', pointerEvents: 'none', zIndex: 2 }} className="important-calendar-icon" />
                                                    <input type="date" name="eventDate" value={formData.eventDate} onChange={handleChange} onClick={(e) => e.target.showPicker && e.target.showPicker()} style={{ width: '100%', padding: '1.1rem 2.8rem 1.1rem 3.2rem', borderRadius: '12px', border: dateHasError ? '1.5px solid #EF4444' : '1.5px solid #FED7AA', background: dateHasError ? '#FEF2F2' : '#fff', outline: 'none', fontSize: '1rem', transition: 'all 0.2s', color: dateHasError ? '#EF4444' : 'inherit', cursor: 'pointer' }} onFocus={(e) => { e.target.style.borderColor = dateHasError ? '#EF4444' : '#F97316'; e.target.style.boxShadow = dateHasError ? '0 0 0 4px rgba(239, 68, 68, 0.1)' : '0 0 0 4px rgba(249,115,22,0.1)'; }} onBlur={(e) => { e.target.style.borderColor = dateHasError ? '#EF4444' : '#FED7AA'; e.target.style.boxShadow = 'none'; }} />
                                                    {dateHasError && (
                                                        <XCircle size={18} style={{ position: 'absolute', right: '3rem', top: '50%', transform: 'translateY(-50%)', color: '#EF4444', pointerEvents: 'none', zIndex: 2 }} />
                                                    )}
                                                </div>
                                                {dateHasError && (
                                                    <div style={{ color: '#EF4444', fontSize: '0.85rem', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
                                                        <XCircle size={14} /> {isPastDate ? "Please select a date in the future." : "Event Date is required."}
                                                    </div>
                                                )}
                                            </div>
                                            <div>
                                                <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Time</label>
                                                <div style={{ position: 'relative' }}>
                                                    <Clock size={18} style={{ position: 'absolute', left: '1.1rem', top: '50%', transform: 'translateY(-50%)', color: timeHasError ? '#EF4444' : '#000000', pointerEvents: 'none', zIndex: 2 }} className="important-time-icon" />
                                                    <input type="time" name="eventTime" value={formData.eventTime} onChange={handleChange} onClick={(e) => e.target.showPicker && e.target.showPicker()} style={{ width: '100%', padding: '1.1rem 2.8rem 1.1rem 3.2rem', borderRadius: '12px', border: timeHasError ? '1.5px solid #EF4444' : '1.5px solid #FED7AA', background: timeHasError ? '#FEF2F2' : '#fff', outline: 'none', fontSize: '1rem', transition: 'all 0.2s', color: timeHasError ? '#EF4444' : 'inherit', cursor: 'pointer' }} onFocus={(e) => { e.target.style.borderColor = timeHasError ? '#EF4444' : '#F97316'; e.target.style.boxShadow = timeHasError ? '0 0 0 4px rgba(239, 68, 68, 0.1)' : '0 0 0 4px rgba(249,115,22,0.1)'; }} onBlur={(e) => { e.target.style.borderColor = timeHasError ? '#EF4444' : '#FED7AA'; e.target.style.boxShadow = 'none'; }} />
                                                    {timeHasError && (
                                                        <XCircle size={18} style={{ position: 'absolute', right: '3rem', top: '50%', transform: 'translateY(-50%)', color: '#EF4444', pointerEvents: 'none', zIndex: 2 }} />
                                                    )}
                                                </div>
                                                {timeHasError && (
                                                    <div style={{ color: '#EF4444', fontSize: '0.85rem', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
                                                        <XCircle size={14} /> {isPastTime ? "Please select a time in the future." : "Event Time is required."}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Venue / Location</label>
                                            <div style={{ position: 'relative' }}>
                                                <MapPin size={20} color={venueHasError ? '#EF4444' : (formData.facility ? "#F97316" : "#94A3B8")} style={{ position: 'absolute', left: '1.1rem', top: '50%', transform: 'translateY(-50%)', zIndex: 2 }} />
                                                <input
                                                    ref={inputRef}
                                                    type="text"
                                                    name="facility"
                                                    value={formData.facility}
                                                    onChange={(e) => setFormData(prev => ({ ...prev, facility: e.target.value }))}
                                                    placeholder="Search for venue or location..."
                                                    autoComplete="off"
                                                    style={{
                                                        width: '100%',
                                                        padding: '1.1rem 2.8rem 1.1rem 3.2rem',
                                                        borderRadius: '12px',
                                                        border: venueHasError ? '1.5px solid #EF4444' : '1.5px solid #FED7AA',
                                                        background: venueHasError ? '#FEF2F2' : '#fff',
                                                        outline: 'none',
                                                        fontSize: '1rem',
                                                        transition: 'all 0.2s',
                                                        color: venueHasError ? '#EF4444' : '#1E293B'
                                                    }}
                                                    onFocus={(e) => { e.target.style.borderColor = venueHasError ? '#EF4444' : '#F97316'; e.target.style.boxShadow = venueHasError ? '0 0 0 4px rgba(239, 68, 68, 0.1)' : '0 0 0 4px rgba(249,115,22,0.1)'; }}
                                                    onBlur={(e) => { e.target.style.borderColor = venueHasError ? '#EF4444' : '#FED7AA'; e.target.style.boxShadow = 'none'; }}
                                                />
                                                {venueHasError && (
                                                    <XCircle size={18} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#EF4444', pointerEvents: 'none', zIndex: 2 }} />
                                                )}
                                            </div>
                                            {venueHasError && (
                                                <div style={{ color: '#EF4444', fontSize: '0.85rem', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
                                                    <XCircle size={14} /> Venue / Location is required.
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Occasion Type</label>
                                            <div style={{ position: 'relative' }}>
                                                <ChevronDown size={20} style={{ position: 'absolute', right: typeHasError ? '2.8rem' : '1rem', top: '50%', transform: 'translateY(-50%)', color: typeHasError ? '#EF4444' : '#1E293B', pointerEvents: 'none' }} />
                                                <select name="eventType" value={formData.eventType || ''} onChange={handleChange} style={{ width: '100%', padding: '1.1rem', borderRadius: '12px', border: typeHasError ? '1.5px solid #EF4444' : '1.5px solid #FED7AA', background: typeHasError ? '#FEF2F2' : '#fff', outline: 'none', fontSize: '1rem', appearance: 'none', cursor: 'pointer', transition: 'all 0.2s', color: typeHasError ? '#EF4444' : 'inherit' }} onFocus={(e) => { e.target.style.borderColor = typeHasError ? '#EF4444' : '#F97316'; e.target.style.boxShadow = typeHasError ? '0 0 0 4px rgba(239, 68, 68, 0.1)' : '0 0 0 4px rgba(249,115,22,0.1)'; }} onBlur={(e) => { e.target.style.borderColor = typeHasError ? '#EF4444' : '#FED7AA'; e.target.style.boxShadow = 'none'; }}>
                                                    <option value="">Select Occasion</option>
                                                    <option value="wedding">Wedding</option>
                                                    <option value="birthday">Birthday</option>
                                                    <option value="corporate">Corporate</option>
                                                </select>
                                                {typeHasError && (
                                                    <XCircle size={18} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#EF4444', pointerEvents: 'none', zIndex: 2 }} />
                                                )}
                                            </div>
                                            {typeHasError && (
                                                <div style={{ color: '#EF4444', fontSize: '0.85rem', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
                                                    <XCircle size={14} /> Occasion Type is required.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {activeTab === 1 && (
                                    <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
                                        {/* Event Owner Details Section */}
                                        <div>
                                            <h3 style={{ fontSize: "1.4rem", fontWeight: "800", color: "#1E293B", marginBottom: "1.5rem" }}>Event Owner Details</h3>
                                            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                                                <input
                                                    type="text"
                                                    name="ownerName"
                                                    placeholder="Enter Owner Name"
                                                    value={formData.ownerName}
                                                    onChange={handleChange}
                                                    style={{ width: "100%", padding: "1.1rem", borderRadius: "12px", border: "1.5px solid #FED7AA", fontSize: "1rem", background: "#fff", outline: "none", transition: "all 0.2s" }}
                                                    onFocus={(e) => { e.target.style.borderColor = "#F97316"; e.target.style.boxShadow = "0 0 0 4px rgba(249,115,22,0.1)"; }}
                                                    onBlur={(e) => { e.target.style.borderColor = "#FED7AA"; e.target.style.boxShadow = "none"; }}
                                                />
                                                <input
                                                    type="email"
                                                    name="ownerEmail"
                                                    placeholder="Enter Owner Email Address"
                                                    value={formData.ownerEmail}
                                                    onChange={handleChange}
                                                    style={{ width: "100%", padding: "1.1rem", borderRadius: "12px", border: "1.5px solid #FED7AA", fontSize: "1rem", background: "#fff", outline: "none", transition: "all 0.2s" }}
                                                    onFocus={(e) => { e.target.style.borderColor = "#F97316"; e.target.style.boxShadow = "0 0 0 4px rgba(249,115,22,0.1)"; }}
                                                    onBlur={(e) => { e.target.style.borderColor = "#FED7AA"; e.target.style.boxShadow = "none"; }}
                                                />
                                                <input
                                                    type="tel"
                                                    name="ownerPhone"
                                                    placeholder="Enter 10-digit Phone Number"
                                                    value={formData.ownerPhone}
                                                    maxLength={10}
                                                    onChange={(e) => {
                                                        const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                                                        setFormData(prev => ({ ...prev, ownerPhone: digitsOnly }));
                                                    }}
                                                    style={{
                                                        width: "100%", padding: "1.1rem", borderRadius: "12px",
                                                        border: submitAttempted && (!formData.ownerPhone || formData.ownerPhone.length !== 10)
                                                            ? "1.5px solid #EF4444"
                                                            : "1.5px solid #FED7AA",
                                                        fontSize: "1rem", background: "#fff", outline: "none", transition: "all 0.2s"
                                                    }}
                                                    onFocus={(e) => { e.target.style.borderColor = "#F97316"; e.target.style.boxShadow = "0 0 0 4px rgba(249,115,22,0.1)"; }}
                                                    onBlur={(e) => {
                                                        e.target.style.borderColor = (submitAttempted && (!formData.ownerPhone || formData.ownerPhone.length !== 10)) ? "#EF4444" : "#FED7AA";
                                                        e.target.style.boxShadow = "none";
                                                    }}
                                                />
                                                {submitAttempted && formData.ownerPhone && formData.ownerPhone.length !== 10 && (
                                                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#EF4444', fontWeight: '600' }}>
                                                        Phone number must be exactly 10 digits ({formData.ownerPhone.length}/10)
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Photographers Section */}
                                        <div>
                                            <h3 style={{ fontSize: "1.4rem", fontWeight: "800", color: "#1E293B", marginBottom: "1.5rem" }}>Photographers (Optional)</h3>
                                            <div style={{
                                                display: "flex",
                                                gap: "1.25rem",
                                                overflowX: "auto",
                                                padding: "1.5rem",
                                                borderRadius: "16px",
                                                border: "1.5px solid #E2E8F0",
                                                background: "#fff",
                                                scrollSnapType: "x mandatory",
                                                WebkitOverflowScrolling: "touch"
                                            }}>
                                                {photographers.map(p => (
                                                    <label key={p.id} style={{
                                                        minWidth: "240px",
                                                        padding: "1.25rem",
                                                        borderRadius: "12px",
                                                        border: "1.5px solid",
                                                        borderColor: formData.photographerIds.includes(p.id) ? "#F97316" : "#E2E8F0",
                                                        background: formData.photographerIds.includes(p.id) ? "#FFF7ED" : "white",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: "1rem",
                                                        cursor: "pointer",
                                                        transition: "all 0.2s",
                                                        scrollSnapAlign: "start",
                                                        boxShadow: formData.photographerIds.includes(p.id) ? "0 4px 6px -1px rgba(249, 115, 22, 0.1)" : "none"
                                                    }}>
                                                        <input
                                                            type="checkbox"
                                                            checked={formData.photographerIds.includes(p.id)}
                                                            onChange={(e) => {
                                                                const isChecked = e.target.checked;
                                                                setFormData(prev => {
                                                                    const currentIds = prev.photographerIds || [];
                                                                    let newIds;
                                                                    if (isChecked) {
                                                                        newIds = [...currentIds, p.id];
                                                                    } else {
                                                                        newIds = currentIds.filter(id => id !== p.id);
                                                                    }
                                                                    return { ...prev, photographerIds: newIds };
                                                                });
                                                            }}
                                                            style={{ width: "20px", height: "20px", cursor: "pointer" }}
                                                        />
                                                        <div style={{ overflow: "hidden" }}>
                                                            <div style={{ fontWeight: "800", fontSize: "1rem", color: "#1E293B", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.full_name || p.name || p.username || p.email || "Photographer"}</div>
                                                            <div style={{ fontSize: "0.85rem", color: "#64748B", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.organization || p.studio_name || "Individual"}</div>
                                                        </div>
                                                    </label>
                                                ))}
                                                {photographers.length === 0 && (
                                                    <div style={{ padding: "2rem", textAlign: "center", width: "100%", color: "#94A3B8", fontWeight: "600" }}>
                                                        No photographers available
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>

                    </div>

                    <div className="er-button-row" style={{
                        display: 'flex',
                        justifyContent: 'center',
                        gap: '2.5rem',
                        marginTop: '3rem',
                        position: 'relative'
                    }}>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            style={{
                                minWidth: '200px',
                                padding: '1rem 3rem',
                                borderRadius: '100px',
                                fontWeight: '700',
                                background: '#F97316',
                                border: 'none',
                                color: '#fff',
                                cursor: 'pointer',
                                boxShadow: '0 10px 20px -5px rgba(249, 115, 22, 0.4)',
                                transition: 'all 0.2s',
                                fontSize: '1.1rem'
                            }}
                            onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#EA580C'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                            onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#F97316'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                            {isSubmitting ? 'Processing...' : (activeTab === 0 ? 'Continue' : 'Proceed To Payment')}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/organizer/events')}
                            style={{
                                minWidth: '200px',
                                padding: '1rem 3rem',
                                borderRadius: '100px',
                                fontWeight: '700',
                                border: '2.5px solid #FED7AA',
                                background: '#fff',
                                color: '#F97316',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                fontSize: '1.1rem'
                            }}
                            onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#FFF7ED'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                            onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#fff'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                            Cancel
                        </button>
                    </div>
                </form>

                <AnimatePresence>
                    {showError && (
                        <ValidationErrorOverlay
                            message={errorMessage}
                            onClose={() => setShowError(false)}
                        />
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}

export default EventRegistration;