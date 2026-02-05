import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import FaceThumbnail from './FaceThumbnail';
import { updateClusterName } from '../../../utils/photoClusteringApi';
import { motion } from 'framer-motion';
import { Edit2, Check, X } from 'lucide-react';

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
      whileHover={{ y: -4 }}
      style={{
        background: '#fff',
        border: '2px solid #000',
        boxShadow: isHovered ? '6px 6px 0px 0px #06b6d4' : '3px 3px 0px 0px #000',
        transition: 'box-shadow 0.2s ease',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        height: '100%'
      }}
    >
      <Link to={`/cluster/${cluster.id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', flex: 1, padding: '1rem' }}>
        <div style={{
          marginBottom: '0.75rem',
          aspectRatio: '1',
          width: '100%',
          background: '#f9f9f9',
          border: '2px solid #000',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          position: 'relative'
        }}>
          {representativeFace ? (
            <FaceThumbnail key={representativeFace.id} face={representativeFace} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ color: '#ccc', fontFamily: 'Space Mono', fontSize: '0.7rem' }}>NO_IMAGE</div>
          )}

          <div style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            background: '#000',
            color: '#fff',
            padding: '0.1rem 0.4rem',
            fontFamily: 'Space Mono, monospace',
            fontSize: '0.7rem',
            fontWeight: 'bold'
          }}>
            {cluster.total_faces}
          </div>
        </div>

        <div style={{ marginTop: 'auto' }}>
          {isEditing ? (
            <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <input
                type="text"
                value={newName}
                onChange={handleNameChange}
                placeholder="Person name"
                autoFocus
                disabled={isSaving}
                style={{
                  width: '100%',
                  padding: '0.25rem',
                  border: '2px solid #000',
                  fontFamily: 'inherit',
                  fontWeight: 'bold',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                <button
                  onClick={saveClusterName}
                  disabled={isSaving}
                  style={{
                    flex: 1,
                    background: '#000',
                    color: '#fff',
                    border: 'none',
                    padding: '0.1rem',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center'
                  }}
                >
                  <Check size={14} />
                </button>
                <button
                  onClick={cancelEditing}
                  disabled={isSaving}
                  style={{
                    flex: 1,
                    background: '#fff',
                    color: '#000',
                    border: '2px solid #000',
                    padding: '0.1rem',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center'
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.25rem' }}>
              <h3 style={{
                margin: 0,
                fontSize: '1rem',
                fontWeight: '800',
                lineHeight: 1.2,
                wordBreak: 'break-word',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical'
              }}>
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
                  padding: '0.1rem',
                  opacity: 0.5,
                  transition: 'opacity 0.2s',
                  minWidth: '20px'
                }}
                onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
                onMouseLeave={(e) => e.currentTarget.style.opacity = 0.5}
              >
                <Edit2 size={14} />
              </button>
            </div>
          )}

          <div style={{
            fontSize: '0.65rem',
            color: '#666',
            fontFamily: 'Space Mono, monospace',
            marginTop: '0.25rem',
            textAlign: 'right'
          }}>
            #{cluster.id}
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default ClusterCard;
