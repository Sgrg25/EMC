import React from 'react';
import { aiModels } from '../data/aiModels';
import '../components/modelGrid.css';

const TestModels = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h1>Model Test Page</h1>
      <p>Number of models: {aiModels.length}</p>
      
      <div className="models-grid">
        {aiModels.map((model) => (
          <div key={model.id} className="model-card">
            <div className="model-header">
              <h3>{model.name}</h3>
              <span className="model-category-badge">{model.category}</span>
            </div>
            
            <div className="model-metrics">
              <div className="model-metric">
                <span className="metric-label">Accuracy</span>
                <span className="metric-value">{model.accuracy}</span>
              </div>
              <div className="model-metric">
                <span className="metric-label">Parameters</span>
                <span className="metric-value">{model.params}</span>
              </div>
            </div>
            
            <div className="model-description">{model.description}</div>
            
            <div className="model-tags">
              {model.tags.map((tag, index) => (
                <span key={index} className="model-tag">{tag}</span>
              ))}
            </div>
            
            <div className="model-frameworks">
              {model.frameworks.map((framework, index) => (
                <span key={index} className="model-framework">{framework}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TestModels;