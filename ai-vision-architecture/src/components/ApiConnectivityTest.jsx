import React, { useState, useEffect } from 'react';
import { checkApiStatus } from '../utils/api';
import { getTrainingMetrics, getClusterList } from '../utils/photoClusteringApi';

/**
 * ApiConnectivityTest Component
 * 
 * This component tests the API connectivity by making several API calls
 * and displaying the results. It can be used to verify that the frontend
 * can communicate with the backend properly.
 */
const ApiConnectivityTest = ({ eventId = 1 }) => {
  // State for test results
  const [apiStatus, setApiStatus] = useState(null);
  const [metricsResult, setMetricsResult] = useState(null);
  const [clustersResult, setClustersResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessages, setErrorMessages] = useState([]);

  useEffect(() => {
    async function runTests() {
      setLoading(true);
      setErrorMessages([]);
      const errors = [];

      // Test 1: Basic API connectivity
      try {
        const isAvailable = await checkApiStatus();
        setApiStatus(isAvailable);
        
        if (!isAvailable) {
          errors.push("API is not available. Make sure the FastAPI server is running at http://localhost:8000");
        }
      } catch (error) {
        console.error("API status check failed:", error);
        setApiStatus(false);
        errors.push(`API status check error: ${error.message}`);
      }

      // Test 2: Training metrics API
      try {
        const metrics = await getTrainingMetrics(eventId);
        setMetricsResult(metrics);
      } catch (error) {
        console.error("Training metrics API failed:", error);
        setMetricsResult(null);
        errors.push(`Training metrics API error: ${error.message}`);
      }

      // Test 3: Clusters API
      try {
        const clusters = await getClusterList(eventId);
        setClustersResult(clusters);
      } catch (error) {
        console.error("Clusters API failed:", error);
        setClustersResult(null);
        errors.push(`Clusters API error: ${error.message}`);
      }

      setErrorMessages(errors);
      setLoading(false);
    }

    runTests();
  }, [eventId]);

  // Helper function to format objects for display
  const formatJson = (obj) => {
    try {
      return JSON.stringify(obj, null, 2);
    } catch (e) {
      return "Error formatting JSON";
    }
  };

  return (
    <div style={{
      padding: '2rem',
      maxWidth: '1000px',
      margin: '0 auto',
      fontFamily: 'monospace'
    }}>
      <h2 style={{
        borderBottom: '2px solid #ddd',
        paddingBottom: '0.5rem',
        marginBottom: '2rem'
      }}>API Connectivity Test Results</h2>
      
      {loading && (
        <div style={{
          padding: '2rem',
          textAlign: 'center',
          background: '#f7f7f7',
          borderRadius: '8px'
        }}>
          Running API connectivity tests...
        </div>
      )}

      {!loading && (
        <>
          <div style={{
            padding: '1rem',
            marginBottom: '1.5rem',
            borderRadius: '8px',
            background: apiStatus ? '#e6f7e6' : '#f7e6e6',
            border: `1px solid ${apiStatus ? '#c3e6c3' : '#e6c3c3'}`
          }}>
            <h3>1. Basic API Connectivity Test</h3>
            <div>
              <strong>Status:</strong> {apiStatus ? '✅ Connected' : '❌ Not Connected'}
            </div>
            <div>
              <strong>Endpoint:</strong> GET http://localhost:8000/
            </div>
          </div>

          <div style={{
            padding: '1rem',
            marginBottom: '1.5rem',
            borderRadius: '8px',
            background: metricsResult ? '#e6f7e6' : '#f7e6e6',
            border: `1px solid ${metricsResult ? '#c3e6c3' : '#e6c3c3'}`
          }}>
            <h3>2. Training Metrics API Test</h3>
            <div>
              <strong>Status:</strong> {metricsResult ? '✅ Successful' : '❌ Failed'}
            </div>
            <div>
              <strong>Endpoint:</strong> GET http://localhost:8000/face/training/metrics?event_id={eventId}
            </div>
            {metricsResult && (
              <div>
                <strong>Response:</strong>
                <pre style={{
                  background: '#f5f5f5',
                  padding: '0.75rem',
                  borderRadius: '4px',
                  maxHeight: '200px',
                  overflow: 'auto'
                }}>
                  {formatJson(metricsResult)}
                </pre>
              </div>
            )}
          </div>

          <div style={{
            padding: '1rem',
            marginBottom: '1.5rem',
            borderRadius: '8px',
            background: clustersResult ? '#e6f7e6' : '#f7e6e6',
            border: `1px solid ${clustersResult ? '#c3e6c3' : '#e6c3c3'}`
          }}>
            <h3>3. Clusters API Test</h3>
            <div>
              <strong>Status:</strong> {clustersResult ? '✅ Successful' : '❌ Failed'}
            </div>
            <div>
              <strong>Endpoint:</strong> GET http://localhost:8000/face/clusters/{eventId}
            </div>
            {clustersResult && (
              <div>
                <strong>Response:</strong>
                <pre style={{
                  background: '#f5f5f5',
                  padding: '0.75rem',
                  borderRadius: '4px',
                  maxHeight: '300px',
                  overflow: 'auto'
                }}>
                  {formatJson(clustersResult)}
                </pre>
              </div>
            )}
          </div>

          {errorMessages.length > 0 && (
            <div style={{
              padding: '1rem',
              marginTop: '2rem',
              borderRadius: '8px',
              background: '#fff3f3',
              border: '1px solid #ffcccb'
            }}>
              <h3>Errors:</h3>
              <ul>
                {errorMessages.map((error, index) => (
                  <li key={index} style={{ marginBottom: '0.5rem' }}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          {apiStatus && metricsResult && clustersResult && (
            <div style={{
              padding: '1rem',
              marginTop: '2rem',
              borderRadius: '8px',
              background: '#e6f7e6',
              border: '1px solid #c3e6c3',
              textAlign: 'center',
              fontWeight: 'bold'
            }}>
              🎉 All API connectivity tests passed successfully!
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ApiConnectivityTest;