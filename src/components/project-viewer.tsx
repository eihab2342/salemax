'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import type { Item, SiteContext } from '@/lib/types';
import { safeUrl, siteHref } from '@/lib/links';
import { navigateToContactForm } from '@/lib/contact-navigation';

type Shot = { src: string; alt: string; video: boolean };
const isVideo = (src: string) => /\.(mp4|webm)(\?|#|$)/i.test(src);
const media = (value?: string | null) => { const url = safeUrl(value); return url && /^(https?:\/\/|\/)/i.test(url) ? url : undefined; };

/** Every screen of one project: its slider image first, then its extra gallery images, then its video. */
export function projectShots(item: Item, fallback: string): Shot[] {
  const shots: Shot[] = [];
  const add = (value: string | null | undefined, alt: string | null | undefined) => { const src = media(value); if (src && !shots.some(shot => shot.src === src)) shots.push({ src, alt: alt || item.title || fallback, video: isVideo(src) }); };
  add(item.image, item.alt);
  item.gallery?.forEach(entry => add(entry.image, entry.alt));
  add(item.video_url, item.title);
  return shots;
}

/** Full-screen project viewer: ambient backdrop from the current image, swipe / arrow keys, a filmstrip of every project. */
export function ProjectViewer({ items, start, context, onClose }: { items: Item[]; start: number; context: SiteContext; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [place, setPlace] = useState({ project: start, shot: 0, way: 0 });
  const touch = useRef<{ x: number; y: number } | null>(null);
  const en = context.locale === 'en';
  const label = (index: number) => en ? `Project ${index + 1}` : `مشروع ${index + 1}`;
  const item = items[place.project];
  const shots = projectShots(item, label(place.project));
  const shot = shots[Math.min(place.shot, shots.length - 1)];
  const href = siteHref(item.url, context);
  const external = !!href && !href.startsWith('/');
  const contact = siteHref('/contact', context);

  const step = (way: number) => setPlace(({ project, shot: current }) => {
    const count = projectShots(items[project], '').length;
    if (current + way >= 0 && current + way < count) return { project, shot: current + way, way };
    const next = (project + way + items.length) % items.length;
    return { project: next, shot: way > 0 ? 0 : projectShots(items[next], '').length - 1, way };
  });
  const jump = (project: number) => setPlace(current => ({ project, shot: 0, way: project >= current.project ? 1 : -1 }));

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    document.documentElement.dataset.viewerOpen = '';
    return () => { delete document.documentElement.dataset.viewerOpen; };
  }, []);

  // Arrow keys follow the reading direction: in Arabic the left arrow moves forward.
  const forward = en ? 'ArrowRight' : 'ArrowLeft', backward = en ? 'ArrowLeft' : 'ArrowRight';
  const total = items.length, many = total > 1 || shots.length > 1;
  return <dialog ref={dialog} className="pv" dir={en ? 'ltr' : 'rtl'} aria-label={item.title || label(place.project)}
    onClose={onClose} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
    onKeyDown={event => { if (event.key === forward) { event.preventDefault(); step(1); } else if (event.key === backward) { event.preventDefault(); step(-1); } }}
    onTouchStart={event => { touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
    onTouchEnd={event => {
      const from = touch.current; touch.current = null;
      if (!from) return;
      const dx = event.changedTouches[0].clientX - from.x, dy = event.changedTouches[0].clientY - from.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) step((dx < 0) === en ? 1 : -1);
    }}>
    <div className="pv-ambient" aria-hidden="true">{!shot.video && <img key={shot.src} src={shot.src} alt="" />}</div>
    <header className="pv-top">
      <p className="pv-count"><b>{String(place.project + 1).padStart(2, '0')}</b><span>/ {String(total).padStart(2, '0')}</span></p>
      <span className="pv-progress" aria-hidden="true"><i style={{ '--pv-progress': (place.project + 1) / total } as CSSProperties} /></span>
      <button type="button" className="pv-close" onClick={() => dialog.current?.close()} aria-label={en ? 'Close' : 'إغلاق'}><X aria-hidden="true" /></button>
    </header>
    <div className="pv-stage">
      {many && <button type="button" className="pv-arrow pv-prev" onClick={() => step(-1)} aria-label={en ? 'Previous' : 'السابق'}>{en ? <ArrowLeft aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}</button>}
      <figure className="pv-shot" key={`${place.project}-${place.shot}`} data-way={place.way}>
        {shot.video ? <video src={shot.src} controls autoPlay muted playsInline /> : <img src={shot.src} alt={shot.alt} />}
      </figure>
      {many && <button type="button" className="pv-arrow pv-next" onClick={() => step(1)} aria-label={en ? 'Next' : 'التالي'}>{en ? <ArrowRight aria-hidden="true" /> : <ArrowLeft aria-hidden="true" />}</button>}
    </div>
    <footer className="pv-bottom">
      <div className="pv-copy" key={place.project}>
        {item.title && <h2>{item.title}</h2>}
        {item.description && <p>{item.description}</p>}
        <div className="pv-actions">
          {href && <a className="pv-button pv-primary" href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener' : undefined}>{en ? 'View details' : 'التفاصيل'}</a>}
          {contact && <a className="pv-button" href={contact} onClick={event => { navigateToContactForm(event); dialog.current?.close(); }}>{en ? 'Discuss a similar project' : 'ناقش مشروع مشابه'}</a>}
        </div>
        {shots.length > 1 && <div className="pv-dots" aria-hidden="true">{shots.map((_, index) => <i key={index} data-on={index === place.shot || undefined} />)}</div>}
      </div>
      {total > 1 && <nav className="pv-strip" aria-label={en ? 'All projects' : 'كل المشاريع'}>{items.map((entry, index) => {
        const thumb = projectShots(entry, label(index))[0];
        return <button type="button" key={index} aria-current={index === place.project || undefined} aria-label={entry.title || label(index)} onClick={() => jump(index)}>
          {thumb && !thumb.video ? <img src={thumb.src} alt="" loading="lazy" /> : <span>{index + 1}</span>}
        </button>;
      })}</nav>}
    </footer>
  </dialog>;
}
