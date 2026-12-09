'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Content, SiteContext } from '@/lib/types';
import { siteHref } from '@/lib/links';
import { Icon } from './icon';
import { Buttons, SectionHeading } from './ui';
import { DeviceFrame, deviceKind, mediaSource } from './device-frame';

/** A sticky device whose screen follows the step the visitor is reading. */
export function DeviceStory({ content, context }: { content: Content; context: SiteContext }) {
  const items = (content.items || []).filter(item => item.title || item.description || mediaSource(item.image));
  const [active, setActive] = useState(0);
  const steps = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step));
    }), { rootMargin: '-45% 0px -45% 0px' });
    steps.current.forEach(node => node && observer.observe(node));
    return () => observer.disconnect();
  }, [items.length]);
  if (!items.length) return null;
  const kind = deviceKind(content.frame);
  return <div className="story" data-frame={kind}>
    <SectionHeading content={content} />
    <div className="story-layout" style={{ '--story-count': items.length } as CSSProperties}>
      <div className="story-stage">
        <div className="story-device-wrap">
          <span className="story-glow" aria-hidden="true" />
          <div className="story-screens">
            {items.map((item, i) => <DeviceFrame key={i} kind={kind} src={mediaSource(item.image)} alt={item.title || ''} domain={content.domain} scroll={!!item.scroll_screen} className="story-device" style={{ '--story-state': i === active ? 1 : 0 } as CSSProperties} />)}
          </div>
          {items[active]?.tag && <span className="story-chip" key={active}><i />{items[active].tag}</span>}
          <span className="story-counter" dir="ltr" aria-hidden="true"><b>{String(active + 1).padStart(2, '0')}</b>/{String(items.length).padStart(2, '0')}</span>
        </div>
        <div className="story-progress" aria-hidden="true">{items.map((_, i) => <span key={i} data-done={i <= active} />)}</div>
      </div>
      <ol className="story-steps">
        {items.map((item, i) => {
          const href = siteHref(item.url, context);
          return <li key={i} ref={node => { steps.current[i] = node; }} data-step={i} data-active={i === active}>
            <span className="story-number" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            {item.tag && <span className="story-tag">{item.tag}</span>}
            {item.title && <h3>{item.title}</h3>}
            {item.description && <p>{item.description}</p>}
            <DeviceFrame kind={kind} src={mediaSource(item.image)} alt="" domain={content.domain} scroll={!!item.scroll_screen} className="story-inline-device" />
            {href && <Link className="story-link" href={href}>{item.link_label || (context.locale === 'en' ? 'See the project' : 'شوف المشروع')}<Icon name="arrow" size={18} /></Link>}
          </li>;
        })}
      </ol>
    </div>
    <Buttons buttons={content.buttons} context={context} className="story-actions" />
  </div>;
}
