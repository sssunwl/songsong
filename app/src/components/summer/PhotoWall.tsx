import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';

export interface Memory { src: string; caption: string }

/**
 * 一疊拍立得：撥走（或點一下）最上面一張就輪到下一張；「攤開」變成相片牆，點相放大。
 * 拖曳有點擊備援（CLAUDE.md：拖曳一定要有非拖曳的操作）。
 */
export function PhotoWall({ photos, title }: { photos: Memory[]; title: string }) {
  const [order, setOrder] = useState(() => photos.map((_, i) => i));
  const [spread, setSpread] = useState(false);
  const [zoom, setZoom] = useState<number | null>(null);
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [flying, setFlying] = useState<number | null>(null);
  const start = useRef({ x: 0, y: 0, moved: false });

  const next = (dir = 1) => {
    const top = order[0];
    setFlying(dir);
    window.setTimeout(() => { setOrder((o) => [...o.slice(1), top]); setFlying(null); setDrag({ x: 0, y: 0, active: false }); }, 320);
  };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY, moved: false };
    setDrag({ x: 0, y: 0, active: true });
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag.active) return;
    const x = e.clientX - start.current.x, y = e.clientY - start.current.y;
    if (Math.abs(x) + Math.abs(y) > 6) start.current.moved = true;
    setDrag({ x, y, active: true });
  };
  const up = () => {
    if (!drag.active) return;
    if (!start.current.moved || Math.abs(drag.x) > 70) next(drag.x < 0 ? -1 : 1);
    else setDrag({ x: 0, y: 0, active: false });
  };

  return (
    <div className={`photo-wall${spread ? ' is-spread' : ''}`}>
      <div className="photo-wall-head">
        <span className="photo-wall-title">{title}</span>
        <button type="button" className="photo-wall-toggle" onClick={() => setSpread((v) => !v)}>{spread ? '疊返埋' : '攤開晒'}</button>
      </div>
      {spread ? (
        <ul className="photo-grid">
          {photos.map((p, i) => (
            <li key={p.src} style={{ '--r': `${((i * 37) % 9) - 4}deg` } as CSSProperties}>
              <button type="button" onClick={() => setZoom(i)}><img src={p.src} alt={p.caption} loading="lazy" /><span>{p.caption}</span></button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="photo-stack">
          {order.slice(0, 4).reverse().map((idx, rev, arr) => {
            const depth = arr.length - 1 - rev;
            const isTop = depth === 0;
            const p = photos[idx];
            const style = {
              '--depth': depth,
              '--r': `${[-3, 4, -6, 7][idx % 4]}deg`,
              ...(isTop && (drag.active || flying !== null) ? {
                transform: flying !== null
                  ? `translate(${flying * 140}%, -10%) rotate(${flying * 24}deg)`
                  : `translate(${drag.x}px, ${drag.y}px) rotate(${drag.x / 14}deg)`,
                transition: flying !== null ? 'transform .32s ease-in, opacity .32s' : 'none',
                opacity: flying !== null ? 0 : 1,
              } : {}),
            } as CSSProperties;
            return isTop ? (
              <button key={p.src} type="button" className="polaroid is-top" style={style}
                onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                aria-label={`${p.caption}（撥走或點一下睇下一張）`}>
                <img src={p.src} alt={p.caption} draggable={false} />
                <span>{p.caption}</span>
              </button>
            ) : (
              <span key={p.src} className="polaroid" style={style} aria-hidden>
                <img src={p.src} alt="" draggable={false} loading="lazy" />
                <span>{p.caption}</span>
              </span>
            );
          })}
          <span className="photo-count trip-code" aria-hidden>{(order[0] ?? 0) + 1}/{photos.length}</span>
        </div>
      )}
      {zoom !== null && (
        <div className="photo-lightbox" role="dialog" aria-label={photos[zoom].caption} onClick={() => setZoom(null)}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={photos[zoom].src} alt={photos[zoom].caption} />
            <figcaption>{photos[zoom].caption}</figcaption>
            <div className="lightbox-nav">
              <button type="button" onClick={() => setZoom((zoom + photos.length - 1) % photos.length)} aria-label="上一張">←</button>
              <button type="button" onClick={() => setZoom(null)}>關閉</button>
              <button type="button" onClick={() => setZoom((zoom + 1) % photos.length)} aria-label="下一張">→</button>
            </div>
          </figure>
        </div>
      )}
    </div>
  );
}
