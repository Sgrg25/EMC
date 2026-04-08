import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, ChevronDown, UploadCloud } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const PaymentView = ({ onBack, onSuccess, formData }) => {
    const navigate = useNavigate();
    const receiptRef = useRef(null);
    const fileInputRef = useRef(null);
    const [currentStep, setCurrentStep] = useState(0); // 0: Billing, 1: Success/Receipt
    const [isUploaded, setIsUploaded] = useState(false);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [billingData, setBillingData] = useState({
        email: formData?.ownerEmail || '',
        fullName: formData?.ownerName || 'John Abraham',
        streetAddress: '',
        city: '',
        pincode: '',
        state: '',
        dataRetention: formData?.dataRetention === '3' ? '3 Days' : (formData?.dataRetention || '3 Days'),
        eventSize: formData?.eventSize || '1-300',
        amount: '100',
        phone: ''
    });

    const [showRetentionDropdown, setShowRetentionDropdown] = useState(false);
    const [showEventSizeDropdown, setShowEventSizeDropdown] = useState(false);

    const retentionOptions = [
        "3 Days", "5 Days", "7 Days", "9 Days", "11 Days"
    ];

    const eventSizeOptions = [
        "1-50", "51-100", "101-200", "201-300", "300+"
    ];

    const formattedDate = new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    }).format(new Date()).replace(/ /g, '-');

    const handleChange = (e) => {
        const { name, value } = e.target;
        setBillingData(prev => ({ ...prev, [name]: value }));
    };

    // Calculate dynamic pricing based on data retention and event size
    useEffect(() => {
        const retentionBasePrices = {
            "3 Days": 50,
            "5 Days": 75,
            "7 Days": 100,
            "9 Days": 125,
            "11 Days": 150
        };

        const sizeMultipliers = {
            "1-50": 1.0,
            "51-100": 1.5,
            "101-200": 2.0,
            "201-300": 2.5,
            "1-300": 2.5, // Default range from parent
            "300+": 3.5
        };

        const basePrice = retentionBasePrices[billingData.dataRetention] || 50;
        const multiplier = sizeMultipliers[billingData.eventSize] || 1.0;
        const total = Math.floor(basePrice * multiplier);

        setBillingData(prev => {
            if (prev.amount === total.toString()) return prev;
            return { ...prev, amount: total.toString() };
        });
    }, [billingData.dataRetention, billingData.eventSize]);

    const [showSuccessModal, setShowSuccessModal] = useState(false);

    const [submitAttempted, setSubmitAttempted] = useState(false);

    const [isProcessing, setIsProcessing] = useState(false);

    const handleDownloadReceipt = async () => {
        if (receiptRef.current) {
            try {
                const htmlToImage = await import('html-to-image');
                const { jsPDF } = await import('jspdf');

                // Wait for any potential layout shifts
                await new Promise(resolve => setTimeout(resolve, 300));

                const dataUrl = await htmlToImage.toPng(receiptRef.current, {
                    cacheBust: true,
                    pixelRatio: 2.0,
                    backgroundColor: '#ffffff',
                });

                // Download PNG
                const link = document.createElement('a');
                link.download = `receipt_${billingData.fullName.replace(/\s+/g, '_')}_${Date.now()}.png`;
                link.href = dataUrl;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                // Download PDF
                const pdf = new jsPDF({
                    orientation: 'portrait',
                    unit: 'px',
                    format: [800, 1132] // A4-ish pixels
                });

                const imgProps = pdf.getImageProperties(dataUrl);
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

                pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
                pdf.save(`receipt_${billingData.fullName.replace(/\s+/g, '_')}_${Date.now()}.pdf`);
            } catch (imgError) {
                console.error("Receipt generation failed", imgError);
            }
        }
    };

    const handleRecordTransaction = async (e) => {
        e.preventDefault();
        setSubmitAttempted(true);
        const { email, fullName, streetAddress, city, pincode, state, amount, dataRetention, eventSize, phone } = billingData;

        if (!email || !fullName || !streetAddress || !city || !pincode || !state || !phone) {
            return;
        }

        setIsProcessing(true);

        try {
            // 1. Generate and download a receipt image FIRST (Optional)
            await handleDownloadReceipt();

            // Transition to the success view (Step 1: Upload Receipt / Recorded Details)
            setCurrentStep(1);
        } catch (error) {
            console.error("Recording transaction info failed", error);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            // Cleanup old preview URL if it exists
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
            const url = URL.createObjectURL(file);
            setPreviewUrl(url);
            setIsUploaded(true);
        }
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const triggerFilePicker = () => {
        fileInputRef.current?.click();
    };

    const handleFinalSuccess = () => {
        // We already called onSuccess in handleRecordTransaction,
        // so we just let the parent handle the transition now
        // if for some reason we missed it, we can fallback, but
        // the parent state (showSuccess) should already be true.
        navigate('/organizer/events');
    };

    const triggerPaymentSuccess = async () => {
        setIsUploaded(true);
        // Trigger parent event creation and DB insertion at the final step
        if (onSuccess) {
            try {
                await onSuccess(billingData);
            } catch (err) {
                console.error("Final payment record failed", err);
            }
        }
        // Delay the final "Payment Done Successfully" modal to show the green toast first
        setTimeout(() => {
            setShowSuccessModal(true);
        }, 800);
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
                width: '100%',
                minHeight: '80vh',
                backgroundColor: '#FFFFFF',
                color: '#1E293B',
                fontFamily: '"Inter", sans-serif',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                position: 'relative'
            }}
        >
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept="image/*" 
                style={{ display: 'none' }} 
            />
            {/* Payment Success Modal */}
            <AnimatePresence>
                {showSuccessModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        style={{
                            position: 'fixed',
                            inset: 0,
                            backgroundColor: 'rgba(0, 0, 0, 0.4)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 1000,
                            backdropFilter: 'blur(4px)',
                            padding: '1rem'
                        }}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="pv-modal"
                            style={{
                                backgroundColor: 'white',
                                borderRadius: '24px',
                                padding: '3.5rem',
                                width: '100%',
                                maxWidth: '580px',
                                textAlign: 'center',
                                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
                            }}
                        >
                            <h2 className="pv-modal-title" style={{ fontSize: '2.5rem', fontWeight: '700', color: '#1E293B', marginBottom: '2.5rem' }}>
                                Payment Done Successfully
                            </h2>
                            <button
                                onClick={handleFinalSuccess}
                                className="pv-button"
                                style={{
                                    backgroundColor: '#F97316',
                                    color: 'white',
                                    padding: '1rem 6rem',
                                    borderRadius: '100px',
                                    border: 'none',
                                    fontSize: '1.4rem',
                                    fontWeight: '700',
                                    cursor: 'pointer',
                                    boxShadow: '0 10px 15px -3px rgba(249, 115, 22, 0.4)',
                                    transition: 'transform 0.2s',
                                    minWidth: '240px'
                                }}
                                onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                            >
                                Okay
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <style>
                {`
                    @media (max-width: 1024px) {
                        .pv-container { padding: 2rem 1.5rem !important; }
                    }
                    @media (max-width: 768px) {
                        .pv-header { padding: 1rem 1.25rem !important; }
                        .pv-title { font-size: 1.8rem !important; padding: 0 1rem !important; }
                        .pv-container { padding: 1rem 0 !important; }
                        .pv-card { 
                            padding: 1.25rem !important; 
                            border-radius: 0 !important; 
                            background-color: transparent !important;
                            border: none !important;
                            box-shadow: none !important;
                            boxShadow: none !important;
                        }
                        .pv-form-grid { grid-template-columns: 1fr !important; gap: 1.25rem !important; }
                        .pv-summary-card { 
                            padding: 1.25rem !important; 
                            border-radius: 0 !important; 
                            background-color: transparent !important;
                            border: none !important;
                            box-shadow: none !important;
                        }
                        .pv-button { width: 100% !important; min-width: unset !important; padding: 1rem 2rem !important; font-size: 1.1rem !important; }
                        .pv-modal { padding: 2.5rem 1.5rem !important; border-radius: 20px !important; }
                        .pv-modal-title { font-size: 1.8rem !important; margin-bottom: 2rem !important; }
                        .pv-flex-row { flex-direction: column !important; align-items: stretch !important; gap: 1.5rem !important; padding: 0 1rem !important; }
                        .pv-flex-row > div { width: 100% !important; }
                        .pv-grid-3col { grid-template-columns: 1fr !important; gap: 1.25rem !important; }
                        .pv-amount-row { flex-direction: column !important; align-items: stretch !important; gap: 1.5rem !important; padding: 0 1rem !important; }
                        .pv-amount-row > div { width: 100% !important; }
                        .pv-success-grid { grid-template-columns: 1fr !important; gap: 2.5rem !important; padding: 0 1rem !important; }

                        /* Ensure inputs don't overflow */
                        .pv-card input, .pv-card select {
                            width: 100% !important;
                            box-sizing: border-box !important;
                            min-width: 0 !important;
                        }
                    }
                `}
            </style>

            {/* Header with Logo and Home */}
            <header className="pv-header" style={{
                width: '100%',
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
                >
                    <Home size={18} /> Home
                </button>
            </header>

            <main className="pv-container" style={{
                flex: 1,
                width: '100%',
                display: 'grid',
                placeItems: 'center',
                padding: '2rem 1rem',
                backgroundColor: '#FFFFFF'
            }}>
                {currentStep === 0 ? (
                    <div style={{
                        width: '100%',
                        maxWidth: '900px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        margin: '0 auto'
                    }}>
                        <h1 className="pv-title" style={{ fontSize: '2rem', fontWeight: '800', color: '#000', marginBottom: '2.5rem', textAlign: 'center' }}>
                            Billing Summary
                        </h1>

                        <div className="pv-card" style={{
                            width: '100%',
                            margin: '0 auto',
                            backgroundColor: 'white',
                            borderRadius: '16px',
                            border: '1.5px solid #FFEDD5',
                            padding: '3rem 3.5rem',
                            boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '2rem'
                        }}>
                            {/* Row 1: Email, Name, Phone */}
                            <div className="pv-form-grid" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '2.5rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Email Address <span style={{ color: '#EF4444' }}>*</span></label>
                                    <input
                                        name="email"
                                        value={billingData.email}
                                        onChange={handleChange}
                                        style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: submitAttempted && !billingData.email ? '1.5px solid #EF4444' : '1.5px solid #FED7AA', background: submitAttempted && !billingData.email ? '#FEF2F2' : '#fff', fontSize: '1rem', outline: 'none' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Full Name <span style={{ color: '#EF4444' }}>*</span></label>
                                    <input
                                        name="fullName"
                                        value={billingData.fullName}
                                        onChange={handleChange}
                                        style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: submitAttempted && !billingData.fullName ? '1.5px solid #EF4444' : '1.5px solid #FED7AA', background: submitAttempted && !billingData.fullName ? '#FEF2F2' : '#fff', fontSize: '1rem', outline: 'none' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Phone Number <span style={{ color: '#EF4444' }}>*</span></label>
                                    <input
                                        name="phone"
                                        value={billingData.phone}
                                        onChange={handleChange}
                                        placeholder="Enter Phone Number"
                                        style={{ 
                                            width: '100%', 
                                            padding: '1rem', 
                                            borderRadius: '8px', 
                                            border: submitAttempted && !billingData.phone ? '1.5px solid #EF4444' : '1.5px solid #FED7AA', 
                                            background: submitAttempted && !billingData.phone ? '#FEF2F2' : '#fff', 
                                            fontSize: '1rem', 
                                            outline: 'none' 
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Row 2: Street Address */}
                            <div>
                                <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Street Address <span style={{ color: '#EF4444' }}>*</span></label>
                                <input
                                    name="streetAddress"
                                    value={billingData.streetAddress}
                                    onChange={handleChange}
                                    style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: submitAttempted && !billingData.streetAddress ? '1.5px solid #EF4444' : '1.5px solid #FED7AA', background: submitAttempted && !billingData.streetAddress ? '#FEF2F2' : '#fff', fontSize: '1rem', outline: 'none' }}
                                />
                            </div>

                            {/* Row 3: City, Pincode, State */}
                            <div className="pv-grid-3col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>City <span style={{ color: '#EF4444' }}>*</span></label>
                                    <input
                                        name="city"
                                        value={billingData.city}
                                        onChange={handleChange}
                                        style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: submitAttempted && !billingData.city ? '1.5px solid #EF4444' : '1.5px solid #FED7AA', background: submitAttempted && !billingData.city ? '#FEF2F2' : '#fff', fontSize: '1rem', outline: 'none' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>Pincode <span style={{ color: '#EF4444' }}>*</span></label>
                                    <input
                                        name="pincode"
                                        value={billingData.pincode}
                                        onChange={handleChange}
                                        style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: submitAttempted && !billingData.pincode ? '1.5px solid #EF4444' : '1.5px solid #FED7AA', background: submitAttempted && !billingData.pincode ? '#FEF2F2' : '#fff', fontSize: '1rem', outline: 'none' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '1.1rem', fontWeight: '700', color: '#1E293B', marginBottom: '0.75rem' }}>State <span style={{ color: '#EF4444' }}>*</span></label>
                                    <input
                                        name="state"
                                        value={billingData.state}
                                        onChange={handleChange}
                                        style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: submitAttempted && !billingData.state ? '1.5px solid #EF4444' : '1.5px solid #FED7AA', background: submitAttempted && !billingData.state ? '#FEF2F2' : '#fff', fontSize: '1rem', outline: 'none' }}
                                    />
                                </div>
                            </div>

                            {/* Data Retention Policy Row */}
                            <div className="pv-flex-row" style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                padding: '1.5rem 2rem', borderRadius: '12px', border: '1.5px solid #FED7AA', background: 'white'
                            }}>
                                <div>
                                    <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#000', margin: '0 0 4px 0' }}>Data Retention Policy</h3>
                                    <p style={{ margin: 0, color: '#64748B', fontWeight: '500' }}>Duration to keep Event alive before automatic secure deletion</p>
                                </div>
                                <div style={{ position: 'relative', width: '160px' }}>
                                    <div
                                        onClick={() => setShowRetentionDropdown(!showRetentionDropdown)}
                                        style={{
                                            padding: '0.75rem 1rem', borderRadius: '8px', border: '1.5px solid #FED7AA',
                                            display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: 'white'
                                        }}
                                    >
                                        <span style={{ fontWeight: '700' }}>{billingData.dataRetention}</span>
                                        <ChevronDown size={20} />
                                    </div>
                                    <AnimatePresence>
                                        {showRetentionDropdown && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                                                style={{ position: 'absolute', bottom: '100%', left: 0, right: 0, background: 'white', border: '1px solid #E2E8F0', borderRadius: '8px', marginBottom: '4px', zIndex: 100, overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                                            >
                                                {retentionOptions.map(opt => (
                                                    <div key={opt} onClick={() => { setBillingData(prev => ({ ...prev, dataRetention: opt })); setShowRetentionDropdown(false); }} style={{ padding: '0.75rem 1rem', cursor: 'pointer' }} onMouseOver={(e) => e.currentTarget.style.background = '#FFF7ED'} onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>{opt}</div>
                                                ))}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>

                            {/* Size of the Event Row */}
                            <div className="pv-flex-row" style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                padding: '1.5rem 2rem', borderRadius: '12px', border: '1.5px solid #FED7AA', background: 'white'
                            }}>
                                <div>
                                    <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#000', margin: '0 0 4px 0' }}>Size of the Event</h3>
                                    <p style={{ margin: 0, color: '#64748B', fontWeight: '500' }}>Expected number of attendees</p>
                                </div>
                                <div style={{ position: 'relative', width: '160px' }}>
                                    <div
                                        onClick={() => setShowEventSizeDropdown(!showEventSizeDropdown)}
                                        style={{
                                            padding: '0.75rem 1rem', borderRadius: '8px', border: '1.5px solid #FED7AA',
                                            display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: 'white'
                                        }}
                                    >
                                        <span style={{ fontWeight: '700' }}>{billingData.eventSize}</span>
                                        <ChevronDown size={20} />
                                    </div>
                                    <AnimatePresence>
                                        {showEventSizeDropdown && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                                                style={{ position: 'absolute', bottom: '100%', left: 0, right: 0, background: 'white', border: '1px solid #E2E8F0', borderRadius: '8px', marginBottom: '4px', zIndex: 100, overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                                            >
                                                {eventSizeOptions.map(opt => (
                                                    <div key={opt} onClick={() => { setBillingData(prev => ({ ...prev, eventSize: opt })); setShowEventSizeDropdown(false); }} style={{ padding: '0.75rem 1rem', cursor: 'pointer' }} onMouseOver={(e) => e.currentTarget.style.background = '#FFF7ED'} onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>{opt}</div>
                                                ))}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>

                            {/* Amount and Record Button */}
                            <div className="pv-amount-row" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: '1rem' }}>
                                <div style={{ width: '320px' }}>
                                    <label style={{ display: 'block', fontSize: '1.25rem', fontWeight: '800', color: '#000', marginBottom: '0.75rem' }}>$ Amount</label>
                                    <input
                                        name="amount"
                                        value={billingData.amount}
                                        readOnly
                                        style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1.5px solid #FED7AA', fontSize: '1.1rem', fontWeight: '700', outline: 'none' }}
                                    />
                                </div>
                                <button
                                    onClick={handleRecordTransaction}
                                    disabled={isProcessing}
                                    className="pv-button"
                                    style={{
                                        padding: '1rem 3rem',
                                        borderRadius: '100px',
                                        backgroundColor: isProcessing ? '#FED7AA' : '#F97316',
                                        color: 'white',
                                        border: 'none',
                                        fontWeight: '800',
                                        fontSize: '1.2rem',
                                        cursor: isProcessing ? 'not-allowed' : 'pointer',
                                        boxShadow: isProcessing ? 'none' : '0 10px 20px -5px rgba(249, 115, 22, 0.4)',
                                        transition: 'all 0.2s',
                                        minWidth: '320px'
                                    }}
                                    onMouseOver={(e) => { if (!isProcessing) e.currentTarget.style.transform = 'translateY(-2px)' }}
                                    onMouseOut={(e) => { if (!isProcessing) e.currentTarget.style.transform = 'translateY(0)' }}
                                >
                                    {isProcessing ? 'Processing...' : 'Process Payment'}
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div style={{ width: '100%', maxWidth: '1100px', position: 'relative' }}>
                        {/* Success Toast */}
                        <AnimatePresence>
                            {isUploaded && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95, y: -20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95, y: -20 }}
                                    style={{
                                        position: 'absolute',
                                        top: '-100px',
                                        right: '0',
                                        backgroundColor: 'white',
                                        border: '1.5px solid #10B981',
                                        borderRadius: '12px',
                                        padding: '1.25rem 2rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '16px',
                                        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                                        zIndex: 100
                                    }}
                                >
                                    <div style={{ backgroundColor: '#10B981', borderRadius: '50%', padding: '6px', display: 'flex' }}>
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '1.25rem', fontWeight: '800', color: '#10B981', lineHeight: '1', marginBottom: '4px' }}>Success</div>
                                        <div style={{ fontSize: '1rem', fontWeight: '600', color: '#64748B' }}>Receipt Uploaded Successfully</div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="pv-success-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2.5rem', width: '100%', marginTop: '2rem' }}>
                            {/* Left Column: Upload Receipt */}
                            <div className="pv-summary-card" style={{
                                backgroundColor: 'white',
                                borderRadius: '16px',
                                border: '1.5px solid #FFEDD5',
                                padding: '3.5rem 3rem',
                                boxShadow: '0 4px 25px -5px rgba(0, 0, 0, 0.05)',
                                display: 'flex',
                                flexDirection: 'column',
                                textAlign: 'left',
                                gap: '2.5rem'
                            }}>
                                <h2 style={{ fontSize: '2.25rem', fontWeight: '800', color: '#000', margin: 0 }}>Upload Receipt</h2>

                                <div style={{
                                    width: '100%',
                                    aspectRatio: '1.4 / 1',
                                    border: isUploaded ? 'none' : '2px dashed #FED7AA',
                                    borderRadius: '20px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '1.5rem',
                                    padding: '2rem',
                                    background: isUploaded ? '#D1D5DB' : 'white',
                                    transition: 'all 0.3s',
                                    boxShadow: '0 4px 12px rgba(0,0,0,0.02)'
                                }}>
                                    {isUploaded && previewUrl ? (
                                        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                                            <img 
                                                src={previewUrl} 
                                                alt="Receipt Preview" 
                                                style={{ 
                                                    width: '100%', 
                                                    height: '100%', 
                                                    objectFit: 'contain',
                                                    borderRadius: '12px'
                                                }} 
                                            />
                                            <button 
                                                onClick={triggerFilePicker}
                                                style={{
                                                    position: 'absolute',
                                                    bottom: '10px',
                                                    right: '10px',
                                                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                                                    border: '1px solid #FED7AA',
                                                    padding: '4px 12px',
                                                    borderRadius: '8px',
                                                    fontSize: '0.8rem',
                                                    fontWeight: '700',
                                                    color: '#F97316',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                Change
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <div style={{ color: '#F97316' }}>
                                                <UploadCloud size={80} strokeWidth={1.2} />
                                            </div>
                                            <p style={{ fontSize: '1.2rem', fontWeight: '600', color: '#475569', margin: 0, textAlign: 'center' }}>
                                                Upload a photo of your transaction receipt
                                            </p>
                                            <p style={{ fontSize: '0.9rem', fontWeight: '500', color: '#EF4444', margin: '-10px 0 0 0', textAlign: 'center', opacity: 0.8 }}>
                                                Please upload the image of the Receipt that was downloaded in the previous step
                                            </p>
                                            <button
                                                onClick={triggerFilePicker}
                                                style={{
                                                    padding: '0.85rem 2.5rem',
                                                    borderRadius: '100px',
                                                    border: '1.5px solid #F97316',
                                                    background: 'white',
                                                    color: '#F97316',
                                                    fontWeight: '700',
                                                    fontSize: '1.1rem',
                                                    cursor: 'pointer',
                                                    boxShadow: '0 4px 10px rgba(249, 115, 22, 0.1)'
                                                }}
                                            >
                                                Upload Receipt
                                            </button>
                                        </>
                                    )}
                                </div>

                                <p style={{ color: '#000', fontWeight: '600', fontSize: '1.1rem', textAlign: 'center', margin: 0 }}>Record Photos transaction</p>

                                {/* <button
                                    onClick={triggerPaymentSuccess}
                                    disabled={!isUploaded}
                                    className="pv-button"
                                    style={{
                                        padding: '1rem 3.5rem',
                                        borderRadius: '100px',
                                        backgroundColor: !isUploaded ? '#CBD5E1' : '#F97316',
                                        color: 'white',
                                        border: 'none',
                                        fontWeight: '800',
                                        fontSize: '1.2rem',
                                        cursor: !isUploaded ? 'not-allowed' : 'pointer',
                                        alignSelf: 'center',
                                        boxShadow: !isUploaded ? 'none' : '0 10px 15px -3px rgba(249, 115, 22, 0.3)',
                                        minWidth: '240px'
                                    }}
                                >
                                    Skip Upload (Admin only)
                                </button> */}
                            </div>

                            {/* Right Column: Transaction Recorded */}
                            <div style={{
                                backgroundColor: 'white',
                                borderRadius: '16px',
                                border: '1.5px solid #FFEDD5',
                                padding: '3.5rem 3rem',
                                boxShadow: '0 4px 25px -5px rgba(0, 0, 0, 0.05)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2.5rem'
                            }}>
                                <h2 style={{ fontSize: '2.25rem', fontWeight: '800', color: '#000', margin: 0 }}>Transaction Recorded</h2>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                    {[
                                        { label: '$ Amount', value: billingData.amount },
                                        { label: 'Date', value: formattedDate },
                                        { label: 'Name', value: billingData.fullName },
                                        { label: 'Phone Number', value: billingData.phone || '1234567890' }
                                    ].map((field, idx) => (
                                        <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 1.75rem', border: '1.5px solid #FED7AA', borderRadius: '12px' }}>
                                            <span style={{ fontSize: '1.15rem', fontWeight: '700', color: '#000' }}>{field.label}</span>
                                            <span style={{ fontSize: '1.15rem', fontWeight: '800', color: '#000' }}>{field.value}</span>
                                        </div>
                                    ))}
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem', alignSelf: 'center' }}>
                                    <button
                                        onClick={triggerPaymentSuccess}
                                        disabled={!isUploaded}
                                        style={{
                                            padding: '1.1rem 5rem',
                                            borderRadius: '100px',
                                            backgroundColor: !isUploaded ? '#CBD5E1' : '#F97316',
                                            color: 'white',
                                            border: 'none',
                                            fontWeight: '800',
                                            fontSize: '1.25rem',
                                            cursor: !isUploaded ? 'not-allowed' : 'pointer',
                                            boxShadow: !isUploaded ? 'none' : '0 10px 15px -3px rgba(249, 115, 22, 0.4)',
                                            width: '100%'
                                        }}
                                    >
                                        Pay
                                    </button>

                                    <button
                                        onClick={handleDownloadReceipt}
                                        style={{
                                            padding: '0.85rem 3rem',
                                            borderRadius: '100px',
                                            backgroundColor: 'white',
                                            color: '#F97316',
                                            border: '1.5px solid #F97316',
                                            fontWeight: '700',
                                            fontSize: '1.1rem',
                                            cursor: 'pointer',
                                            boxShadow: '0 4px 10px rgba(249, 115, 22, 0.1)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px',
                                            width: '100%'
                                        }}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                                            <polyline points="7 10 12 15 17 10"/>
                                            <line x1="12" y1="15" x2="12" y2="3"/>
                                        </svg>
                                        Download Receipt
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* Hidden Receipt Template for Image Generation */}
            <div style={{ position: 'absolute', left: '-9999px', top: '-9999px' }}>
                <div
                    ref={receiptRef}
                    style={{
                        width: '800px',
                        height: '1132px', // A4 Aspect Ratio (1 : 1.414)
                        padding: '80px',
                        backgroundColor: '#FFFFFF',
                        color: '#1E293B',
                        fontFamily: '"Outfit", "Inter", sans-serif',
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '32px',
                        overflow: 'hidden'
                    }}
                >
                    {/* Decorative Header Gradient */}
                    <div style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: '8px',
                        background: 'linear-gradient(90deg, #F97316 0%, #FB923C 100%)'
                    }} />

                    {/* Logo & Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                            <div style={{ fontSize: '32px', fontWeight: '900', color: '#000', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>EVENT MANAGEMENT COMPANY</div>
                            <div style={{ fontSize: '14px', color: '#64748B', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Event Photography Suite</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '16px', fontWeight: '700', color: '#F97316' }}>RECEIPT</div>
                            <div style={{ fontSize: '12px', color: '#94A3B8' }}>{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
                        </div>
                    </div>

                    {/* Event Name Banner */}
                    <div style={{
                        margin: '8px 0',
                        padding: '16px 20px',
                        backgroundColor: '#FFF7ED',
                        borderRadius: '8px',
                        borderLeft: '4px solid #F97316'
                    }}>
                        <div style={{ fontSize: '12px', fontWeight: '800', color: '#C2410C', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Event Name</div>
                        <div style={{ fontSize: '24px', fontWeight: '800', color: '#000', marginTop: '4px' }}>{formData?.eventName || 'Private Event'}</div>
                    </div>

                    <div style={{ height: '1px', backgroundColor: '#F1F5F9', margin: '4px 0' }} />

                    {/* Billing Details */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
                        <div>
                            <div style={{ fontSize: '12px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', marginBottom: '12px' }}>Billed To</div>
                            <div style={{ fontSize: '18px', fontWeight: '700', color: '#1E293B' }}>{billingData.fullName}</div>
                            <div style={{ fontSize: '14px', color: '#64748B', marginTop: '4px' }}>{billingData.email}</div>
                            <div style={{ fontSize: '14px', color: '#64748B', marginTop: '4px', lineHeight: '1.5' }}>
                                {billingData.streetAddress}<br />
                                {billingData.city}, {billingData.state} - {billingData.pincode}
                            </div>
                        </div>
                        <div>
                            <div style={{ fontSize: '12px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', marginBottom: '12px' }}>Event Details</div>
                            <div style={{ fontSize: '14px', color: '#1E293B' }}><span style={{ fontWeight: '600' }}>Capacity:</span> {billingData.eventSize} Attendees</div>
                            <div style={{ fontSize: '14px', color: '#1E293B', marginTop: '8px' }}><span style={{ fontWeight: '600' }}>Retention:</span> {billingData.dataRetention}</div>
                        </div>
                    </div>

                    <div style={{ margin: '32px 0', padding: '24px', backgroundColor: '#F8FAFC', borderRadius: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ fontSize: '16px', fontWeight: '600', color: '#64748B' }}>Total Amount Paid</div>
                            <div style={{ fontSize: '32px', fontWeight: '800', color: '#F97316' }}>${billingData.amount}.00</div>
                        </div>
                    </div>

                    <div style={{ marginTop: 'auto', textAlign: 'center', paddingBottom: '40px' }}>
                        <div style={{ fontSize: '14px', color: '#64748B' }}>Thank you for choosing Event Management Company to capture your memories.</div>
                        <div style={{ fontSize: '12px', color: '#CBD5E1', marginTop: '8px' }}>This is an electronically generated receipt.</div>
                    </div>

                    {/* Decorative Corner Accent */}
                    <div style={{
                        position: 'absolute',
                        bottom: '-200px',
                        right: '-200px',
                        width: '400px',
                        height: '400px',
                        background: 'radial-gradient(circle, #FED7AA 0%, transparent 70%)',
                        opacity: '0.2',
                        borderRadius: '50%'
                    }} />
                </div>
            </div>
        </motion.div>
    );
};

export default PaymentView;
