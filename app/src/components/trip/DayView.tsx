import { useEffect, useState, type CSSProperties } from 'react';
import { CopyTextButton } from '../CopyTextButton';
import { Confetti } from '../summer/SummerToolbox';
import { Block } from '../Block';
import type { TripDocument } from '../../types/legacy';

/**
 * 一次只顯示一天。舊版把六天全部攤開，行程表變成一面文字牆，
 * 旅途中要找「現在該去哪」得一直捲。
 */
/** 夏日主題的「打卡」：每部手機各自記住，不寫 Firestore。 */
function useStamps(key: string) {
  const [stamps, setStamps] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(key) ?? '[]') as string[]; } catch { return []; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(stamps)); } catch { /* 忽略 */ } }, [key, stamps]);
  return [stamps, setStamps] as const;
}

export function DayView({ trip, dayId, speechLang, summer = false, tripKey = '' }: {
  trip: TripDocument; dayId: string; speechLang: string; summer?: boolean; tripKey?: string;
}) {
  const [stamps, setStamps] = useStamps(`songsong_stamps_${tripKey}`);
  const [burst, setBurst] = useState(0);
  const day = trip.days.find((d) => d.id === dayId) ?? trip.days[0];
  if (!day) return <p className="empty-row">這趟還沒有安排任何一天。</p>;
  const index = trip.days.findIndex((d) => d.id === day.id);
  const blocks = trip.blocks
    .filter((b) => b.dayId === day.id)
    .sort((a, b) => a.order - b.order);

  return (
    <section className="day-view" aria-label={`Day ${index + 1}`}>
      <header className="day-view-head">
        <div>
          <p className="eyebrow trip-code">DAY {index + 1} · {day.date}（{day.weekday}）</p>
          <h2>{day.theme || `Day ${index + 1}`}</h2>
          <p className="day-item-count">{blocks.length} 個安排{blocks.some((b) => b.place?.mapUrl) && ` · ${blocks.filter((b) => b.place?.mapUrl).length} 個地點連結`}</p>
          {day.highlights && <p className="day-highlight">{day.highlights}</p>}
        </div>
        <CopyTextButton trip={trip} dayId={day.id} />
      </header>

      {summer && blocks.length > 0 && (() => {
        const done = blocks.filter((b) => stamps.includes(b.id)).length;
        return (
          <div className="day-progress" style={{ '--pct': `${(done / blocks.length) * 100}%` } as CSSProperties}>
            <span className="day-progress-track"><i /><b aria-hidden>🛺</b></span>
            <small>{done === blocks.length ? '今日全部打卡！🎉' : `今日打卡 ${done}/${blocks.length}`}</small>
            <Confetti burst={burst} />
          </div>
        );
      })()}

      {blocks.length === 0
        ? <p className="empty-row">這天還沒有安排。</p>
        : (
          <div className={`block-list${summer ? ' is-timeline' : ''}`}>
            {blocks.map((block, i) => (
              summer ? (
                <div className={`timeline-row${stamps.includes(block.id) ? ' is-stamped' : ''}`} key={block.id} style={{ '--i': i } as CSSProperties}>
                  <button type="button" className="stamp-button" aria-pressed={stamps.includes(block.id)}
                    aria-label={stamps.includes(block.id) ? `取消打卡：${block.title}` : `打卡：${block.title}`}
                    onClick={() => {
                      const next = stamps.includes(block.id) ? stamps.filter((x) => x !== block.id) : [...stamps, block.id];
                      setStamps(next);
                      if (blocks.every((b) => next.includes(b.id))) setBurst((v) => v + 1);
                    }}>
                    <span aria-hidden>{stamps.includes(block.id) ? '✓' : ''}</span>
                  </button>
                  <Block block={block} speechLang={speechLang} />
                </div>
              ) : <Block key={block.id} block={block} speechLang={speechLang} />
            ))}
          </div>
        )}
    </section>
  );
}
