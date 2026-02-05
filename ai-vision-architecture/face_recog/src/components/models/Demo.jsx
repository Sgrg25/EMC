import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import FaceRecognitionDemo from './FaceRecognitionDemo';

const Demo = () => {
  const [showRecognitionDemo, setShowRecognitionDemo] = useState(false);
  const [apiResponse, setApiResponse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const callApi = async () => {
      try {
        // Use a mock response instead of trying to connect to an API
        setApiResponse({
          status: "online",
          message: "Face Recognition Demo Ready"
        });
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };

    if (!showRecognitionDemo) {
      callApi();
    }
  }, [showRecognitionDemo]);

  if (showRecognitionDemo) {
    return <FaceRecognitionDemo />;
  }

  return (
    <div className="model-page">
      <section className="model-hero">
        <div className="container">
          <motion.div
            className="model-hero-content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="model-badge">Interactive Demo</div>
            <h1 className="model-hero-title">Face Detection Demo</h1>
            <p className="model-hero-subtitle">
              Try out the face detection model in real-time
            </p>
            
            <motion.button
              onClick={() => setShowRecognitionDemo(true)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="demo-button"
              style={{
                marginTop: '2rem',
                background: 'linear-gradient(135deg, #6366F1 0%, #EC4899 100%)'
              }}
            >
              Launch Face Recognition Demo
            </motion.button>
          </motion.div>
        </div>
      </section>

      {/* API Response Section */}
      <section className="demo-section">
        <div className="container">
          <motion.div
            className="demo-content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            <motion.div
              className="demo-card"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.8 }}
            >
            </motion.div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Demo;