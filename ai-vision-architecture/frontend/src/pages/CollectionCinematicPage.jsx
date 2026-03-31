import React, { useEffect, useRef, useState } from 'react';
import { Download, Home } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './CollectionCinematicPage.css';

const templateCards = [
  {
    id: 1,
    title: 'Cinematic',
    subtitle: 'Film dark theme',
    src: '/images/collectionPhoto1.jpeg',
    badge: 'Active',
    isNoisy: true
  },
  {
    id: 2,
    title: 'Flipbook',
    subtitle: 'Magazine',
    src: '/images/template2.jpeg',
    badge: 'New'
  },
  {
    id: 3,
    title: 'Minimal White',
    subtitle: 'Clean & airy',
    src: '/images/template3.jpeg'
  },
  {
    id: 4,
    title: 'Violet Dream',
    subtitle: 'Moody & artistic',
    src: '/images/template4.jpeg'
  },
  {
    id: 5,
    title: 'Neon Light',
    subtitle: 'Party & Vibrant',
    src: '/images/template5.jpeg',
    badge: 'Hot'
  }
];

const CollectionCinematicPage = () => {
  const navigate = useNavigate();
  const [showDownloadSuccess, setShowDownloadSuccess] = useState(false);
  const hidePopupTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (hidePopupTimerRef.current) {
        clearTimeout(hidePopupTimerRef.current);
      }
    };
  }, []);

  const triggerSingleDownload = (url, filename) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleVideoDownload = () => {
    triggerSingleDownload('/videos/EMC.mp4', 'EMC.mp4');

    setShowDownloadSuccess(true);
    if (hidePopupTimerRef.current) {
      clearTimeout(hidePopupTimerRef.current);
    }
    hidePopupTimerRef.current = setTimeout(() => {
      setShowDownloadSuccess(false);
    }, 2200);
  };

  return (
    <div className="cinematic-page-root">
      <div className="cinematic-shell">
        <header className="cinematic-top-row">
          <img src="/images/logo.png" alt="Logo" className="cinematic-logo" />
          <button className="cinematic-home-pill" type="button" onClick={() => navigate('/collection')}>
            <Home size={12} />
            Home
          </button>
        </header>

        <div className="cinematic-content-area">
          <section className="cinematic-header-block">
            <div className="cinematic-event-pill">Joe&apos;s Birthday Mar 12</div>
            <button className="cinematic-avatar-pill" type="button">FS</button>

            <h1 className="cinematic-page-title">Cinematic Memories</h1>

            <div className="cinematic-rule-row">
              <p className="cinematic-rule-label">TEMPLATE LIBRARY</p>
              <div className="cinematic-rule-line" />
            </div>
          </section>

          <section className="cinematic-template-grid">
            {templateCards.map((card) => {
              const isFlipbookCard = card.id === 2;

              const openFlipbook = () => {
                navigate('/collection/flipbook');
              };

              const handleTemplateKeyDown = (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  openFlipbook();
                }
              };

              return (
                <article
                  className={`cinematic-template-card ${isFlipbookCard ? 'cinematic-template-card-clickable' : ''}`}
                  key={card.id}
                  onClick={isFlipbookCard ? openFlipbook : undefined}
                  onKeyDown={isFlipbookCard ? handleTemplateKeyDown : undefined}
                  role={isFlipbookCard ? 'button' : undefined}
                  tabIndex={isFlipbookCard ? 0 : undefined}
                  aria-label={isFlipbookCard ? 'Open flipbook page' : undefined}
                >
                  <div className={`cinematic-template-image-wrap ${card.isNoisy ? 'noisy-card' : ''}`}>
                    <img src={card.src} alt={card.title} className="cinematic-template-image" />
                    {card.badge && <span className="cinematic-card-badge">{card.badge}</span>}
                  </div>
                  <h3 className="cinematic-card-title">{card.title}</h3>
                  <p className="cinematic-card-subtitle">{card.subtitle}</p>
                </article>
              );
            })}
          </section>

          <section className="cinematic-video-section">
            <div className="cinematic-rule-row">
              <p className="cinematic-rule-label">VIDEO PREVIEW</p>
              <div className="cinematic-rule-line" />
            </div>

            <div className="cinematic-video-box">
              <video controls className="cinematic-video-player" preload="metadata" poster="/images/collectionPhoto1.jpeg">
                <source src="/videos/EMC.mp4" type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>

            <div className="cinematic-download-wrap">
              <button className="cinematic-download-btn" type="button" onClick={handleVideoDownload}>
                <Download size={18} />
                Download Mp4
              </button>
            </div>
          </section>

          {showDownloadSuccess && (
            <div className="cinematic-download-overlay" role="status" aria-live="polite">
              <div className="cinematic-download-popup">
                <span className="cinematic-download-check">✓</span>
                <div>
                  <p className="cinematic-download-title">Success</p>
                  <p className="cinematic-download-message">Downloaded Successfully</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CollectionCinematicPage;