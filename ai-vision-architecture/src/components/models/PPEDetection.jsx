import React, { useState } from 'react';
import { motion } from 'framer-motion';

const PPEDetection = () => {
  const [selectedClass, setSelectedClass] = useState('all');

  const detectionMetrics = [
    { category: 'Helmet', mAP: '96.8%', precision: '97.2%', recall: '95.9%', color: 'accent' },
    { category: 'Vest', mAP: '94.5%', precision: '95.1%', recall: '93.8%', color: 'secondary' },
    { category: 'Mask', mAP: '97.2%', precision: '98.1%', recall: '96.5%', color: 'tertiary' },
    { category: 'Gloves', mAP: '91.3%', precision: '92.8%', recall: '89.9%', color: 'warning' }
  ];

  const modelArchitecture = {
    backbone: 'EfficientDet-D3',
    inputSize: '896x896',
    parameters: '12.0M',
    flops: '42.0G'
  };

  const trainingConfig = [
    { param: 'Dataset Size', value: '15,000 images' },
    { param: 'Classes', value: '5 (4 PPE + 1 Person)' },
    { param: 'Annotations', value: '47,000 bounding boxes' },
    { param: 'Training Time', value: '18 hours (4x V100)' },
    { param: 'Batch Size', value: '16' },
    { param: 'Learning Rate', value: '0.001 (cosine decay)' }
  ];

  const augmentations = [
    { name: 'Random Flip', prob: '50%', icon: '↔️' },
    { name: 'Color Jitter', prob: '30%', icon: '🎨' },
    { name: 'Random Crop', prob: '40%', icon: '✂️' },
    { name: 'Mosaic', prob: '25%', icon: '🔲' },
    { name: 'Blur', prob: '15%', icon: '😶‍🌫️' },
    { name: 'Noise', prob: '20%', icon: '📡' }
  ];

  const postProcessing = [
    { step: 'NMS', desc: 'Non-Maximum Suppression', threshold: 'IoU > 0.5' },
    { step: 'Confidence Filter', desc: 'Score Thresholding', threshold: 'conf > 0.4' },
    { step: 'Size Filter', desc: 'Remove tiny detections', threshold: 'area > 100px²' },
    { step: 'Association', desc: 'Match PPE to persons', threshold: 'IoU > 0.3' }
  ];

  const confusionMatrix = [
    { true: 'Helmet', predicted: 'Helmet', count: 1847, color: 'success' },
    { true: 'Helmet', predicted: 'None', count: 23, color: 'error' },
    { true: 'Vest', predicted: 'Vest', count: 1654, color: 'success' },
    { true: 'Vest', predicted: 'None', count: 31, color: 'error' },
    { true: 'None', predicted: 'Helmet', count: 18, color: 'warning' },
    { true: 'None', predicted: 'Vest', count: 22, color: 'warning' }
  ];

  return (
    <div className="model-page ppe-page">
      {/* Hero Section */}
      <section className="model-hero ppe-hero">
        <div className="container">
          <motion.div
            className="model-hero-content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="model-badge gradient-warning">Object Detection</div>
            <h1 className="model-hero-title">PPE Detection Model</h1>
            <p className="model-hero-subtitle">
              Multi-class object detection for Personal Protective Equipment compliance
            </p>
            
            {/* Detection Classes Visualization */}
            <div className="ppe-classes">
              {['Helmet', 'Vest', 'Mask', 'Gloves'].map((item, index) => (
                <motion.div
                  key={item}
                  className="ppe-class-badge"
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ scale: 1.1 }}
                >
                  {item}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Detection Metrics */}
      <section className="metrics-detailed-section">
        <div className="container">
          <h2 className="section-title">Detection Performance</h2>
          <div className="metrics-table">
            <div className="metrics-header">
              <div>Category</div>
              <div>mAP@0.5</div>
              <div>Precision</div>
              <div>Recall</div>
            </div>
            {detectionMetrics.map((metric, index) => (
              <motion.div
                key={index}
                className="metrics-row"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <div className={`category-badge ${metric.color}`}>{metric.category}</div>
                <div className="metric-cell">
                  <div className="metric-bar-wrapper">
                    <motion.div
                      className={`metric-bar ${metric.color}`}
                      initial={{ width: 0 }}
                      animate={{ width: metric.mAP }}
                      transition={{ duration: 1, delay: index * 0.1 }}
                    />
                    <span className="metric-value">{metric.mAP}</span>
                  </div>
                </div>
                <div className="metric-number">{metric.precision}</div>
                <div className="metric-number">{metric.recall}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Model Architecture */}
      <section className="model-arch-section">
        <div className="container">
          <div className="arch-grid">
            <motion.div
              className="ml-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h3 className="ml-card-title">
                <span className="title-icon">🏗️</span>
                Architecture Details
              </h3>
              
              <div className="arch-diagram">
                <div className="arch-block backbone">
                  <div className="arch-label">Backbone</div>
                  <div className="arch-name">{modelArchitecture.backbone}</div>
                </div>
                <div className="arch-arrow">↓</div>
                <div className="arch-block neck">
                  <div className="arch-label">Neck</div>
                  <div className="arch-name">BiFPN</div>
                </div>
                <div className="arch-arrow">↓</div>
                <div className="arch-block head">
                  <div className="arch-label">Detection Head</div>
                  <div className="arch-name">Class + Box</div>
                </div>
              </div>

              <div className="arch-specs">
                <div className="spec-row">
                  <span className="spec-key">Input Size:</span>
                  <span className="spec-val">{modelArchitecture.inputSize}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Parameters:</span>
                  <span className="spec-val">{modelArchitecture.parameters}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">FLOPs:</span>
                  <span className="spec-val">{modelArchitecture.flops}</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              className="ml-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <h3 className="ml-card-title">
                <span className="title-icon">📊</span>
                Training Configuration
              </h3>
              
              <div className="config-list">
                {trainingConfig.map((config, index) => (
                  <motion.div
                    key={index}
                    className="config-item"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 0.2 + index * 0.05 }}
                  >
                    <span className="config-param">{config.param}</span>
                    <span className="config-value">{config.value}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Data Augmentation */}
      <section className="augmentation-section">
        <div className="container">
          <h2 className="section-title">Data Augmentation Pipeline</h2>
          <div className="augmentation-grid">
            {augmentations.map((aug, index) => (
              <motion.div
                key={index}
                className="aug-card"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                whileHover={{ scale: 1.05 }}
              >
                <div className="aug-icon">{aug.icon}</div>
                <div className="aug-name">{aug.name}</div>
                <div className="aug-prob">{aug.prob}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Post-Processing */}
      <section className="postprocess-section">
        <div className="container">
          <motion.div
            className="ml-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h3 className="ml-card-title">
              <span className="title-icon">⚙️</span>
              Post-Processing Pipeline
            </h3>
            
            <div className="postprocess-flow">
              {postProcessing.map((process, index) => (
                <motion.div
                  key={index}
                  className="process-step"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.15 }}
                >
                  <div className="process-number">{index + 1}</div>
                  <div className="process-content">
                    <h4 className="process-name">{process.step}</h4>
                    <p className="process-desc">{process.desc}</p>
                    <code className="process-threshold">{process.threshold}</code>
                  </div>
                  {index < postProcessing.length - 1 && (
                    <motion.div
                      className="process-arrow"
                      animate={{ x: [0, 10, 0] }}
                      transition={{ duration: 2, repeat: Infinity, delay: index * 0.2 }}
                    >
                      →
                    </motion.div>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Real-world Performance */}
      <section className="performance-section bg-gray">
        <div className="container">
          <h2 className="section-title">Real-World Deployment</h2>
          
          <div className="deployment-grid">
            <div className="deployment-card">
              <h4>🏗️ Construction Sites</h4>
              <p>Monitoring 500+ workers across 12 active sites</p>
              <div className="deployment-stat">
                <span className="stat-label">Violation Detection Rate</span>
                <span className="stat-value">94.7%</span>
              </div>
            </div>
            <div className="deployment-card">
              <h4>🏭 Manufacturing</h4>
              <p>24/7 monitoring in hazardous areas</p>
              <div className="deployment-stat">
                <span className="stat-label">False Positive Rate</span>
                <span className="stat-value">2.1%</span>
              </div>
            </div>
            <div className="deployment-card">
              <h4>⚡ Edge Deployment</h4>
              <p>Running on NVIDIA Jetson Xavier NX</p>
              <div className="deployment-stat">
                <span className="stat-label">Inference Speed</span>
                <span className="stat-value">28 FPS</span>
              </div>
            </div>
          </div>

          <div className="edge-optimization">
            <h3>Edge Optimization Techniques</h3>
            <div className="optimization-list">
              <div className="optimization-item">
                <span className="opt-badge">TensorRT</span>
                <span className="opt-desc">3.2x speedup with INT8 quantization</span>
              </div>
              <div className="optimization-item">
                <span className="opt-badge">Model Pruning</span>
                <span className="opt-desc">40% size reduction, 2% accuracy drop</span>
              </div>
              <div className="optimization-item">
                <span className="opt-badge">Dynamic Batching</span>
                <span className="opt-desc">Improved GPU utilization by 65%</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PPEDetection;
