// Fullscreen Lightbox modal for inspecting uploaded PCB photos closely.
import { useEffect } from 'react';
import { CloseIcon } from './Icons.jsx';

export default function ImageModal({ src, alt = 'PCB Preview', onClose }) {
  useEffect(() => {
    if (!src) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div className="lightbox-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <button type="button" className="lightbox-close" onClick={onClose} aria-label="Close zoom">
        <CloseIcon size={18} />
      </button>
      <img src={src} alt={alt} className="lightbox-img" onClick={(e) => e.stopPropagation()} />
    </div>
  );
}
