import { imageProps } from '../../lib/image.js';

export function Photo({ image, widths, sizes = '100vw', eager = false, alt, className = '', ...props }) {
  return (
    <img
      {...imageProps(image.url, widths)}
      sizes={sizes}
      alt={alt ?? image.alt}
      width={image.width}
      height={image.height}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      className={`photo-blend ${className}`}
      {...props}
    />
  );
}
