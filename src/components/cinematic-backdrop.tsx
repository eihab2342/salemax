'use client';

import { useEffect, useRef, type CSSProperties } from 'react';

// Deterministic positions keep server and client markup identical.
const particles = Array.from({ length: 26 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  size: `${2 + (i * 7) % 4}px`,
  duration: `${14 + (i * 5) % 13}s`,
  delay: `-${(i * 3.7) % 20}s`,
  drift: `${((i * 13) % 9) - 4}vw`,
}));

/** Decorative layer for the cinematic design: glow blobs, rising dust, grain and a cursor light. */
export function CinematicBackdrop() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = root.current;
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!node) return;
    let frame = 0, x = 0, y = 0;
    const paint = () => { frame = 0; node.style.setProperty('--cx-x', `${x}px`); node.style.setProperty('--cx-y', `${y}px`); };
    const move = (event: PointerEvent) => {
      if (!pointer.matches || reduced.matches) return;
      x = event.clientX; y = event.clientY;
      node.dataset.cursor = 'on';
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const leave = () => { delete node.dataset.cursor; };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); };
  }, []);
  return <div ref={root} className="cx-backdrop" aria-hidden="true">
    <span className="cx-blob cx-blob-1" /><span className="cx-blob cx-blob-2" /><span className="cx-blob cx-blob-3" />
    <span className="cx-grid" />
    <span className="cx-cursor" />
    <div className="cx-dust">{particles.map((p, i) => <i key={i} style={{ '--l': p.left, '--s': p.size, '--d': p.duration, '--delay': p.delay, '--drift': p.drift } as CSSProperties} />)}</div>
    <span className="cx-grain" />
  </div>;
}
