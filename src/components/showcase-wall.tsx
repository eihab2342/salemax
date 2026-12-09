import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Content, Item, SiteContext } from '@/lib/types';
import { siteHref } from '@/lib/links';
import { AccentTitle, Buttons } from './ui';
import { DeviceFrame, deviceKind, mediaSource } from './device-frame';

const durations = { slow: 70, normal: 48, fast: 30 };

/** A tilted 3D wall of device screens drifting in alternating columns, with the headline floating above it. */
export function ShowcaseWall({ content, context }: { content: Content; context: SiteContext }) {
  const columns = ['4', '5', '6'].includes(content.columns || '') ? Number(content.columns) : 5;
  let items: Item[] = (content.items || []).filter(item => mediaSource(item.image));
  if (!items.length) items = Array.from({ length: 6 }, (_, i) => ({ frame: i % 3 === 1 ? 'browser' : 'phone' }));
  // Repeat the screens so every column is long enough to loop seamlessly.
  const pool: Item[] = [];
  while (pool.length < columns * 4) pool.push(...items);
  const lanes = Array.from({ length: columns }, (_, lane) => pool.filter((_, i) => i % columns === lane));
  const base = durations[content.speed || 'normal'] || durations.normal;
  return <div className="wall" data-tilt={content.tilt || 'normal'} style={{ '--wall-columns': columns } as CSSProperties}>
    <div className="wall-scene" aria-hidden="true">
      <div className="wall-stage">
        {lanes.map((lane, i) => <div className="wall-lane" key={i} data-reverse={i % 2 === 1} style={{ '--lane-duration': `${base + (i % 3) * 9}s`, '--lane-delay': `-${(i * 7.3) % base}s` } as CSSProperties}>
          <div className="wall-track">{[0, 1].map(copy => <div className="wall-group" key={copy}>{lane.map((item, j) => {
            const href = siteHref(item.url, context);
            const device = <DeviceFrame kind={deviceKind(item.frame)} src={mediaSource(item.image)} alt={item.title || ''} domain={item.domain} scroll={!!item.scroll_screen} />;
            return href ? <Link href={href} key={j} tabIndex={-1} className="wall-item">{device}</Link> : <div key={j} className="wall-item">{device}</div>;
          })}</div>)}</div>
        </div>)}
      </div>
    </div>
    <div className="wall-veil" aria-hidden="true" />
    <div className="container wall-copy">
      {content.eyebrow && <span className="wall-eyebrow">{content.eyebrow}</span>}
      {content.title && <h2><AccentTitle text={content.title} accent={content.title_accent} /></h2>}
      {content.description && <p>{content.description}</p>}
      <Buttons buttons={content.buttons} context={context} className="wall-actions" />
    </div>
  </div>;
}
