'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Content, SiteContext } from '@/lib/types';
import { AccentTitle, Buttons } from './ui';
import { Icon } from './icon';
import { isVideo, mediaSource } from './device-frame';

/**
 * A title written as `نبني [متاجر|تطبيقات|منصات] بتبيع.` cycles the bracketed words in place.
 * Without brackets it renders exactly like AccentTitle.
 */
function HeroTitle({ text, accent }: { text?: string | null; accent?: string | null }) {
  const match = text?.match(/^([\s\S]*?)\[([^\]]+\|[^\]]+)\]([\s\S]*)$/);
  const words = match ? match[2].split('|').map(word => word.trim()).filter(Boolean) : [];
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (words.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setIndex(current => (current + 1) % words.length), 2600);
    return () => window.clearInterval(timer);
  }, [words.length]);
  if (!match || words.length < 2) return <AccentTitle text={text} accent={accent} />;
  return <>{match[1]}<span className="cxh-rotator" aria-live="off"><span className="visually-hidden">{words.join(/[\u0600-\u06ff]/.test(words[0]) ? '، ' : ', ')}</span><span className="cxh-rotator-word accent-text" key={index} aria-hidden="true">{words[index]}</span></span>{match[3]}</>;
}

/** Headline orbited by a 3D ring of real project screens; the ring tilts with the pointer and steepens on scroll. */
export function CinematicHeroStage({ content, context, marquee }: { content: Content; context: SiteContext; marquee: string[] }) {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Only the tilt element's own transform changes: a CSS variable on the scene would restyle all ring cards every frame.
    const tilt = stage.current?.firstElementChild as HTMLElement | null;
    if (!tilt) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const wide = window.matchMedia('(min-width: 768px)');
    let frame = 0, mx = 0, my = 0;
    const paint = () => {
      frame = 0;
      if (!wide.matches) { tilt.style.transform = ''; return; }
      const p = reduced.matches ? 1 : Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * .75)));
      if (p >= 1 && tilt.dataset.settled) return;
      tilt.dataset.settled = p >= 1 ? '1' : '';
      const x = reduced.matches ? 0 : mx, y = reduced.matches ? 0 : my;
      tilt.style.transform = `rotateX(${(-17 - p * 22 + y * 3).toFixed(2)}deg) rotateZ(${(-5 + x * 3).toFixed(2)}deg)`;
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const move = (event: PointerEvent) => {
      if (!pointer.matches || event.pointerType === 'touch') return;
      mx = event.clientX / window.innerWidth * 2 - 1; my = event.clientY / window.innerHeight * 2 - 1;
      delete tilt.dataset.settled; request();
    };
    paint();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('pointermove', move, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', request); window.removeEventListener('resize', request); window.removeEventListener('pointermove', move); };
  }, []);
  // The orbit shows exactly the hero's own images from the dashboard; a short list repeats to close the circle.
  const sources = (content.screens || []).map(item => mediaSource(item.image)).filter((src): src is string => !!src);
  const unique = [...new Set(sources)];
  const ring = unique.length ? Array.from({ length: Math.max(10, Math.min(14, unique.length)) }, (_, i) => unique[i % unique.length]) : [];
  return <>
    {ring.length > 0 && <div className="cxo-scene" ref={stage} aria-hidden="true">
      <div className="cxo-tilt">
        <div className="cxo-ring" style={{ '--n': ring.length } as CSSProperties}>
          {ring.map((src, i) => <figure className="cxo-card" key={i} style={{ '--i': i } as CSSProperties}>
            {isVideo(src) ? <video src={src} autoPlay muted loop playsInline preload="metadata" /> : <img src={src} alt="" loading={i < 6 ? 'eager' : 'lazy'} decoding="async" draggable={false} />}
            <span className="cxo-card-back">{isVideo(src) ? null : <img src={src} alt="" loading="lazy" decoding="async" draggable={false} />}</span>
          </figure>)}
        </div>
      </div>
    </div>}
    <span className="cxo-veil" aria-hidden="true" />
    <div className="container cxh-copy">
      {content.eyebrow && <span className="cxh-eyebrow">{content.eyebrow}</span>}
      <h1 data-rotating={/\[[^\]]+\|[^\]]+\]/.test(content.title || '') || undefined}><HeroTitle text={content.title} accent={content.title_accent} /></h1>
      {content.description && <p className="cxh-description">{content.description}</p>}
      <Buttons buttons={content.buttons} context={context} className="cxh-actions" />
      {!!content.notes?.length && <ul className="cxh-notes">{content.notes.map((note, i) => <li key={i}><Icon name="check" size={15} />{note.text}</li>)}</ul>}
    </div>
    {marquee.length > 0 && <div className="cx-marquee cxh-marquee" aria-hidden="true"><div className="cx-marquee-track">{[0, 1].map(copy => <div className="cx-marquee-group" key={copy}>{marquee.map((text, i) => <span key={i}>{text}<i>✦</i></span>)}</div>)}</div></div>}
  </>;
}
