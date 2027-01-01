import { useEffect, useState } from 'react';
import { DARK_PLACEHOLDER_SVG, resolveAssetUrl } from '../utils/assets';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function SafeImage({ src, alt, className = '', loading = 'lazy' }: SafeImageProps) {
  const [imgSrc, setImgSrc] = useState<string>(() => resolveAssetUrl(src));

  useEffect(() => {
    setImgSrc(resolveAssetUrl(src));
  }, [src]);

  const isSvgDiagram =
    imgSrc.toLowerCase().endsWith('.svg') || imgSrc.startsWith('data:image/svg+xml');

  const finalClassName = isSvgDiagram
    ? `${className.replace(/\bobject-cover\b/g, 'object-contain')} bg-[#13171E]`
    : className;

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => {
        if (imgSrc !== DARK_PLACEHOLDER_SVG) {
          setImgSrc(DARK_PLACEHOLDER_SVG);
        }
      }}
      className={finalClassName}
    />
  );
}
