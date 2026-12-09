import type { CSSProperties } from 'react';
import { safeUrl } from '@/lib/links';

export type DeviceKind = 'phone' | 'browser' | 'tablet';

export function mediaSource(value?: string | null) {
  const url = safeUrl(value);
  return url && /^(https?:\/\/|\/)/i.test(url) ? url : undefined;
}
export const isVideo = (src: string) => /\.(mp4|webm)(?:[?#]|$)/i.test(src);
export const deviceKind = (value?: string | null): DeviceKind => value === 'browser' || value === 'tablet' ? value : 'phone';

/** A phone, browser or tablet mock-up holding an image, animated GIF/WebP or a muted looping video. */
export function DeviceFrame({ kind, src, alt = '', domain, scroll = false, eager = false, className = '', style }: { kind: DeviceKind; src?: string; alt?: string; domain?: string | null; scroll?: boolean; eager?: boolean; className?: string; style?: CSSProperties }) {
  const screen = !src ? <span className="device-empty" aria-hidden="true" />
    : isVideo(src) ? <video src={src} autoPlay muted loop playsInline preload="metadata" aria-label={alt || undefined} />
      : <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} />;
  return <div className={`device device-${kind} ${className}`} data-scroll={scroll && !!src && !isVideo(src)} style={style}>
    {kind === 'browser' && <div className="device-bar" aria-hidden="true"><i /><i /><i /><span dir="ltr">{domain || ''}</span></div>}
    {kind === 'phone' && <span className="device-island" aria-hidden="true" />}
    <div className="device-screen">{screen}</div>
  </div>;
}
