import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Camera,
  Users,
  Upload,
  LayoutDashboard,
  ChevronDown,
  Menu,
  X,
  Layers,
  Box,
  UserCheck,
  Clock,
  Sparkles,
  Shield,
  User,
  Aperture,
  UserPlus,
  Play,
  ChevronsLeft
} from 'lucide-react';

const Sidebar = ({ style, className, collapsed: propsCollapsed, setCollapsed: propsSetCollapsed }) => {
  // Support both controlled (via props) and uncontrolled (internal state) modes
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const isControlled = propsCollapsed !== undefined && propsSetCollapsed !== undefined;
  const collapsed = isControlled ? propsCollapsed : internalCollapsed;
  const setCollapsed = isControlled ? propsSetCollapsed : setInternalCollapsed;

  const [mobileOpen, setMobileOpen] = useState(false);

  // Note: CSS variable is now set by App.jsx when controlled

  const [openDropdowns, setOpenDropdowns] = useState({
    eventEmc: true,
    organizer: true,
    photographer: false,
    attendee: false,
    smartAttendance: false,
    models: false,
    demo: false
  });
  const navigate = useNavigate();
  const location = useLocation();

  const toggleDropdown = (id) => {
    setOpenDropdowns(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Nested Event-EMC Section Structure
  const eventEmcStructure = [
    {
      id: 'organizer',
      label: 'Organizer Zone',
      icon: Shield,
      items: [
        { path: '/organizer/events', icon: Shield, label: 'Organizer Pro' },
        { path: '/organizer/login', icon: User, label: 'Organizer Login' },
        { path: '/organizer/register', icon: UserPlus, label: 'Register Org' }
      ]
    },
    {
      id: 'photographer',
      label: 'Photographer Zone',
      icon: Camera,
      items: [
        { path: '/photographer/dashboard', icon: Aperture, label: 'Assignment Desk' },
        { path: '/photographer/login', icon: User, label: 'Photographer Login' },
        { path: '/photographer/register', icon: UserPlus, label: 'Join Network' }
      ]
    },
    {
      id: 'attendee',
      label: 'Attendee Zone',
      icon: Users,
      items: [
        { path: '/attendee/login', icon: Sparkles, label: 'Attendee Portal' },
        { path: '/attendee-registration', icon: UserCheck, label: 'Register Face' }
      ]
    }
  ];

  // Smart Attendance Section
  const attendanceItems = [
    { path: '/attendance', icon: Clock, label: 'Attendance Demo' }
  ];

  // Original Models List
  const modelItems = [
    { id: 'model-face-recognition', label: 'Face Recognition' },
    { id: 'model-face-detection', label: 'Face Detection' },
    { id: 'model-terrorism-detection', label: 'Terrorism Detection' },
    { id: 'model-exam-cheating-detection', label: 'Exam Cheating Detection' },
    { id: 'model-object-detection', label: 'Object Detection' },
    { id: 'model-image-classification', label: 'Image Classification' },
    { id: 'model-pose-estimation', label: 'Pose Estimation' },
    { id: 'model-emotion-recognition', label: 'Emotion Recognition' }
  ];

  const renderNavItem = (item) => {
    const Icon = item.icon;
    const isActive = location.pathname === item.path;
    return (
      <li key={item.path}>
        <button
          className={`sidebar-nav-link ${isActive ? 'active' : ''}`}
          onClick={() => {
            navigate(item.path);
            setMobileOpen(false);
          }}
          title={collapsed ? item.label : ''}
        >
          <Icon className="sidebar-icon" size={18} />
          {!collapsed && <span>{item.label}</span>}
        </button>
      </li>
    );
  };

  const renderSection = (title, icon, items, dropdownId, linkPath = null) => {
    const Icon = icon;
    const isOpen = openDropdowns[dropdownId];
    // Check if any child or grandchild is active to highlight the parent dropdown
    const hasActiveChild = items.some(group =>
      group.items ? group.items.some(item => location.pathname === item.path) : location.pathname === group.path
    );

    return (
      <>
        <li>
          <button
            className={`sidebar-nav-link ${hasActiveChild ? 'active' : ''}`}
            onClick={() => {
              if (linkPath) navigate(linkPath);
              toggleDropdown(dropdownId); // Always toggle the main dropdown
            }}
            style={{ justifyContent: 'space-between' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Icon className="sidebar-icon" size={18} />
              {!collapsed && <span>{title}</span>}
            </div>
            {!collapsed && (
              <ChevronDown
                size={16}
                style={{
                  transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s'
                }}
                onClick={(e) => {
                  e.stopPropagation(); // Allow independent toggling if desired, or let parent handle it
                  toggleDropdown(dropdownId);
                }}
              />
            )}
          </button>

          <AnimatePresence>
            {isOpen && !collapsed && (
              <motion.ul
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                style={{ overflow: 'hidden', background: 'rgba(0,0,0,0.2)', listStyle: 'none' }}
              >
                {/* Custom Nested Rendering for Event-EMC logic if items passed are structurally different */}
                {items.map((item, index) => {
                  // Check if this is a nested group (has 'items')
                  if (item.items) {
                    const isSubOpen = openDropdowns[item.id];
                    const SubIcon = item.icon;
                    const hasActiveSubChild = item.items.some(subItem => location.pathname === subItem.path);
                    return (
                      <li key={item.id}>
                        <button
                          className={`sidebar-nav-link ${hasActiveSubChild ? 'active' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleDropdown(item.id);
                          }}
                          style={{ paddingLeft: '2.5rem', justifyContent: 'space-between', fontSize: '0.9rem' }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <SubIcon size={16} />
                            <span>{item.label}</span>
                          </div>
                          <ChevronDown
                            size={14}
                            style={{
                              transform: isSubOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                              transition: 'transform 0.2s'
                            }}
                          />
                        </button>
                        <AnimatePresence>
                          {isSubOpen && (
                            <motion.ul
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              style={{ overflow: 'hidden', listStyle: 'none', background: 'rgba(0,0,0,0.1)' }}
                            >
                              {item.items.map(subItem => {
                                const SubItemIcon = subItem.icon;
                                const isActive = location.pathname === subItem.path;
                                return (
                                  <li key={subItem.path}>
                                    <button
                                      className={`sidebar-nav-link ${isActive ? 'active' : ''}`}
                                      style={{ paddingLeft: '3.5rem', fontSize: '0.85rem' }}
                                      onClick={() => {
                                        navigate(subItem.path);
                                        setMobileOpen(false);
                                      }}
                                    >
                                      <SubItemIcon size={14} style={{ opacity: 0.7 }} />
                                      {subItem.label}
                                    </button>
                                  </li>
                                );
                              })}
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </li>
                    );
                  }

                  // This part is for non-nested items, which are not expected in eventEmcStructure anymore
                  // but kept for generality if renderSection is used elsewhere with flat items.
                  const ItemIcon = item.icon;
                  const isActive = location.pathname === item.path;
                  return (
                    <li key={item.path}>
                      <button
                        className={`sidebar-nav-link ${isActive ? 'active' : ''}`}
                        style={{ paddingLeft: '2.5rem', fontSize: '0.9rem' }}
                        onClick={() => {
                          navigate(item.path);
                          setMobileOpen(false);
                        }}
                      >
                        <ItemIcon size={16} style={{ opacity: 0.7 }} />
                        {item.label}
                      </button>
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>
        </li>
      </>
    );
  };

  return (
    <>
      <button
        className="sidebar-toggle"
        onClick={() => setMobileOpen(!mobileOpen)}
        style={{
          position: 'fixed',
          top: 'calc(20px + var(--safe-top))',
          left: '20px',
          zIndex: 200,
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          padding: '8px',
          borderRadius: '8px',
          color: 'var(--color-text)',
          cursor: 'pointer',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
        }}
      >
        <Menu size={24} />
      </button>

      {/* Mobile Backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="sidebar-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 90
            }}
          />
        )}
      </AnimatePresence>

      <motion.aside
        className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''} ${className || ''}`}
        initial={false}
        animate={{ width: collapsed ? '80px' : '280px' }}
        style={style}
      >
        <div className="sidebar-header">
          <motion.div className="sidebar-logo" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="sidebar-logo-icon">
              <Camera className="text-primary" size={24} />
            </div>
            {!collapsed && <h2 className="sidebar-title">EMC Portal</h2>}
          </motion.div>

          <button
            onClick={() => setCollapsed(!collapsed)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text-dim)',
              cursor: 'pointer',
              marginLeft: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0.5rem',
              borderRadius: '6px',
              transition: 'all 0.2s',
              hover: { background: 'rgba(0,0,0,0.05)' }
            }}
            title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {collapsed ? <Menu size={20} /> : <ChevronsLeft size={20} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          <ul style={{ listStyle: 'none' }}>
            {/* Home */}
            <li>
              <button
                className={`sidebar-nav-link ${location.pathname === '/' ? 'active' : ''}`}
                onClick={() => {
                  navigate('/');
                  setMobileOpen(false);
                }}
                title={collapsed ? 'Home' : ''}
              >
                <Home className="sidebar-icon" size={18} />
                {!collapsed && <span>Home</span>}
              </button>
            </li>

            {/* Separator */}
            <li style={{ margin: '0.75rem 1rem', borderTop: '1px solid var(--color-border)' }}></li>

            {/* Event Demo Section */}
            {renderSection('Event Demo', Play, [{ path: '/clustering-demo', icon: Aperture, label: 'Clustering Demo' }], 'demo', '/clustering-demo')}

            {/* Separator */}
            <li style={{ margin: '0.5rem 1rem', borderTop: '1px solid var(--color-border)' }}></li>

            {/* Smart Attendance Section */}
            {renderSection('Smart Attendance', Users, attendanceItems, 'smartAttendance')}

            {/* Separator */}
            <li style={{ margin: '0.5rem 1rem', borderTop: '1px solid var(--color-border)' }}></li>



            {/* AI Models Dropdown */}
            <li>
              <button
                className={`sidebar-nav-link ${openDropdowns.models ? 'active' : ''}`}
                onClick={() => toggleDropdown('models')}
              >
                <Layers className="sidebar-icon" size={18} />
                {!collapsed && (
                  <>
                    <span style={{ flex: 1 }}>AI Models</span>
                    <ChevronDown
                      size={16}
                      style={{
                        transform: openDropdowns.models ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s'
                      }}
                    />
                  </>
                )}
              </button>

              <AnimatePresence>
                {openDropdowns.models && !collapsed && (
                  <motion.ul
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    style={{ overflow: 'hidden', background: 'rgba(0,0,0,0.2)', listStyle: 'none' }}
                  >
                    {modelItems.map(model => (
                      <li key={model.id}>
                        <button
                          className="sidebar-nav-link"
                          style={{ paddingLeft: '2.5rem', fontSize: '0.85rem' }}
                          onClick={() => {
                            navigate('/models');
                            setTimeout(() => {
                              const el = document.getElementById(model.id);
                              if (el) el.scrollIntoView({ behavior: 'smooth' });
                            }, 500);
                            setMobileOpen(false);
                          }}
                        >
                          {model.label}
                        </button>
                      </li>
                    ))}
                    <li style={{ padding: '0.5rem 0 0.5rem 2.5rem', opacity: 0.5, fontSize: '0.75rem' }}>
                      <em>+ more models...</em>
                    </li>
                  </motion.ul>
                )}
              </AnimatePresence>
            </li>
          </ul>
        </nav>

        <div className="sidebar-footer">
          {!collapsed && (
            <div>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-primary)' }}>Digital Nexus AI</p>
              <p style={{ fontSize: '0.7rem', opacity: 0.5 }}>v2.1.0</p>
            </div>
          )}
        </div>
      </motion.aside>
    </>
  );
};

export default Sidebar;
