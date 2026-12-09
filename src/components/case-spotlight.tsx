'use client';

import { useEffect, useRef } from 'react';
import type { Content, SiteContext } from '@/lib/types';
import { AccentTitle, Buttons } from './ui';
import { DeviceFrame, mediaSource } from './device-frame';

/** A featured project that straightens and grows as the visitor scrolls, with a floating phone and result figures. */
export function CaseSpotlight({ content, context }: { content: Content; context: SiteContext }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const paint = () => {
      frame = 0;
      const box = node.getBoundingClientRect();
      const travel = Math.max(1, box.height - window.innerHeight);
      const progress = reduced.matches ? 1 : Math.min(1, Math.max(0, -box.top / (travel * .7)));
      node.style.setProperty('--p', progress.toFixed(4));
      node.dataset.revealed = String(progress > .7);
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(paint); };
    paint();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    reduced.addEventListener('change', request);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', request); window.removeEventListener('resize', request); reduced.removeEventListener('change', request); };
  }, []);
  const desktop = mediaSource(content.image), phone = mediaSource(content.mobile_image);
  const stats = (content.items || []).filter(item => item.value || item.title);
  if (!desktop && !phone && !content.title) return null;
  return <div className="spot" ref={root}>
    <div className="spot-sticky">
      <div className="container spot-copy">
        {content.eyebrow && <span className="spot-eyebrow">{content.eyebrow}</span>}
        {content.title && <h2><AccentTitle text={content.title} accent={content.title_accent} /></h2>}
        {content.description && <p>{content.description}</p>}
      </div>
      <div className="spot-stage">
        <DeviceFrame kind="browser" src={desktop} alt={content.title || ''} domain={content.domain} scroll={!!content.scroll_screen} className="spot-browser" eager />
        {phone && <DeviceFrame kind="phone" src={phone} alt="" scroll={!!content.scroll_screen} className="spot-phone" />}
        {stats.map((item, i) => <div className={`spot-stat spot-stat-${i % 4}`} key={i}><strong>{item.value}</strong><span>{item.title}</span></div>)}
      </div>
      <Buttons buttons={content.buttons} context={context} className="spot-actions" />
    </div>
  </div>;
}
