// ---------------------------------------------------------------------------
// <img> tags cannot send the JWT header, so private images (PCB photos, avatars)
// are fetched with axios as a blob and shown through an object URL.
// ---------------------------------------------------------------------------
import { useEffect, useState } from 'react';
import api from '../api/client.js';

export default function SecureImage({ path, alt = '', className = '', fallback = null, onZoom = null }) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url;
    let cancelled = false;
    setSrc(null);
    setFailed(false);
    api
      .get(path, { responseType: 'blob' })
      .then((res) => {
        if (cancelled) return;
        url = URL.createObjectURL(res.data);
        setSrc(url);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);

  if (failed) return fallback;
  if (!src) return <div className={`img-skeleton ${className}`} />;
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onClick={onZoom ? () => onZoom(src, alt) : undefined}
    />
  );
}
