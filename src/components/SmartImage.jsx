import { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../services/api';

export default function SmartImage({ src, alt, className = '', ...rest }) {
  const [bad, setBad] = useState(false);
  useEffect(() => {
    setBad(false);
  }, [src]);

  const resolved = resolveAssetUrl(src);
  return (
    <img
      className={className}
      src={!resolved || bad ? '/fallback.svg' : resolved}
      alt={alt}
      loading="lazy"
      onError={() => setBad(true)}
      {...rest}
    />
  );
}
