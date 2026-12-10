'use client';

import { useEffect, useRef, useState } from 'react';
import { DeviceFrame } from './device-frame';

/** Portrait (phone-sized) screenshots are presented in the house phone frame; everything else renders as a plain image. */
export function AdaptiveShot({ src, alt = '' }: { src: string; alt?: string }) {
  const image = useRef<HTMLImageElement>(null);
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const node = image.current;
    if (!node) return;
    // A raw screen capture is framed; an image that already *is* a device mock-up must not get a second bezel.
    // JPEGs cannot carry the transparent corners of a mock-up, so any portrait JPEG is a capture. PNG/WebP
    // mock-ups (bezel included) sit around 2:1, while modern phone captures are ≈2.16:1 or taller.
    const check = () => {
      if (!node.naturalWidth) return;
      const ratio = node.naturalHeight / node.naturalWidth;
      const jpeg = /\.jpe?g(?:[?#]|$)/i.test(src);
      if (jpeg ? ratio > 1.3 : ratio >= 2.12) setPhone(true);
    };
    if (node.complete) check();
    node.addEventListener('load', check);
    return () => node.removeEventListener('load', check);
  }, [src]);
  if (phone) return <DeviceFrame kind="phone" src={src} alt={alt} className="adaptive-phone" />;
  return <img ref={image} src={src} alt={alt} loading="lazy" decoding="async" />;
}
