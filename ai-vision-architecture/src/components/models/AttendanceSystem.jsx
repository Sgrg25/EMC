import React, { useState } from 'react';
import { motion } from 'framer-motion';

const AttendanceSystem = () => {
  const [activeView, setActiveView] = useState('pipeline');

  const systemStats = [
    { label: 'Recognition Rate', value: '99.2%', icon: '✓', color: 'success' },
    { label: 'Daily Users', value: '2,847', icon: '👥', color: 'accent' },
    { label: 'Avg Check-in', value: '0.8s', icon: '⚡', color: 'secondary' },
    { label: 'False Accept Rate', value: '0.001%', icon: '🛡️', color: 'tertiary' }
  ];

  const pipelineSteps = [
    {
      id: 1,
      name: 'Face Capture',
      description: 'Camera captures face image',
      tech: 'OpenCV',
      icon: '📷'
    },
    {
      id: 2,
      name: 'Face Detection',
      description: 'Locate face in image',
      tech: 'MTCNN',
      icon: '🎯'
    },
    {
      id: 3,
      name: 'Alignment',
      description: 'Normalize face orientation',
      tech: 'Facial Landmarks',
      icon: '📐'
    },
    {
      id: 4,
      name: 'Embedding',
      description: 'Extract 512-dim vector',
      tech: 'FaceNet',
      icon: '🧬'
    },
    {
      id: 5,
      name: 'Matching',
      description: 'Compare with database',
      tech: 'Cosine Similarity',
      icon: '🔍'
    },
    {
      id: 6,
      name: 'Verification',
      description: 'Threshold decision',
      tech: 'SVM Classifier',
      icon: '✅'
    }
  ];

  const modelComparison = [
    { model: 'FaceNet', accuracy: 99.6, speed: 45, size: 23 },
    { model: 'ArcFace', accuracy: 99.8, speed: 38, size: 89 },
    { model: 'DeepFace', accuracy: 97.3, speed: 52, size: 140 },
    { model: 'VGG-Face', accuracy: 98.9, speed: 28, size: 528 }
  ];

  const dbSchema = [
    { field: 'user_id', type: 'UUID', indexed: true },
    { field: 'embedding', type: 'VECTOR(512)', indexed: true },
    { field: 'timestamp', type: 'DATETIME', indexed: true },
    { field: 'location', type: 'STRING', indexed: false },
    { field: 'confidence', type: 'FLOAT', indexed: false }
  ];

  return (
    <div className="model-page attendance-page">
      {/* Hero Section */}
      <section className="model-hero">
        <div className="container">
          <motion.div
            className="model-hero-content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="model-badge gradient-success">Production System</div>
            <h1 className="model-hero-title">Face Recognition Attendance</h1>
            <p className="model-hero-subtitle">
              End-to-end ML system for automated attendance with sub-second recognition
            </p>
            
            {/* Animated System Flow */}
            <div className="system-flow-viz">
              <motion.div className="flow-node" animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 2, repeat: Infinity }}>
                <span className="flow-icon">📸</span>
                <span className="flow-label">Capture</span>
              </motion.div>
              <motion.div className="flow-arrow" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.5, repeat: Infinity }}>
                →
              </motion.div>
              <motion.div className="flow-node" animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 2, delay: 0.5, repeat: Infinity }}>
                <span className="flow-icon">🧠</span>
                <span className="flow-label">Process</span>
              </motion.div>
              <motion.div className="flow-arrow" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.5, delay: 0.5, repeat: Infinity }}>
                →
              </motion.div>
              <motion.div className="flow-node" animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 2, delay: 1, repeat: Infinity }}>
                <span className="flow-icon">✅</span>
                <span className="flow-label">Verify</span>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Dashboard */}
      <section className="model-metrics-section">
        <div className="container">
          <div className="stats-grid">
            {systemStats.map((stat, index) => (
              <motion.div
                key={index}
                className={`stat-card ${stat.color}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <div className="stat-icon-large">{stat.icon}</div>
                <div className="stat-value-large">{stat.value}</div>
                <div className="stat-label-large">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* View Switcher */}
      <section className="model-content-section">
        <div className="container">
          <div className="view-switcher">
            {['pipeline', 'models', 'database'].map((view) => (
              <button
                key={view}
                className={`view-btn ${activeView === view ? 'active' : ''}`}
                onClick={() => setActiveView(view)}
              >
                {view === 'pipeline' && '🔄'}
                {view === 'models' && '🤖'}
                {view === 'database' && '💾'}
                <span>{view.charAt(0).toUpperCase() + view.slice(1)}</span>
              </button>
            ))}
          </div>

          {activeView === 'pipeline' && (
            <motion.div
              className="ml-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h3 className="ml-card-title">
                <span className="title-icon">🔄</span>
                Recognition Pipeline
              </h3>
              
              <div className="pipeline-grid">
                {pipelineSteps.map((step, index) => (
                  <motion.div
                    key={step.id}
                    className="pipeline-card"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                  >
                    <div className="pipeline-number">{step.id}</div>
                    <div className="pipeline-icon">{step.icon}</div>
                    <h4 className="pipeline-title">{step.name}</h4>
                    <p className="pipeline-desc">{step.description}</p>
                    <div className="pipeline-tech">{step.tech}</div>
                  </motion.div>
                ))}
              </div>

              <div className="pipeline-info">
                <div className="info-box">
                  <h4>⚡ Performance Optimization</h4>
                  <ul>
                    <li>Multi-threaded face detection</li>
                    <li>GPU-accelerated embedding extraction</li>
                    <li>Vectorized similarity computation</li>
                    <li>Redis caching for frequent queries</li>
                  </ul>
                </div>
                <div className="info-box">
                  <h4>🔒 Security Features</h4>
                  <ul>
                    <li>Liveness detection (anti-spoofing)</li>
                    <li>Encrypted embedding storage</li>
                    <li>Audit logs for all verifications</li>
                    <li>GDPR-compliant data handling</li>
                  </ul>
                </div>
              </div>
            </motion.div>
          )}

          {activeView === 'models' && (
            <motion.div
              className="ml-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h3 className="ml-card-title">
                <span className="title-icon">🤖</span>
                Model Comparison
              </h3>
              
              <div className="comparison-table">
                <div className="table-header">
                  <div>Model</div>
                  <div>Accuracy (%)</div>
                  <div>Speed (FPS)</div>
                  <div>Size (MB)</div>
                </div>
                {modelComparison.map((model, index) => (
                  <motion.div
                    key={index}
                    className="table-row"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                  >
                    <div className="model-name">
                      {model.model}
                      {index === 0 && <span className="badge-current">Current</span>}
                    </div>
                    <div>
                      <div className="progress-bar-container">
                        <motion.div
                          className="progress-bar gradient-success"
                          initial={{ width: 0 }}
                          animate={{ width: `${model.accuracy}%` }}
                          transition={{ duration: 1, delay: index * 0.1 }}
                        />
                        <span className="progress-label">{model.accuracy}%</span>
                      </div>
                    </div>
                    <div className="speed-value">{model.speed}</div>
                    <div className="size-value">{model.size}</div>
                  </motion.div>
                ))}
              </div>

              <div className="model-details">
                <h4>FaceNet Architecture Details</h4>
                <div className="arch-details-grid">
                  <div className="arch-detail">
                    <span className="arch-label">Backbone</span>
                    <span className="arch-value">Inception-ResNet-v1</span>
                  </div>
                  <div className="arch-detail">
                    <span className="arch-label">Embedding Dim</span>
                    <span className="arch-value">512</span>
                  </div>
                  <div className="arch-detail">
                    <span className="arch-label">Loss Function</span>
                    <span className="arch-value">Triplet Loss</span>
                  </div>
                  <div className="arch-detail">
                    <span className="arch-label">Training Data</span>
                    <span className="arch-value">VGGFace2 (3.3M images)</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeView === 'database' && (
            <motion.div
              className="ml-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h3 className="ml-card-title">
                <span className="title-icon">💾</span>
                Database Schema & Indexing
              </h3>
              
              <div className="db-schema">
                <div className="schema-table">
                  <div className="schema-header">
                    <span>Field Name</span>
                    <span>Data Type</span>
                    <span>Indexed</span>
                  </div>
                  {dbSchema.map((field, index) => (
                    <motion.div
                      key={index}
                      className="schema-row"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: index * 0.1 }}
                    >
                      <span className="field-name">{field.field}</span>
                      <span className="field-type">{field.type}</span>
                      <span className={`field-indexed ${field.indexed ? 'yes' : 'no'}`}>
                        {field.indexed ? '✓ Yes' : '✗ No'}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>

              <div className="db-features-grid">
                <div className="db-feature">
                  <h4>🚀 Vector Search</h4>
                  <p>FAISS indexing for fast similarity search across millions of embeddings</p>
                  <code>index = faiss.IndexFlatL2(512)</code>
                </div>
                <div className="db-feature">
                  <h4>⚡ Query Optimization</h4>
                  <p>Approximate nearest neighbor search with IVF indexing</p>
                  <code>search_time: ~2ms for 1M vectors</code>
                </div>
                <div className="db-feature">
                  <h4>📊 Scalability</h4>
                  <p>Distributed storage with PostgreSQL + pgvector extension</p>
                  <code>Handles 100K+ concurrent queries</code>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </section>
    </div>
  );
};

export default AttendanceSystem;
