import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const FaceDetection = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const navigate = useNavigate();

  const metrics = [
    { label: 'Accuracy', value: '98.7%', color: 'accent' },
    { label: 'FPS', value: '60', color: 'secondary' },
    { label: 'Latency', value: '12ms', color: 'tertiary' },
    { label: 'Model Size', value: '4.2MB', color: 'success' }
  ];

  const layers = [
    { name: 'Input Layer', neurons: '224x224x3', type: 'Conv2D' },
    { name: 'Feature Extraction', neurons: '512 units', type: 'ResNet-50' },
    { name: 'Detection Head', neurons: '256 units', type: 'Dense' },
    { name: 'Bounding Box', neurons: '4 coords', type: 'Regression' },
    { name: 'Confidence', neurons: '1 score', type: 'Sigmoid' }
  ];

  const dataFlow = [
    { step: 1, name: 'Image Preprocessing', desc: 'Resize, normalize, augment' },
    { step: 2, name: 'Feature Maps', desc: 'Extract facial features' },
    { step: 3, name: 'Anchor Generation', desc: 'Generate candidate boxes' },
    { step: 4, name: 'NMS', desc: 'Non-maximum suppression' },
    { step: 5, name: 'Output', desc: 'Face coordinates + confidence' }
  ];

  return (
    <div className="model-page">
      {/* Hero Section */}
      <section className="model-hero">
        <div className="container">
          <motion.div
            className="model-hero-content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="model-badge">Deep Learning Model</div>
            <h1 className="model-hero-title">Face Detection</h1>
            <p className="model-hero-subtitle">
              State-of-the-art CNN-based face detection with real-time performance
            </p>
            
            {/* Neural Network Visualization */}
            <div className="neural-viz">
              {[...Array(5)].map((_, i) => (
                <motion.div
                  key={i}
                  className="neural-layer"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                >
                  {[...Array(Math.max(6 - i, 3))].map((_, j) => (
                    <motion.div
                      key={j}
                      className="neuron"
                      animate={{
                        scale: [1, 1.2, 1],
                        opacity: [0.6, 1, 0.6]
                      }}
                      transition={{
                        duration: 2,
                        delay: (i * 0.2) + (j * 0.1),
                        repeat: Infinity
                      }}
                    />
                  ))}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Metrics Dashboard */}
      <section className="model-metrics-section">
        <div className="container">
          <div className="metrics-grid">
            {metrics.map((metric, index) => (
              <motion.div
                key={index}
                className={`metric-card ${metric.color}`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <div className="metric-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                  </svg>
                </div>
                <div className="metric-value">{metric.value}</div>
                <div className="metric-label">{metric.label}</div>
                <div className="metric-progress">
                  <motion.div
                    className="metric-progress-bar"
                    initial={{ width: 0 }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 1, delay: index * 0.1 }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

       {/* Tabs Section */}
       <section className="model-tabs-section">
         <div className="container">
           <motion.button
             className="demo-button"
             onClick={() => navigate('/demo')}
             whileHover={{ scale: 1.05 }}
             whileTap={{ scale: 0.95 }}
             initial={{ opacity: 0, y: -10 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ duration: 0.3 }}
           >
             Demo
           </motion.button>
           <div className="model-tabs">
             {['overview', 'architecture', 'training'].map((tab) => (
               <button
                 key={tab}
                 className={`model-tab ${activeTab === tab ? 'active' : ''}`}
                 onClick={() => setActiveTab(tab)}
               >
                 {tab.charAt(0).toUpperCase() + tab.slice(1)}
               </button>
             ))}
          </div>

          <div className="model-tab-content">
            {activeTab === 'overview' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="ml-card">
                  <h3 className="ml-card-title">
                    <span className="title-icon">🎯</span>
                    Model Overview
                  </h3>
                  <p className="ml-card-description">
                    Our face detection model uses a modified RetinaNet architecture with a ResNet-50 backbone. 
                    It's optimized for real-time detection with high accuracy across diverse lighting conditions 
                    and facial orientations.
                  </p>
                  
                  <div className="feature-list">
                    <div className="feature-item">
                      <div className="feature-icon gradient-accent">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        </svg>
                      </div>
                      <div>
                        <h4>Robust Detection</h4>
                        <p>Handles occlusions, varying angles, and challenging conditions</p>
                      </div>
                    </div>
                    <div className="feature-item">
                      <div className="feature-icon gradient-secondary">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                        </svg>
                      </div>
                      <div>
                        <h4>Real-Time Performance</h4>
                        <p>60 FPS on modern GPUs, 30 FPS on edge devices</p>
                      </div>
                    </div>
                    <div className="feature-item">
                      <div className="feature-icon gradient-tertiary">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="2" y="7" width="20" height="14" rx="2" />
                          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                        </svg>
                      </div>
                      <div>
                        <h4>Scalable Deployment</h4>
                        <p>Cloud, edge, and mobile-optimized versions available</p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'architecture' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="ml-card">
                  <h3 className="ml-card-title">
                    <span className="title-icon">🏗️</span>
                    Network Architecture
                  </h3>
                  
                  <div className="architecture-flow">
                    {layers.map((layer, index) => (
                      <motion.div
                        key={index}
                        className="layer-node"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5, delay: index * 0.1 }}
                      >
                        <div className="layer-badge">{layer.type}</div>
                        <div className="layer-name">{layer.name}</div>
                        <div className="layer-neurons">{layer.neurons}</div>
                        {index < layers.length - 1 && (
                          <motion.div
                            className="layer-arrow"
                            animate={{ opacity: [0.3, 1, 0.3] }}
                            transition={{ duration: 2, repeat: Infinity, delay: index * 0.2 }}
                          >
                            ↓
                          </motion.div>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'training' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="ml-card">
                  <h3 className="ml-card-title">
                    <span className="title-icon">📊</span>
                    Training Pipeline
                  </h3>
                  
                  <div className="training-flow">
                    {dataFlow.map((flow, index) => (
                      <motion.div
                        key={index}
                        className="flow-step"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: index * 0.1 }}
                      >
                        <div className="flow-number">{flow.step}</div>
                        <div className="flow-content">
                          <h4>{flow.name}</h4>
                          <p>{flow.desc}</p>
                        </div>
                        {index < dataFlow.length - 1 && (
                          <div className="flow-connector" />
                        )}
                      </motion.div>
                    ))}
                  </div>

                  <div className="training-specs">
                    <h4>Training Details</h4>
                    <div className="specs-grid">
                      <div className="spec-item">
                        <span className="spec-label">Dataset</span>
                        <span className="spec-value">WIDER FACE (32K images)</span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Optimizer</span>
                        <span className="spec-value">Adam (lr=0.001)</span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Batch Size</span>
                        <span className="spec-value">32</span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Epochs</span>
                        <span className="spec-value">150</span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Loss Function</span>
                        <span className="spec-value">Focal Loss + Smooth L1</span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Augmentation</span>
                        <span className="spec-value">Rotation, Flip, Color Jitter</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default FaceDetection;
