'use client';

import { useState, type CSSProperties } from 'react';
import { safeUrl } from '@/lib/links';

export type DeviceKind = 'phone' | 'browser' | 'tablet';

export function mediaSource(value?: string | null) {
  const url = safeUrl(value);
  return url && /^(https?:\/\/|\/)/i.test(url) ? url : undefined;
}
export const isVideo = (src: string) => /\.(mp4|webm)(?:[?#]|$)/i.test(src);
export const deviceKind = (value?: string | null): DeviceKind => value === 'browser' || value === 'tablet' ? value : 'phone';

/** PNG/WebP of about 2:1 is artwork of a phone, bezel included; raw phone captures are 2.12:1 or taller, and JPEGs have no transparent corners. */
export const isPhoneMockup = (image: HTMLImageElement) => {
  const ratio = image.naturalWidth ? image.naturalHeight / image.naturalWidth : 0;
  return ratio >= 1.9 && ratio < 2.12 && !/\.jpe?g(?:[?#]|$)/i.test(image.src);
};

/** A phone, browser or tablet mock-up holding an image, animated GIF/WebP or a muted looping video. */
export function DeviceFrame({ kind, src, alt = '', domain, scroll = false, eager = false, className = '', style }: { kind: DeviceKind; src?: string; alt?: string; domain?: string | null; scroll?: boolean; eager?: boolean; className?: string; style?: CSSProperties }) {
  // Images that already are a phone keep their own bezel instead of getting a second one.
  const [mockup, setMockup] = useState(false);
  const inspect = (image: HTMLImageElement | null) => { if (image?.complete && kind === 'phone' && isPhoneMockup(image)) setMockup(true); };
  const screen = !src ? <span className="device-empty" aria-hidden="true" />
    : isVideo(src) ? <video src={src} autoPlay muted loop playsInline preload="metadata" aria-label={alt || undefined} />
      : <img ref={inspect} onLoad={event => inspect(event.currentTarget)} src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} />;
  return <div className={`device device-${kind} ${className}`} data-scroll={scroll && !!src && !isVideo(src)} data-mockup={mockup || undefined} style={style}>
    {kind === 'browser' && <div className="device-bar" aria-hidden="true"><i /><i /><i /><span dir="ltr">{domain || ''}</span></div>}
    {kind === 'phone' && <span className="device-island" aria-hidden="true" />}
    <div className="device-screen">{screen}</div>
  </div>;
}
