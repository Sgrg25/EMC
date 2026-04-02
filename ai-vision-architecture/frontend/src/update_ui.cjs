const fs = require('fs');
const file = 'pages/EventRegistration.jsx';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

const replacements = [
    {
        from: `    return (
        <div style={{ minHeight: '100vh', backgroundColor: '#F8FAFC', color: '#1E293B', display: 'flex', flexDirection: 'column', fontFamily: '"Inter", sans-serif', position: 'relative', overflow: 'hidden' }}>
            <BackgroundDecoration />`,
        to: `    return (
        <div style={{ minHeight: '100vh', backgroundColor: '#f5f5f5', color: '#1E293B', display: 'flex', flexDirection: 'column', fontFamily: '"Inter", sans-serif', position: 'relative', overflow: 'hidden' }}>`
    },
    {
        from: `            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', padding: '3rem 1rem', position: 'relative', zIndex: 1 }}>
                {showPayment ? (
                    <PaymentView
                        onBack={() => setShowPayment(false)}
                        onSuccess={handlePaymentSuccess}
                        formData={formData}
                    />
                ) : (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ width: '100%', maxWidth: '720px' }}>
                        <StandardCard>
                            <div style={{ padding: '2.5rem 2.5rem 0' }}>
                                <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#1E293B', margin: '0 0 0.5rem 0' }}>New Event</h1>
                                <p style={{ color: '#64748B', margin: 0 }}>Configure the details for your upcoming event.</p>
                            </div>

                            <div style={{ display: 'flex', gap: '2rem', padding: '0 2.5rem', marginTop: '2rem', borderBottom: '1px solid #F1F5F9' }}>
                                {tabs.map((tab, idx) => (
                                    <button key={idx} onClick={() => setActiveTab(idx)} style={{ padding: '1rem 0', background: 'none', border: 'none', borderBottom: activeTab === idx ? '2px solid #6366F1' : '2px solid transparent', color: activeTab === idx ? '#4F46E5' : '#64748B', fontWeight: '600', fontSize: '0.9rem', cursor: 'pointer' }}>
                                        {tab}
                                    </button>
                                ))}
                            </div>`,
        to: `            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '3rem 1rem', position: 'relative', zIndex: 1 }}>
                {showPayment ? (
                    <PaymentView
                        onBack={() => setShowPayment(false)}
                        onSuccess={handlePaymentSuccess}
                        formData={formData}
                    />
                ) : (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ width: '100%', maxWidth: '500px' }}>
                        <StandardCard style={{ borderRadius: '16px', border: '1px solid rgba(249, 115, 22, 0.2)', boxShadow: '0 8px 24px rgba(0,0,0,0.04)' }}>
                            <div style={{ padding: '2.5rem 2.5rem 0', textAlign: 'center' }}>
                                <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#000000', margin: '0 0 0.5rem 0' }}>New Event</h1>
                                <p style={{ color: '#666666', fontSize: '14px', margin: 0 }}>Configure the details for your upcoming event.</p>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', padding: '0 2.5rem', marginTop: '1.5rem', borderBottom: '1px solid #eee' }}>
                                {tabs.map((tab, idx) => (
                                    <button key={idx} onClick={() => setActiveTab(idx)} style={{ padding: '0.75rem 0', background: 'none', border: 'none', borderBottom: activeTab === idx ? '2px solid #f97316' : '2px solid transparent', color: activeTab === idx ? '#f97316' : '#999', fontWeight: '600', fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s' }}>
                                        {tab}
                                    </button>
                                ))}
                            </div>`
    },
    {
        from: `                                            {activeTab === 0 && (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                                    <div>
                                                        <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Event Name</label>
                                                        <input type="text" name="eventName" placeholder="Summer Gala 2024" value={formData.eventName} onChange={handleChange} required style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '0.95rem', background: '#F8FAFC', outline: 'none' }} />
                                                    </div>
                                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                                        <div>
                                                            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Date</label>
                                                            <input type="date" name="eventDate" value={formData.eventDate} onChange={handleChange} required style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#F8FAFC', outline: 'none' }} />
                                                        </div>
                                                        <div>
                                                            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Time</label>
                                                            <input type="time" name="eventTime" value={formData.eventTime} onChange={handleChange} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#F8FAFC', outline: 'none' }} />
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Venue / Location</label>
                                                        <div style={{ position: 'relative' }}>
                                                            <MapPin size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                                            <input type="text" name="facility" placeholder="Grand Ballroom" value={formData.facility} onChange={handleChange} required style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#F8FAFC', outline: 'none' }} />
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', color: '#334155', marginBottom: '0.5rem' }}>Occasion Type</label>
                                                        <select name="eventType" value={formData.eventType} onChange={handleChange} required style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#F8FAFC', outline: 'none', appearance: 'none', cursor: 'pointer' }}>
                                                            <option value="wedding">Wedding</option>
                                                            <option value="birthday">Birthday</option>
                                                            <option value="corporate">Corporate</option>
                                                        </select>
                                                    </div>
                                                </div>
                                            )}`,
        to: `                                            {activeTab === 0 && (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                                    <div>
                                                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Event Name</label>
                                                        <input type="text" name="eventName" placeholder="Summer Gala 2024" value={formData.eventName} onChange={handleChange} required style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', background: '#fff', outline: 'none', transition: 'border 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#f97316'} onBlur={(e) => e.target.style.borderColor = '#ddd'} />
                                                    </div>
                                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                                                        <div>
                                                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Date</label>
                                                            <div style={{ position: 'relative' }}>
                                                                <Calendar size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                                                                <input type="date" name="eventDate" value={formData.eventDate} onChange={handleChange} required style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', transition: 'border 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#f97316'} onBlur={(e) => e.target.style.borderColor = '#ddd'} />
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Time</label>
                                                            <input type="time" name="eventTime" value={formData.eventTime} onChange={handleChange} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', transition: 'border 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#f97316'} onBlur={(e) => e.target.style.borderColor = '#ddd'} />
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Venue / Location</label>
                                                        <div style={{ position: 'relative' }}>
                                                            <MapPin size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                                                            <input type="text" name="facility" placeholder="Grand Ballroom" value={formData.facility} onChange={handleChange} required style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', transition: 'border 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#f97316'} onBlur={(e) => e.target.style.borderColor = '#ddd'} />
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Occasion Type</label>
                                                        <select name="eventType" value={formData.eventType} onChange={handleChange} required style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', appearance: 'none', cursor: 'pointer', transition: 'border 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#f97316'} onBlur={(e) => e.target.style.borderColor = '#ddd'}>
                                                            <option value="wedding">Wedding</option>
                                                            <option value="birthday">Birthday</option>
                                                            <option value="corporate">Corporate</option>
                                                        </select>
                                                    </div>
                                                </div>
                                            )}`
    },
    {
        from: `                                            {activeTab === 2 && (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                                    <div style={{ borderTop: 'none' }}>
                                                        <h3 style={{ fontSize: '1rem', fontWeight: '800', color: '#1E293B', marginBottom: '1.25rem' }}>Event Owner Details</h3>
                                                        <style>
                                                            {` + '`\n                                                                .contact-input::placeholder {\n                                                                    color: #64748B;\n                                                                    opacity: 1;\n                                                                }\n                                                            `' + `}
                                                        </style>
                                                        <div style={{ display: 'grid', gap: '1.25rem' }}>
                                                            <input className="form-input contact-input" placeholder="Event Owner Name" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#F8FAFC', outline: 'none', color: '#1E293B' }} name="ownerName" value={formData.ownerName} onChange={handleChange} />
                                                            <input className="form-input contact-input" placeholder="Event Owner Email Address" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#F8FAFC', outline: 'none', color: '#1E293B' }} name="ownerEmail" value={formData.ownerEmail} onChange={handleChange} />
                                                        </div>
                                                    </div>
                                                </div>
                                            )}`,
        to: `                                            {activeTab === 2 && (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                                    <div style={{ borderTop: 'none' }}>
                                                        <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#111', marginBottom: '1rem', textAlign: 'center' }}>Event Owner Details</h3>
                                                        <style>
                                                            {` + '`\n                                                                .contact-input::placeholder {\n                                                                    color: #999;\n                                                                    opacity: 1;\n                                                                }\n                                                            `' + `}
                                                        </style>
                                                        <div style={{ display: 'grid', gap: '1.25rem' }}>
                                                            <div>
                                                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>OWNER NAME</label>
                                                                <input className="form-input contact-input" placeholder="Owner Name" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', color: '#111', transition: 'border 0.2s' }} name="ownerName" value={formData.ownerName} onChange={handleChange} onFocus={(e) => e.target.style.borderColor = '#f97316'} onBlur={(e) => e.target.style.borderColor = '#ddd'} />
                                                            </div>
                                                            <div>
                                                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#111', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>EMAIL ADDRESS</label>
                                                                <input className="form-input contact-input" placeholder="Email Address" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', color: '#111', transition: 'border 0.2s' }} name="ownerEmail" value={formData.ownerEmail} onChange={handleChange} onFocus={(e) => e.target.style.borderColor = '#f97316'} onBlur={(e) => e.target.style.borderColor = '#ddd'} />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}`
    },
    {
        from: `                                    <div style={{
                                        display: 'flex',
                                        gap: '1rem',
                                        marginTop: '3rem',
                                        paddingTop: '1.5rem',
                                        borderTop: '1px solid #F1F5F9',
                                        flexWrap: 'wrap',
                                        position: 'relative',
                                        zIndex: 10
                                    }}>
                                        {activeTab > 0 && (
                                            <button type="button" onClick={() => setActiveTab(activeTab - 1)} style={{ padding: '0.75rem 1.5rem', borderRadius: '10px', fontWeight: '600', border: '1px solid #E2E8F0', background: 'white', color: '#64748B', cursor: 'pointer', flex: '1 1 auto' }}>Back</button>
                                        )}
                                        <button
                                            type={activeTab === tabs.length - 1 ? "button" : "submit"}
                                            onClick={activeTab === tabs.length - 1 ? () => setShowPayment(true) : undefined}
                                            disabled={isSubmitting}
                                            style={{ flex: '2 1 200px', padding: '0.75rem 1.5rem', borderRadius: '10px', fontWeight: '700', background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)', border: 'none', color: 'white', cursor: 'pointer', boxShadow: '0 4px 12px rgba(99, 102, 241, 0.2)' }}
                                        >
                                            {isSubmitting ? 'Creating...' : (activeTab === tabs.length - 1 ? 'Proceed to Payment' : 'Continue')}
                                        </button>
                                    </div>`,
        to: `                                    <div style={{
                                        display: 'flex',
                                        gap: '1rem',
                                        marginTop: '2rem',
                                        paddingTop: '1.5rem',
                                        borderTop: '1px solid #eee',
                                        flexWrap: 'wrap',
                                        position: 'relative',
                                        zIndex: 10
                                    }}>
                                        {activeTab > 0 && (
                                            <button type="button" onClick={() => setActiveTab(activeTab - 1)} style={{ padding: '0.75rem 1.5rem', borderRadius: '24px', fontWeight: '600', border: '1px solid #ddd', background: '#fff', color: '#666', cursor: 'pointer', flex: '1 1 auto', transition: 'all 0.2s' }}>Back</button>
                                        )}
                                        <button
                                            type={activeTab === tabs.length - 1 ? "button" : "submit"}
                                            onClick={activeTab === tabs.length - 1 ? () => setShowPayment(true) : undefined}
                                            disabled={isSubmitting}
                                            style={{ flex: '2 1 200px', width: '100%', padding: '0.85rem 1.5rem', borderRadius: '24px', fontWeight: '600', background: '#f97316', border: 'none', color: '#fff', cursor: 'pointer', boxShadow: '0 4px 12px rgba(249, 115, 22, 0.2)', transition: 'background 0.2s' }}
                                            onMouseOver={(e) => e.target.style.background = '#ea580c'}
                                            onMouseOut={(e) => e.target.style.background = '#f97316'}
                                        >
                                            {isSubmitting ? 'Creating...' : (activeTab === tabs.length - 1 ? 'Proceed to Payment' : 'Continue')}
                                        </button>
                                    </div>`
    }
];

let success = true;
for (let i = 0; i < replacements.length; i++) {
    const { from, to } = replacements[i];
    if (content.includes(from)) {
        content = content.replace(from, to);
        console.log("Replaced chunk", i + 1);
    } else {
        console.error("COULD NOT FIND STRING CHUNK", i + 1, ":\\n", from.substring(0, 100) + '...');
        success = false;
    }
}

if (success) {
    fs.writeFileSync(file, content, 'utf8');
    console.log("Successfully updated EventRegistration.jsx");
} else {
    process.exit(1);
}
