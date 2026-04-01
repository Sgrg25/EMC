import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import FaceThumbnail from './FaceThumbnail';
import { updateClusterName } from '../../../utils/photoClusteringApi';
import { motion } from 'framer-motion';
import { Edit2, Check, X, User } from 'lucide-react';
import './ClusterCard.css';

/**
 * ClusterCard Component
 * 
 * Displays a card for a face cluster with ONE representative face thumbnail,
 * name editing functionality, and shows total face count.
 * 
 * @param {Object} props
 * @param {Object} props.cluster - Cluster data with id, name, sample_faces (contains one representative face), and total_faces
 * @param {Function} props.onClusterUpdated - Callback for when cluster name is updated
 */
const ClusterCard = ({ cluster, onClusterUpdated }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState(cluster.name);
  const [isSaving, setIsSaving] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Display only the first (representative) face
  const representativeFace = cluster.sample_faces && cluster.sample_faces.length > 0
    ? cluster.sample_faces[0]
    : null;

  // Start editing the cluster name
  const startEditing = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsEditing(true);
  };

  // Save the updated cluster name
  const saveClusterName = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (newName.trim() === cluster.name) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      const result = await updateClusterName(cluster.id, newName.trim());
      if (result.success) {
        // Update local state and notify parent
        const updatedCluster = { ...cluster, name: newName.trim() };
        if (onClusterUpdated) {
          onClusterUpdated(updatedCluster);
        }
      }
    } catch (error) {
      console.error('Failed to update cluster name:', error);
      // Revert to original name on error
      setNewName(cluster.name);
    } finally {
      setIsSaving(false);
      setIsEditing(false);
    }
  };

  // Cancel editing
  const cancelEditing = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setNewName(cluster.name);
    setIsEditing(false);
  };

  // Handle input change for name field
  const handleNameChange = (e) => {
    setNewName(e.target.value);
  };

  return (
    <motion.div
      className="cluster-card"
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
    >
      <Link to={`/cluster/${cluster.id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div className="cluster-card-image-container">
          {representativeFace ? (
            <FaceThumbnail key={representativeFace.id} face={representativeFace} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ color: '#F97316', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', opacity: 0.5 }}>
              <User size={40} strokeWidth={1.5} />
            </div>
          )}

          <div className="photo-count-badge">
            {cluster.total_faces} photos
          </div>
        </div>

        <div className="cluster-card-info">
          {isEditing ? (
            <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <input
                type="text"
                value={newName}
                onChange={handleNameChange}
                placeholder="Person name"
                autoFocus
                disabled={isSaving}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1.5px solid #F97316',
                  borderRadius: '10px',
                  fontFamily: 'inherit',
                  fontWeight: '700',
                  fontSize: '0.85rem',
                  outline: 'none',
                  boxShadow: '0 0 0 3px rgba(249, 115, 22, 0.1)'
                }}
              />
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={saveClusterName}
                  disabled={isSaving}
                  style={{
                    flex: 1,
                    background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                    color: '#fff',
                    border: 'none',
                    padding: '0.5rem',
                    cursor: 'pointer',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    fontSize: '0.8rem',
                    fontWeight: '800',
                    boxShadow: '0 4px 8px rgba(249, 115, 22, 0.2)'
                  }}
                >
                  <Check size={14} style={{ marginRight: '4px' }} /> Save
                </button>
                <button
                  onClick={cancelEditing}
                  disabled={isSaving}
                  style={{
                    flex: 1,
                    background: '#FFF7ED',
                    color: '#EA580C',
                    border: '1.2px solid #FED7AA',
                    padding: '0.5rem',
                    cursor: 'pointer',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    fontSize: '0.8rem',
                    fontWeight: '700'
                  }}
                >
                  <X size={14} style={{ marginRight: '4px' }} /> Cancel
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
              <h3 className="cluster-name-title">
                {cluster.name}
              </h3>
              <button
                onClick={startEditing}
                aria-label="Edit name"
                title="Edit name"
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.2rem',
                  color: '#FED7AA',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onMouseEnter={(e) => e.currentTarget.style.color = '#F97316'}
                onMouseLeave={(e) => e.currentTarget.style.color = '#FED7AA'}
              >
                <Edit2 size={16} />
              </button>
            </div>
          )}

          <div style={{
            fontSize: '0.75rem',
            color: '#F97316',
            fontWeight: '700',
            marginTop: 'auto',
            paddingTop: '0.75rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            opacity: 0.8
          }}>
            <span>Sequence: {cluster.id}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default ClusterCard;
