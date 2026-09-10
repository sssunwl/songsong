import { CopyTextButton } from '../CopyTextButton';
import { Block } from '../Block';
import type { TripDocument } from '../../types/legacy';

/**
 * 一次只顯示一天。舊版把六天全部攤開，行程表變成一面文字牆，
 * 旅途中要找「現在該去哪」得一直捲。
 */
export function DayView({ trip, dayId, speechLang }: {
  trip: TripDocument; dayId: string; speechLang: string;
}) {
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
          {day.highlights && <p className="day-highlight">{day.highlights}</p>}
        </div>
        <CopyTextButton trip={trip} dayId={day.id} />
      </header>

      {blocks.length === 0
        ? <p className="empty-row">這天還沒有安排。</p>
        : (
          <div className="block-list">
            {blocks.map((block) => (
              <Block key={block.id} block={block} speechLang={speechLang} />
            ))}
          </div>
        )}
    </section>
  );
}
