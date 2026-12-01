import type { CSSProperties } from 'react';
import type { SkyMotif } from '../../lib/theme';

/**
 * 互動版面的會動背景：太陽／月亮、浮動粒子（泡泡／花瓣／葉／星／火花，按主題）、三層浪。純裝飾，aria-hidden，
 * 尊重 prefers-reduced-motion（summer.css 會把動畫關掉）。
 */
const BUBBLES = [
  { x: 8, s: 14, d: 9, delay: 0 }, { x: 22, s: 8, d: 7, delay: 2 }, { x: 37, s: 18, d: 11, delay: 4 },
  { x: 55, s: 10, d: 8, delay: 1 }, { x: 68, s: 22, d: 12, delay: 3 }, { x: 81, s: 9, d: 7.5, delay: 5 },
  { x: 92, s: 15, d: 10, delay: 2.5 },
];

export function SummerSky({ compact = false, motif = 'bubble', moon = false }: { compact?: boolean; motif?: SkyMotif; moon?: boolean }) {
  return (
    <div className={`summer-sky${compact ? ' is-compact' : ''}`} aria-hidden>
      <span className={`summer-sun${moon ? ' is-moon' : ''}`}><i /></span>
      <span className="summer-cloud is-a" />
      <span className="summer-cloud is-b" />
      {BUBBLES.map((b, i) => (
        <span key={i} className={`summer-bubble is-${motif}`}
          style={{ '--x': `${b.x}%`, '--s': `${b.s}px`, '--d': `${b.d}s`, '--delay': `${b.delay}s` } as CSSProperties} />
      ))}
      <svg className="summer-waves" viewBox="0 0 1440 120" preserveAspectRatio="none">
        <path className="wave is-back" d="M0 60 Q 180 20 360 60 T 720 60 T 1080 60 T 1440 60 T 1800 60 T 2160 60 T 2520 60 T 2880 60 V120 H0Z" />
        <path className="wave is-mid" d="M0 75 Q 180 40 360 75 T 720 75 T 1080 75 T 1440 75 T 1800 75 T 2160 75 T 2520 75 T 2880 75 V120 H0Z" />
        <path className="wave is-front" d="M0 92 Q 180 64 360 92 T 720 92 T 1080 92 T 1440 92 T 1800 92 T 2160 92 T 2520 92 T 2880 92 V120 H0Z" />
      </svg>
    </div>
  );
}
