'use client';

import { useEffect, useRef, useState } from 'react';
import { DeviceFrame, isPhoneMockup } from './device-frame';

/** Portrait (phone-sized) screenshots are presented in the house phone frame; everything else renders as a plain image. */
export function AdaptiveShot({ src, alt = '' }: { src: string; alt?: string }) {
  const image = useRef<HTMLImageElement>(null);
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const node = image.current;
    if (!node) return;
    const check = () => { if (node.naturalWidth && node.naturalHeight / node.naturalWidth > 1.6 && !isPhoneMockup(node)) setPhone(true); };
    if (node.complete) check();
    node.addEventListener('load', check);
    return () => node.removeEventListener('load', check);
  }, [src]);
  if (phone) return <DeviceFrame kind="phone" src={src} alt={alt} className="adaptive-phone" />;
  return <img ref={image} src={src} alt={alt} loading="lazy" decoding="async" />;
}
