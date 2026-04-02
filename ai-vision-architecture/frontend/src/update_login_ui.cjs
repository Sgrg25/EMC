const fs = require('fs');
const file = 'pages/OrganizerLogin.jsx';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

const replacements = [
    {
        from: `        <div style={{
            height: '100vh',
            width: '100%',
            backgroundColor: '#F8FAFC', /* Slate 50 */
            /* Standardized Dot Grid Pattern */
            backgroundImage: 'radial-gradient(#CBD5E1 1.5px, transparent 1.5px)',
            backgroundSize: '24px 24px',
            color: '#1E293B',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            fontFamily: '"Inter", -apple-system, system-ui, sans-serif',
            position: 'relative'
        }}>`,
        to: `        <div style={{
            height: '100vh',
            width: '100%',
            backgroundColor: '#f5f5f5',
            color: '#1E293B',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            fontFamily: '"Inter", -apple-system, system-ui, sans-serif',
            position: 'relative'
        }}>`
    },
    {
        from: `            <div className="container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 10 }}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="registration-card"
                    style={{
                        maxWidth: '450px',
                        width: '100%',
                        backgroundColor: 'white',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01)',
                        border: '1px solid #E2E8F0',
                        color: '#1E293B',
                        borderRadius: '16px',
                        padding: '2.5rem'
                    }}
                >`,
        to: `            <div className="container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 10 }}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="registration-card"
                    style={{
                        maxWidth: '450px',
                        width: '100%',
                        backgroundColor: 'white',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.04)',
                        border: '1px solid rgba(249, 115, 22, 0.2)',
                        color: '#1E293B',
                        borderRadius: '16px',
                        padding: '2.5rem'
                    }}
                >`
    },
    {
        from: `                    <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 200, damping: 15 }}
                            style={{
                                display: 'inline-flex',
                                padding: '1rem',
                                borderRadius: '50%',
                                background: '#F8FAFC',
                                marginBottom: '1.5rem',
                                border: '1px solid #E2E8F0'
                            }}
                        >
                            <ShieldCheck size={32} style={{ color: '#4F46E5' }} />
                        </motion.div>
                        <h2 className="login-header-title" style={{ fontSize: '1.75rem', marginBottom: '0.5rem', color: '#1E293B', fontWeight: '700' }}>
                            Organizer Login
                        </h2>
                        <p className="login-header-description" style={{ fontSize: '0.9rem', color: '#475569' }}>
                            Secure portal for event and system management
                        </p>
                    </div>`,
        to: `                    <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                        <h2 className="login-header-title" style={{ fontSize: '26px', marginBottom: '0.5rem', color: '#000000', fontWeight: '700' }}>
                            Organizer Login
                        </h2>
                        <p className="login-header-description" style={{ fontSize: '14px', color: '#666666' }}>
                            Secure portal for event and system management
                        </p>
                    </div>`
    },
    {
        from: `                        <div className="form-group">
                            <label className="form-label" style={{ color: '#334155', fontWeight: '500', marginBottom: '0.5rem', display: 'block' }}>Email Address</label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                                <input
                                    type="email"
                                    name="email"
                                    className="form-input"
                                    style={{ width: '100%', padding: '0.85rem 1rem 0.85rem 3rem', backgroundColor: '#FFFFFF', color: '#1E293B', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.95rem', outline: 'none' }}
                                    placeholder="organizer@company.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label" style={{ color: '#334155', fontWeight: '500', marginBottom: '0.5rem', display: 'block' }}>Password</label>
                            <div style={{ position: 'relative' }}>
                                <Lock size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                                <input
                                    type="password"
                                    name="password"
                                    className="form-input"
                                    style={{ width: '100%', padding: '0.85rem 1rem 0.85rem 3rem', backgroundColor: '#FFFFFF', color: '#1E293B', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.95rem', outline: 'none' }}
                                    placeholder="••••••••"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>`,
        to: `                        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                            <label className="form-label" style={{ color: '#111', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem', display: 'block' }}>Email Address</label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                                <input
                                    type="email"
                                    name="email"
                                    className="form-input"
                                    style={{ width: '100%', padding: '10px 12px 10px 36px', backgroundColor: '#FFFFFF', color: '#1E293B', border: '1px solid #ddd', borderRadius: '8px', fontSize: '14px', outline: 'none', transition: 'border 0.2s' }}
                                    onFocus={(e) => e.target.style.borderColor = '#f97316'}
                                    onBlur={(e) => e.target.style.borderColor = '#ddd'}
                                    placeholder="Organizer@Yuc.Com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                            <label className="form-label" style={{ color: '#111', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem', display: 'block' }}>Password</label>
                            <div style={{ position: 'relative' }}>
                                <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                                <input
                                    type="password"
                                    name="password"
                                    className="form-input"
                                    style={{ width: '100%', padding: '10px 12px 10px 36px', backgroundColor: '#FFFFFF', color: '#1E293B', border: '1px solid #ddd', borderRadius: '8px', fontSize: '14px', outline: 'none', transition: 'border 0.2s' }}
                                    onFocus={(e) => e.target.style.borderColor = '#f97316'}
                                    onBlur={(e) => e.target.style.borderColor = '#ddd'}
                                    placeholder="*************"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>`
    },
    {
        from: `                        <button
                            type="submit"
                            style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '1.5rem', padding: '0.9rem', backgroundColor: '#0F172A', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '600', fontSize: '0.95rem', cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(15, 23, 42, 0.1)', transition: 'all 0.2s' }}
                            disabled={loading}
                        >
                            {loading ? (
                                'Authenticating...'
                            ) : (
                                <>
                                    Connect to Dashboard <ArrowRight size={18} style={{ marginLeft: '0.5rem' }} />
                                </>
                            )}
                        </button>`,
        to: `                        <button
                            type="submit"
                            style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '1.5rem', padding: '0.85rem', backgroundColor: '#f97316', color: 'white', border: 'none', borderRadius: '25px', fontWeight: '600', fontSize: '16px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(249, 115, 22, 0.2)', transition: 'all 0.2s' }}
                            onMouseOver={(e) => e.target.style.background = '#ea580c'}
                            onMouseOut={(e) => e.target.style.background = '#f97316'}
                            disabled={loading}
                        >
                            {loading ? (
                                'Authenticating...'
                            ) : (
                                'Connect To Dashboard'
                            )}
                        </button>`
    },
    {
        from: `                    </form>


                </motion.div>`,
        to: `                    </form>

                    <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '12px', color: '#666' }}>
                        Don't have an Account? <Link to="/demo" style={{ color: '#007bff', textDecoration: 'none' }}>Create One</Link>
                    </div>

                </motion.div>`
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
    console.log("Successfully updated OrganizerLogin.jsx");
} else {
    process.exit(1);
}
