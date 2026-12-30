'use client';

import { useState } from 'react';
import Icon from '@/components/shared/Icon';

export default function Gallery({ images, title }) {
  const [index, setIndex] = useState(0);
  if (!images.length) {
    return <div className="gallery-main no-image"><Icon name="home" size={56} /><span>No photos yet</span></div>;
  }
  const move = (step) => setIndex((index + step + images.length) % images.length);

  return (
    <div className="gallery" tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') move(-1); if (e.key === 'ArrowRight') move(1); }}>
      <div className="gallery-main">
        <img src={images[index]} alt={`${title}, photo ${index + 1}`} />
        {images.length > 1 && (
          <>
            <button type="button" className="gallery-arrow prev" onClick={() => move(-1)} aria-label="Previous photo"><Icon name="left" /></button>
            <button type="button" className="gallery-arrow next" onClick={() => move(1)} aria-label="Next photo"><Icon name="right" /></button>
            <span className="gallery-count">{index + 1} / {images.length}</span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="thumbs">
          {images.map((src, i) => (
            <button type="button" key={src} className={i === index ? 'active' : ''} onClick={() => setIndex(i)} aria-label={`Show photo ${i + 1}`}>
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
