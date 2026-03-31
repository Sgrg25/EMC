import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Home, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './CollectionFlipbook.css';

const flipbookPhotos = [
  '/images/collectionPhoto1.jpeg',
  '/images/collectionPhoto2.jpeg',
  '/images/collectionPhoto3.jpeg',
  '/images/collectionPhoto4.jpeg',
  '/images/collectionPhoto5.jpeg',
  '/images/collectionPhoto6.jpeg'
];

const speedMsMap = {
  slow: 2400,
  normal: 1600,
  fast: 900
};

const CollectionFlipbook = () => {
  const navigate = useNavigate();
  const [currentIndex, setCurrentIndex] = useState(3);
  const [speed, setSpeed] = useState('normal');
  const [isAutoFlipActive, setIsAutoFlipActive] = useState(false);
  const [showDownloadSuccess, setShowDownloadSuccess] = useState(false);
  const hidePopupTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (hidePopupTimerRef.current) {
        clearTimeout(hidePopupTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isAutoFlipActive) {
      return undefined;
    }

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % flipbookPhotos.length);
    }, speedMsMap[speed]);

    return () => clearInterval(timer);
  }, [isAutoFlipActive, speed]);

  const goPrev = () => {
    setCurrentIndex((prev) => (prev - 1 + flipbookPhotos.length) % flipbookPhotos.length);
  };

  const goNext = () => {
    setCurrentIndex((prev) => (prev + 1) % flipbookPhotos.length);
  };

  const handleThumbClick = (index) => {
    setCurrentIndex(index);
  };

  const triggerSingleDownload = (url, filename) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadFlipbook = () => {
    triggerSingleDownload(flipbookPhotos[currentIndex], `flipbook-page-${currentIndex + 1}.jpeg`);

    setShowDownloadSuccess(true);
    if (hidePopupTimerRef.current) {
      clearTimeout(hidePopupTimerRef.current);
    }
    hidePopupTimerRef.current = setTimeout(() => {
      setShowDownloadSuccess(false);
    }, 2200);
  };

  const progressPercent = ((currentIndex + 1) / flipbookPhotos.length) * 100;

  return (
    <div className="flibbook-page-root">
      <div className="flibbook-shell">
        <header className="flibbook-top-row">
          <img src="/images/logo.png" alt="Logo" className="flibbook-logo" />
          <button className="flibbook-home-pill" type="button" onClick={() => navigate('/collection')}>
            <Home size={12} />
            Home
          </button>
        </header>

        <div className="flibbook-content-area">
          <section className="flibbook-header-block">
            <div className="flibbook-event-pill">Joe&apos;s Birthday Mar 12</div>
            <button className="flibbook-avatar-pill" type="button">FS</button>

            <div className="flibbook-rule-row">
              <p className="flibbook-rule-label">FLIP BOOK</p>
              <div className="flibbook-rule-line" />
            </div>
          </section>

          <section className="flibbook-panel">
            <div className="flibbook-panel-header-row">
              <h1 className="flibbook-panel-title">Photo Flip Book</h1>
              <span className="flibbook-panel-badge">6 pages</span>
            </div>

            <div className="flibbook-panel-body">
              <button
                type="button"
                className="flibbook-big-card"
                onClick={() => navigate('/collection/flipbook/view')}
                style={{ backgroundImage: `url(${flipbookPhotos[currentIndex]})` }}
              >
                <div className="flibbook-big-card-overlay">
                  <span className="flibbook-big-card-text">Your Moments In Joe&apos;s Birthday</span>
                  <span className="flibbook-big-card-count">{currentIndex + 1}/6</span>
                </div>
              </button>

              <div className="flibbook-right-column">
                <div className="flibbook-thumb-row" role="list" aria-label="Flipbook pages">
                  {flipbookPhotos.map((photo, index) => (
                    <button
                      key={photo}
                      type="button"
                      className={`flibbook-thumb ${index === currentIndex ? 'flibbook-thumb-active' : ''}`}
                      onClick={() => handleThumbClick(index)}
                    >
                      <img src={photo} alt={`Flipbook page ${index + 1}`} />
                    </button>
                  ))}
                </div>

                <div className="flibbook-nav-row">
                  <button type="button" className="flibbook-nav-btn" onClick={goPrev}>
                    <ChevronLeft size={16} />
                    Prev
                  </button>

                  <p className="flibbook-page-index">{currentIndex + 1}/6</p>

                  <div className="flibbook-progress-track" aria-hidden="true">
                    <span className="flibbook-progress-fill" style={{ width: `${progressPercent}%` }} />
                  </div>

                  <button type="button" className="flibbook-nav-btn" onClick={goNext}>
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>

                <div className="flibbook-bottom-row">
                  <button
                    type="button"
                    className={`flibbook-autoflip-btn ${isAutoFlipActive ? 'flibbook-autoflip-btn-active' : ''}`}
                    onClick={() => setIsAutoFlipActive((prev) => !prev)}
                  >
                    <Play size={15} />
                    {isAutoFlipActive ? 'Stop Auto Flip' : 'Auto Flip'}
                  </button>

                  <div className="flibbook-speed-wrap">
                    <span className="flibbook-speed-label">Speed</span>
                    <button
                      type="button"
                      className={`flibbook-speed-btn ${speed === 'slow' ? 'flibbook-speed-btn-active' : ''}`}
                      onClick={() => setSpeed('slow')}
                    >
                      Slow
                    </button>
                    <button
                      type="button"
                      className={`flibbook-speed-btn ${speed === 'normal' ? 'flibbook-speed-btn-active' : ''}`}
                      onClick={() => setSpeed('normal')}
                    >
                      Normal
                    </button>
                    <button
                      type="button"
                      className={`flibbook-speed-btn ${speed === 'fast' ? 'flibbook-speed-btn-active' : ''}`}
                      onClick={() => setSpeed('fast')}
                    >
                      Fast
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div className="flibbook-download-wrap">
            <button className="flibbook-download-btn" type="button" onClick={handleDownloadFlipbook}>
              <Download size={18} />
              Download Flipbook
            </button>
          </div>

          {showDownloadSuccess && (
            <div className="flibbook-download-overlay" role="status" aria-live="polite">
              <div className="flibbook-download-popup">
                <span className="flibbook-download-check">✓</span>
                <div>
                  <p className="flibbook-download-title">Success</p>
                  <p className="flibbook-download-message">Downloaded Successfully</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CollectionFlipbook;
