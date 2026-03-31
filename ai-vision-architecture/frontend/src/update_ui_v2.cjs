const fs = require('fs');
const file = 'pages/EventRegistration.jsx';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

const replacements = [
    {
        // Change header to left-aligned and update padding
        from: `                            <div style={{ padding: '2.5rem 2.5rem 0', textAlign: 'center' }}>
                                <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#000000', margin: '0 0 0.5rem 0' }}>New Event</h1>
                                <p style={{ color: '#666666', fontSize: '14px', margin: 0 }}>Configure the details for your upcoming event.</p>
                            </div>`,
        to: `                            <div style={{ padding: '2rem 2.5rem 0.5rem', textAlign: 'left' }}>
                                <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#000', margin: '0 0 4px 0' }}>New Event</h1>
                                <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>Configure the details for your upcoming event.</p>
                            </div>`
    },
    {
        // Align tabs to the left and adjust padding
        from: `                            <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', padding: '0 2.5rem', marginTop: '1.5rem', borderBottom: '1px solid #eee' }}>`,
        to: `                            <div style={{ display: 'flex', justifyContent: 'flex-start', gap: '2rem', padding: '0 2.5rem', marginTop: '1rem', borderBottom: '1px solid #eee' }}>`
    },
    {
        // Adjust button group: Continue center, Cancel next to it
        from: `                                    <div style={{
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
                                    </div>`,
        to: `                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'center',
                                        gap: '12px',
                                        marginTop: '2.5rem',
                                        paddingTop: '1.5rem',
                                        borderTop: '1px solid #f1f1f1',
                                        position: 'relative',
                                        zIndex: 10
                                    }}>
                                        <button
                                            type={activeTab === tabs.length - 1 ? "button" : "submit"}
                                            onClick={activeTab === tabs.length - 1 ? () => setShowPayment(true) : undefined}
                                            disabled={isSubmitting}
                                            style={{ minWidth: '140px', padding: '10px 32px', borderRadius: '24px', fontWeight: '600', background: '#f97316', border: 'none', color: '#fff', cursor: 'pointer', boxShadow: '0 4px 12px rgba(249, 115, 22, 0.2)', transition: 'all 0.2s' }}
                                            onMouseOver={(e) => e.target.style.background = '#ea580c'}
                                            onMouseOut={(e) => e.target.style.background = '#f97316'}
                                        >
                                            {isSubmitting ? 'Creating...' : (activeTab === tabs.length - 1 ? 'Proceed to Payment' : 'Continue')}
                                        </button>
                                        <button type="button" onClick={() => navigate('/events')} style={{ minWidth: '100px', padding: '10px 24px', borderRadius: '24px', fontWeight: '600', border: '1px solid #f97316', background: '#fff', color: '#f97316', cursor: 'pointer', transition: 'all 0.2s' }}>Cancel</button>
                                    </div>`
    },
    {
        // Update input/select styles for consistency
        from: `                                                        <input type="text" name="eventName" placeholder="Summer Gala 2024" value={formData.eventName} onChange={handleChange} required style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', background: '#fff', outline: 'none', transition: 'border 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#f97316'} onBlur={(e) => e.target.style.borderColor = '#ddd'} />`,
        to: `                                                        <input type="text" name="eventName" placeholder="Joe's Birthday" value={formData.eventName} onChange={handleChange} required style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', fontSize: '14px', background: '#fff', outline: 'none', transition: 'all 0.2s' }} onFocus={(e) => { e.target.style.borderColor = '#f97316'; e.target.style.boxShadow = '0 0 0 2px rgba(249,115,22,0.1)'; }} onBlur={(e) => { e.target.style.borderColor = '#ddd'; e.target.style.boxShadow = 'none'; }} />`
    },
    {
        from: `                                                                <input type="date" name="eventDate" value={formData.eventDate} onChange={handleChange} required style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', transition: 'border 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#f97316'} onBlur={(e) => e.target.style.borderColor = '#ddd'} />`,
        to: `                                                                <input type="date" name="eventDate" value={formData.eventDate} onChange={handleChange} required style={{ width: '100%', padding: '12px 12px 12px 40px', borderRadius: '10px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', transition: 'all 0.2s' }} onFocus={(e) => { e.target.style.borderColor = '#f97316'; e.target.style.boxShadow = '0 0 0 2px rgba(249,115,22,0.1)'; }} onBlur={(e) => { e.target.style.borderColor = '#ddd'; e.target.style.boxShadow = 'none'; }} />`
    },
    {
        from: `                                                            <input type="time" name="eventTime" value={formData.eventTime} onChange={handleChange} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', transition: 'border 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#f97316'} onBlur={(e) => e.target.style.borderColor = '#ddd'} />`,
        to: `                                                            <div style={{ position: 'relative' }}><Clock size={16} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999', pointerEvents: 'none' }} /><input type="time" name="eventTime" value={formData.eventTime} onChange={handleChange} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', transition: 'all 0.2s' }} onFocus={(e) => { e.target.style.borderColor = '#f97316'; e.target.style.boxShadow = '0 0 0 2px rgba(249,115,22,0.1)'; }} onBlur={(e) => { e.target.style.borderColor = '#ddd'; e.target.style.boxShadow = 'none'; }} /></div>`
    },
    {
        from: `                                                            <input type="text" name="facility" placeholder="Grand Ballroom" value={formData.facility} onChange={handleChange} required style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', transition: 'border 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#f97316'} onBlur={(e) => e.target.style.borderColor = '#ddd'} />`,
        to: `                                                            <div style={{ position: 'relative' }}><ChevronDown size={18} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999', pointerEvents: 'none' }} /><input type="text" name="facility" placeholder="Hotel Grand" value={formData.facility} onChange={handleChange} required style={{ width: '100%', padding: '12px 36px 12px 36px', borderRadius: '10px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', transition: 'all 0.2s' }} onFocus={(e) => { e.target.style.borderColor = '#f97316'; e.target.style.boxShadow = '0 0 0 2px rgba(249,115,22,0.1)'; }} onBlur={(e) => { e.target.style.borderColor = '#ddd'; e.target.style.boxShadow = 'none'; }} /></div>`
    },
    {
        from: `                                                        <select name="eventType" value={formData.eventType} onChange={handleChange} required style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', appearance: 'none', cursor: 'pointer', transition: 'border 0.2s' }} onFocus={(e) => e.target.style.borderColor = '#f97316'} onBlur={(e) => e.target.style.borderColor = '#ddd'}>`,
        to: `                                                        <div style={{ position: 'relative' }}><ChevronDown size={18} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999', pointerEvents: 'none' }} /><select name="eventType" value={formData.eventType} onChange={handleChange} required style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd', background: '#fff', outline: 'none', fontSize: '14px', appearance: 'none', cursor: 'pointer', transition: 'all 0.2s' }} onFocus={(e) => { e.target.style.borderColor = '#f97316'; e.target.style.boxShadow = '0 0 0 2px rgba(249,115,22,0.1)'; }} onBlur={(e) => { e.target.style.borderColor = '#ddd'; e.target.style.boxShadow = 'none'; }}>`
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
    console.log("Successfully updated EventRegistration.jsx v2");
} else {
    process.exit(1);
}
