import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Filter, Home, Instagram, Link2, Mail, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './CollagePage.css';

const collagePhotos = [
  { id: 1, src: '/images/collectionPhoto1.jpeg' },
  { id: 2, src: '/images/collectionPhoto2.jpeg' },
  { id: 3, src: '/images/collectionPhoto3.jpeg' },
  { id: 4, src: '/images/collectionPhoto4.jpeg' },
  { id: 5, src: '/images/collectionPhoto5.jpeg' },
  { id: 6, src: '/images/collectionPhoto6.jpeg' }
];

const layoutModes = [
  { key: '2-column', label: '2 Column', iconType: 'columns-2' },
  { key: '3-column', label: '3 Column', iconType: 'columns-3' },
  { key: '4-column', label: '4 Column', iconType: 'columns-4' },
  { key: 'masonry', label: 'Masonry', iconType: 'masonry' },
  { key: 'featured', label: 'Featured', iconType: 'featured' }
];

const masonryFrames = [
  { photoId: 1, top: 0, left: 0, width: 437, height: 554 },
  { photoId: 5, top: 0, left: 457, width: 481, height: 393 },
  { photoId: 6, top: 0, left: 958, width: 318, height: 631 },
  { photoId: 4, top: 574, left: 0, width: 437, height: 548 },
  { photoId: 3, top: 413, left: 456, width: 481, height: 548 },
  { photoId: 2, top: 651, left: 957, width: 319, height: 548 }
];

const previewMaxWidth = 620;
const previewMaxHeight = 700;

const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});

const roundedRect = (ctx, x, y, width, height, radius) => {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
};

const drawCoverImage = (ctx, img, frame) => {
  const scale = Math.max(frame.width / img.width, frame.height / img.height);
  const drawWidth = img.width * scale;
  const drawHeight = img.height * scale;
  const drawX = frame.x + (frame.width - drawWidth) / 2;
  const drawY = frame.y + (frame.height - drawHeight) / 2;

  ctx.save();
  roundedRect(ctx, frame.x, frame.y, frame.width, frame.height, 20);
  ctx.clip();
  ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
  ctx.restore();
};

const computeCollageLayout = (mode, selectedPhotos, gapPx) => {
  if (selectedPhotos.length === 0) {
    return null;
  }

  if (mode === 'masonry') {
    const orderedFrames = masonryFrames.slice(0, selectedPhotos.length);
    const frames = orderedFrames.map((frame, index) => ({
      photo: selectedPhotos[index],
      x: frame.left,
      y: frame.top,
      width: frame.width,
      height: frame.height
    }));

    const width = Math.max(...frames.map((frame) => frame.x + frame.width));
    const height = Math.max(...frames.map((frame) => frame.y + frame.height));

    return { width, height, frames };
  }

  if (mode === 'featured') {
    const layoutWidth = 1260;
    const pattern = [
      { x: 0, y: 0, width: 836, height: 540 },
      { x: 856, y: 0, width: 404, height: 260 },
      { x: 856, y: 280, width: 404, height: 260 },
      { x: 0, y: 560, width: 404, height: 260 },
      { x: 424, y: 560, width: 404, height: 260 },
      { x: 848, y: 560, width: 404, height: 260 }
    ];

    const frames = selectedPhotos.map((photo, index) => {
      const base = pattern[index] || {
        x: 0,
        y: 560 + (index - 5) * (260 + gapPx),
        width: 404,
        height: 260
      };

      return {
        photo,
        x: base.x,
        y: base.y,
        width: base.width,
        height: base.height
      };
    });

    const height = Math.max(...frames.map((frame) => frame.y + frame.height));
    return { width: layoutWidth, height, frames };
  }

  const layoutConfig = {
    '2-column': { columns: 2, width: 628, height: 442 },
    '3-column': { columns: 3, width: 412, height: 545 },
    '4-column': { columns: 4, width: 303, height: 554 }
  };

  const config = layoutConfig[mode] || layoutConfig['3-column'];
  const columns = Math.min(config.columns, selectedPhotos.length);
  const rows = Math.ceil(selectedPhotos.length / columns);
  const width = columns * config.width + (columns - 1) * gapPx;
  const height = rows * config.height + (rows - 1) * gapPx;

  const frames = selectedPhotos.map((photo, index) => {
    const row = Math.floor(index / columns);
    const col = index % columns;

    return {
      photo,
      x: col * (config.width + gapPx),
      y: row * (config.height + gapPx),
      width: config.width,
      height: config.height
    };
  });

  return { width, height, frames };
};

const CollagePage = () => {
  const navigate = useNavigate();
  const [layoutMode, setLayoutMode] = useState('2-column');
  const [gapPx, setGapPx] = useState(20);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState([]);
  const [toastMessage, setToastMessage] = useState('');
  const [showInfoToast, setShowInfoToast] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [showSharePopup, setShowSharePopup] = useState(false);
  const [showDownloadSuccess, setShowDownloadSuccess] = useState(false);
  const hideInfoTimerRef = useRef(null);
  const hideDownloadTimerRef = useRef(null);

  const hasSelection = selectedPhotoIds.length > 0;
  const allSelected = selectedPhotoIds.length === collagePhotos.length;
  const selectedPhotos = useMemo(
    () => selectedPhotoIds
      .map((id) => collagePhotos.find((photo) => photo.id === id))
      .filter(Boolean),
    [selectedPhotoIds]
  );

  const selectedLayout = useMemo(
    () => computeCollageLayout(layoutMode, selectedPhotos, gapPx),
    [layoutMode, selectedPhotos, gapPx]
  );

  const previewScale = useMemo(() => {
    if (!selectedLayout) {
      return 1;
    }

    return Math.min(1, previewMaxWidth / selectedLayout.width, previewMaxHeight / selectedLayout.height);
  }, [selectedLayout]);

  const previewWidth = selectedLayout ? Math.round(selectedLayout.width * previewScale) : 0;
  const previewHeight = selectedLayout ? Math.round(selectedLayout.height * previewScale) : 0;

  useEffect(() => {
    return () => {
      if (hideInfoTimerRef.current) {
        clearTimeout(hideInfoTimerRef.current);
      }
      if (hideDownloadTimerRef.current) {
        clearTimeout(hideDownloadTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isPreviewOpen) {
      setShowSharePopup(false);
    }
  }, [isPreviewOpen]);

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedPhotoIds([]);
      return;
    }

    setSelectedPhotoIds(collagePhotos.map((photo) => photo.id));
  };

  const togglePhotoSelection = (photoId) => {
    setSelectedPhotoIds((prevIds) =>
      prevIds.includes(photoId)
        ? prevIds.filter((id) => id !== photoId)
        : [...prevIds, photoId]
    );
  };

  const updateGap = (diff) => {
    setGapPx((prev) => Math.max(0, Math.min(80, prev + diff)));
  };

  const handleCreateCollage = () => {
    if (!hasSelection) {
      setToastMessage('Select at least one photo.');
      setShowInfoToast(true);
      if (hideInfoTimerRef.current) {
        clearTimeout(hideInfoTimerRef.current);
      }
      hideInfoTimerRef.current = setTimeout(() => {
        setShowInfoToast(false);
      }, 2200);
      return;
    }

    setIsPreviewOpen(true);
    setShowSharePopup(false);
  };

  const closePreview = () => {
    setIsPreviewOpen(false);
    setShowSharePopup(false);
  };

  const handleShareClick = () => {
    setShowSharePopup((prev) => !prev);
  };

  const openShareTarget = async (target) => {
    if (target === 'link') {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setToastMessage('Link copied to clipboard.');
        setShowInfoToast(true);
      } catch {
        setToastMessage('Could not copy link.');
        setShowInfoToast(true);
      }

      if (hideInfoTimerRef.current) {
        clearTimeout(hideInfoTimerRef.current);
      }
      hideInfoTimerRef.current = setTimeout(() => {
        setShowInfoToast(false);
      }, 2200);
      return;
    }

    const shareUrl = encodeURIComponent(window.location.href);
    const text = encodeURIComponent('Check out my collage');
    const links = {
      instagram: `https://www.instagram.com/?url=${shareUrl}`,
      whatsapp: `https://wa.me/?text=${text}%20${shareUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`,
      mail: `mailto:?subject=My%20Collage&body=${text}%20${shareUrl}`
    };

    const url = links[target];
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const createCollageBlob = async () => {
    if (!selectedLayout || selectedLayout.frames.length === 0) {
      return null;
    }

    const canvas = document.createElement('canvas');
    canvas.width = selectedLayout.width;
    canvas.height = selectedLayout.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }

    const imageEntries = await Promise.all(
      selectedLayout.frames.map(async (frame) => {
        try {
          const image = await loadImage(frame.photo.src);
          return { frame, image };
        } catch {
          return null;
        }
      })
    );

    imageEntries.forEach((entry) => {
      if (!entry) {
        return;
      }

      drawCoverImage(ctx, entry.image, entry.frame);
    });

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
  };

  const handleDownloadCollage = async () => {
    const blob = await createCollageBlob();
    if (!blob) {
      setToastMessage('Could not generate collage image.');
      setShowInfoToast(true);
      if (hideInfoTimerRef.current) {
        clearTimeout(hideInfoTimerRef.current);
      }
      hideInfoTimerRef.current = setTimeout(() => {
        setShowInfoToast(false);
      }, 2200);
      return;
    }

    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = 'collage.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);

    setShowDownloadSuccess(true);
    if (hideDownloadTimerRef.current) {
      clearTimeout(hideDownloadTimerRef.current);
    }
    hideDownloadTimerRef.current = setTimeout(() => {
      setShowDownloadSuccess(false);
    }, 2200);
  };

  const renderPhotoTile = (photo, customStyle = null) => {
    const isSelected = selectedPhotoIds.includes(photo.id);

    return (
      <article
        key={photo.id}
        className={`collage-photo-card ${isSelected ? 'collage-photo-card-selected' : ''}`}
        style={customStyle || undefined}
      >
        <img src={photo.src} alt={`Collage ${photo.id}`} className="collage-photo-image" />
        <button
          className={`collage-photo-toggle ${isSelected ? 'collage-photo-toggle-active' : ''}`}
          type="button"
          onClick={() => togglePhotoSelection(photo.id)}
          aria-label={isSelected ? 'Deselect image' : 'Select image'}
        >
          {isSelected ? '✓' : ''}
        </button>
      </article>
    );
  };

  const renderLayoutIcon = (iconType) => {
    if (iconType === 'masonry') {
      return (
        <span className="collage-layout-icon-shape collage-layout-icon-masonry" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </span>
      );
    }

    if (iconType === 'featured') {
      return (
        <span className="collage-layout-icon-shape collage-layout-icon-featured" aria-hidden="true">
          <span />
          <span />
        </span>
      );
    }

    const count = Number(iconType.replace('columns-', ''));

    return (
      <span className={`collage-layout-icon-shape collage-layout-icon-columns collage-layout-icon-columns-${count}`} aria-hidden="true">
        {Array.from({ length: count }).map((_, index) => (
          <span key={`${iconType}-${index}`} />
        ))}
      </span>
    );
  };

  return (
    <div className="collage-page-root">
      <div className="collage-shell">
        <header className="collage-top-row">
          <img src="/images/logo.png" alt="Logo" className="collage-logo" />
          <button className="collage-home-pill" type="button" onClick={() => navigate('/collection')}>
            <Home size={12} />
            Home
          </button>
        </header>

        <div className="collage-content-area">
          <section className="collage-hero">
            <div className="collage-event-pill">Joe&apos;s Birthday Mar 12</div>
            <button className="collage-avatar-pill" type="button">FS</button>

            <div className="collage-filter-tools-group">
              <button className="collage-filter-tools-btn" type="button">
                <Filter size={14} />
                Filter
              </button>
              <button className="collage-filter-tools-btn" type="button">Tools</button>
            </div>

            <div className="collage-menu-bar">
              <div className="collage-layout-options" role="tablist" aria-label="Collage layout options">
                {layoutModes.map((mode) => (
                  <button
                    key={mode.key}
                    className={`collage-layout-btn collage-layout-btn-${mode.key} ${layoutMode === mode.key ? 'collage-layout-btn-active' : ''}`}
                    type="button"
                    onClick={() => setLayoutMode(mode.key)}
                    aria-pressed={layoutMode === mode.key}
                    title={mode.key}
                  >
                    <span className="collage-layout-icon-wrap">{renderLayoutIcon(mode.iconType)}</span>
                    <span className="collage-layout-label">{mode.label}</span>
                  </button>
                ))}
              </div>

              <div className="collage-separator" aria-hidden="true" />

              <div className="collage-gap-block">
                <span className="collage-gap-title">GAP</span>
                <button className="collage-gap-btn" type="button" onClick={() => updateGap(-2)} aria-label="Decrease gap">-</button>
                <span className="collage-gap-value">{gapPx}px</span>
                <button className="collage-gap-btn" type="button" onClick={() => updateGap(2)} aria-label="Increase gap">+</button>
              </div>

              <div className="collage-separator" aria-hidden="true" />

              <button className="collage-pill-btn" type="button" onClick={toggleSelectAll}>
                {allSelected ? 'Deselect all' : 'Select all'}
              </button>

              <button className="collage-pill-btn" type="button" onClick={handleCreateCollage}>
                Collage
              </button>
            </div>
          </section>

          {layoutMode === 'masonry' ? (
            <section className="collage-masonry-canvas" style={{ '--collage-gap': `${gapPx}px` }}>
              {masonryFrames.map((frame) => {
                const photo = collagePhotos.find((item) => item.id === frame.photoId);
                if (!photo) {
                  return null;
                }

                return renderPhotoTile(photo, frame);
              })}
            </section>
          ) : (
            <section className={`collage-grid collage-grid-${layoutMode}`} style={{ '--collage-gap': `${gapPx}px` }}>
              {collagePhotos.map((photo) => renderPhotoTile(photo))}
            </section>
          )}

          {showInfoToast && (
            <div className="collage-success-toast" role="status" aria-live="polite">
              {toastMessage}
            </div>
          )}

          {showDownloadSuccess && (
            <div className="collage-download-success-popup" role="status" aria-live="polite">
              <span className="collage-download-check-icon">✓</span>
              <div>
                <p className="collage-download-success-title">Success</p>
                <p className="collage-download-success-message">Downloaded Successfully</p>
              </div>
            </div>
          )}

          {isPreviewOpen && selectedLayout && (
            <div className="collage-preview-overlay" onClick={closePreview}>
              <div className="collage-preview-modal" onClick={(event) => event.stopPropagation()}>
                <div className="collage-preview-stage" style={{ width: previewWidth, height: previewHeight }}>
                  <div
                    className="collage-preview-inner"
                    style={{
                      width: selectedLayout.width,
                      height: selectedLayout.height,
                      transform: `scale(${previewScale})`
                    }}
                  >
                    {selectedLayout.frames.map((frame) => (
                      <article
                        key={`${frame.photo.id}-${frame.x}-${frame.y}`}
                        className="collage-preview-frame"
                        style={{
                          left: frame.x,
                          top: frame.y,
                          width: frame.width,
                          height: frame.height
                        }}
                      >
                        <img src={frame.photo.src} alt="Collage preview" className="collage-preview-image" />
                      </article>
                    ))}
                  </div>
                </div>

                <div className="collage-preview-actions-wrap">
                  <div className="collage-preview-actions">
                    <button className="collage-preview-action-btn" type="button" onClick={closePreview}>
                      Back To Edit
                    </button>
                    <button
                      className={`collage-preview-action-btn ${showSharePopup ? 'collage-preview-action-btn-active' : ''}`}
                      type="button"
                      onClick={handleShareClick}
                    >
                      Share
                    </button>
                    <button className="collage-preview-action-btn" type="button" onClick={handleDownloadCollage}>
                      Download
                    </button>
                  </div>

                  {showSharePopup && (
                    <div className="collage-share-popup" role="dialog" aria-label="Share options">
                      <button className="collage-share-option" type="button" onClick={() => openShareTarget('instagram')} aria-label="Share to Instagram">
                        <Instagram size={52} />
                      </button>
                      <button className="collage-share-option" type="button" onClick={() => openShareTarget('whatsapp')} aria-label="Share to WhatsApp">
                        <MessageCircle size={52} />
                      </button>
                      <button className="collage-share-option" type="button" onClick={() => openShareTarget('facebook')} aria-label="Share to Facebook">
                        <span className="collage-share-facebook">f</span>
                      </button>
                      <button className="collage-share-option" type="button" onClick={() => openShareTarget('link')} aria-label="Copy link">
                        <Link2 size={52} />
                      </button>
                      <button className="collage-share-option" type="button" onClick={() => openShareTarget('mail')} aria-label="Share by email">
                        <Mail size={52} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CollagePage;
