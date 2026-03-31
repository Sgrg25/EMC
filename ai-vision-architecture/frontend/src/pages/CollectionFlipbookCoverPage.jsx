import React, { useState } from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './CollectionFlipbookCoverPage.css';

const photos = [
  '/images/collectionPhoto1.jpeg',
  '/images/collectionPhoto2.jpeg',
  '/images/collectionPhoto3.jpeg',
  '/images/collectionPhoto4.jpeg',
  '/images/collectionPhoto5.jpeg',
  '/images/collectionPhoto6.jpeg'
];

const CollectionFlipbookCoverPage = () => {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(-1);

  const advance = () => {
    setCurrentPage((prev) => {
      if (prev < photos.length - 1) {
        return prev + 1;
      }
      // After final image, send to flipbook page
      navigate('/collection/flipbook');
      return prev;
    });
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      advance();
    }
  };

  const hasImage = currentPage >= 0;
  const backgroundImage = hasImage ? `url(${photos[currentPage]})` : undefined;

  return (
    <div className="flibbook-cover-page-root">
      <div className="flibbook-cover-shell">
        <header className="flibbook-cover-top-row">
          <img src="/images/logo.png" alt="Logo" className="flibbook-cover-logo" />
          <button className="flibbook-cover-home-pill" type="button" onClick={() => navigate('/collection')}>
            <Home size={12} />
            Home
          </button>
        </header>

        <section className="flibbook-cover-header-block">
          <div className="flibbook-cover-event-pill">Joe&apos;s Birthday Mar 12</div>
          <button className="flibbook-cover-avatar-pill" type="button">FS</button>
        </section>

        <section
          className="flibbook-cover-stage"
          role="button"
          tabIndex={0}
          onClick={advance}
          onKeyDown={handleKeyDown}
          aria-label="Carousel image viewer"
          style={{ backgroundImage, backgroundSize: 'cover', backgroundPosition: 'center' }}
        >
          {!hasImage ? (
            <>
              <h1 className="flibbook-cover-headline">
                Your Moments In
                <br />
                Joe&apos;s Birthday
              </h1>
              <p className="flibbook-cover-subtitle">Swipe Or Click To Begin</p>
            </>
          ) : (
            <div className="flibbook-cover-page-counter">{currentPage + 1}/{photos.length}</div>
          )}

          <button
            type="button"
            className="flibbook-cover-next-btn"
            onClick={(event) => {
              event.stopPropagation();
              advance();
            }}
            aria-label="Next image"
          >
            <ChevronRight size={44} />
          </button>

          <div className="flibbook-cover-indicators" aria-hidden="true">
            <span className={`flibbook-cover-indicator-active${hasImage ? '' : ' active'}`} />
            {photos.map((_, index) => (
              <span
                key={index}
                className={`flibbook-cover-indicator-dot${currentPage === index ? ' active' : ''}`}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default CollectionFlipbookCoverPage;
