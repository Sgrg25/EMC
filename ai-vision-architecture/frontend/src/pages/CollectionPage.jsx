import React, { useEffect, useRef, useState } from 'react';
import { CalendarDays, Download, Home, LayoutGrid, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './CollectionPage.css';

const collectionPhotos = [
  { id: 1, src: '/images/collectionPhoto1.jpeg', timestamp: '20th Feb 2026, 13:56:09' },
  { id: 2, src: '/images/collectionPhoto2.jpeg', timestamp: '20th Feb 2026, 13:56:09' },
  { id: 3, src: '/images/collectionPhoto3.jpeg', timestamp: '20th Feb 2026, 13:56:09' },
  { id: 4, src: '/images/collectionPhoto4.jpeg', timestamp: '20th Feb 2026, 13:56:09' },
  { id: 5, src: '/images/collectionPhoto5.jpeg', timestamp: '20th Feb 2026, 13:56:09' },
  { id: 6, src: '/images/collectionPhoto6.jpeg', timestamp: '20th Feb 2026, 13:56:09' }
];

const CollectionPage = () => {
  const [selectedPhotoIds, setSelectedPhotoIds] = useState([]);
  const [showDownloadSuccess, setShowDownloadSuccess] = useState(false);
  const hidePopupTimerRef = useRef(null);
  const navigate = useNavigate();
  const hasSelection = selectedPhotoIds.length > 0;
  const allSelected = selectedPhotoIds.length === collectionPhotos.length;

  useEffect(() => {
    return () => {
      if (hidePopupTimerRef.current) {
        clearTimeout(hidePopupTimerRef.current);
      }
    };
  }, []);

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedPhotoIds([]);
      return;
    }
    setSelectedPhotoIds(collectionPhotos.map((photo) => photo.id));
  };

  const togglePhotoSelection = (photoId) => {
    setSelectedPhotoIds((prevIds) =>
      prevIds.includes(photoId)
        ? prevIds.filter((id) => id !== photoId)
        : [...prevIds, photoId]
    );
  };

  const triggerSingleDownload = (url, filename) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadAll = () => {
    const selectedPhotos = collectionPhotos.filter((photo) => selectedPhotoIds.includes(photo.id));
    if (selectedPhotos.length === 0) {
      return;
    }

    selectedPhotos.forEach((photo, index) => {
      setTimeout(() => {
        triggerSingleDownload(photo.src, `collectionPhoto${photo.id}.jpeg`);
      }, index * 100);
    });

    setShowDownloadSuccess(true);
    if (hidePopupTimerRef.current) {
      clearTimeout(hidePopupTimerRef.current);
    }
    hidePopupTimerRef.current = setTimeout(() => {
      setShowDownloadSuccess(false);
    }, 2200);
  };

  return (
    <div className="collection-page-root">
      <div className="collection-shell">
        <header className="collection-top-row">
          <img src="/images/logo.png" alt="Logo" className="collection-logo" />
          <button className="home-pill" type="button" onClick={() => navigate('/collection')}>
            <Home size={12} />
            Home
          </button>
        </header>

        <div className="collection-content-area">
          <section className="collection-hero">
            <div className="event-pill">Joe&apos;s Birthday Mar 12</div>
            <button className="avatar-pill" type="button">FS</button>

            <p className="collection-kicker">PERSONAL COLLECTION</p>
            <h1 className="collection-title">Welcome, Guest</h1>
            <p className="collection-subtitle">
              We found <strong>6 photos</strong> of you from the event.
            </p>

            <div className="collection-actions">
              <button className="action-btn" type="button" onClick={() => navigate('/collection/cinematic')}>
                <Sparkles size={16} />
                Cinematic Memories
              </button>

              <button className="action-btn" type="button" onClick={() => navigate('/collection/collage')}>
                <LayoutGrid size={16} />
                Create Collage
              </button>

              <button
                className={`action-btn ${allSelected ? 'action-btn-selected' : ''}`}
                type="button"
                onClick={toggleSelectAll}
              >
                <span className={`tiny-box ${allSelected ? 'tiny-box-selected' : ''}`} />
                {allSelected ? 'Deselect All' : 'Select All'}
              </button>

              <button className="action-btn" type="button" onClick={handleDownloadAll} disabled={!hasSelection}>
                <Download size={16} />
                Download
              </button>
            </div>
          </section>

          <section className="collection-grid">
            {collectionPhotos.map((photo) => {
              const isSelected = selectedPhotoIds.includes(photo.id);

              return (
                <article key={photo.id} className="photo-card">
                  <div className="photo-frame">
                    <img src={photo.src} alt={`Collection ${photo.id}`} className="photo-image" />
                  </div>

                  <div className="photo-footer-row">
                    <p className="photo-time">
                      <CalendarDays size={12} />
                      {photo.timestamp}
                    </p>
                    <button
                      className={`photo-select ${isSelected ? 'photo-select-active' : ''}`}
                      type="button"
                      onClick={() => togglePhotoSelection(photo.id)}
                      aria-label={isSelected ? 'Deselect image' : 'Select image'}
                    >
                      {isSelected ? '✓' : ''}
                    </button>
                  </div>
                </article>
              );
            })}
          </section>

          {showDownloadSuccess && (
            <div className="download-overlay" role="status" aria-live="polite">
              <div className="download-success-popup">
                <span className="download-check-icon">✓</span>
                <div>
                  <p className="download-success-title">Success</p>
                  <p className="download-success-message">Downloaded Successfully</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CollectionPage;
