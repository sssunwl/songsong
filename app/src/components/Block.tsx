import {
  BedDouble,
  Binoculars,
  BusFront,
  CirclePause,
  Clock3,
  ListTodo,
  MapPin,
  ShoppingBag,
  StickyNote,
  TriangleAlert,
  UserRoundCheck,
  UsersRound,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { ChevronDown, Volume2 } from 'lucide-react';
import { speakLocal } from '../lib/liveInfo';
import type { Block as BlockData, BlockType } from '../types/trip';

const affiliateDisclosure = '透過此連結購買，我可能獲得少量回饋，價格不變';

const blockMeta: Record<BlockType, { label: string; icon: LucideIcon }> = {
  transport: { label: '交通', icon: BusFront },
  food: { label: '餐飲', icon: Utensils },
  sight: { label: '景點', icon: Binoculars },
  shopping: { label: '購物', icon: ShoppingBag },
  hotel: { label: '住宿', icon: BedDouble },
  rest: { label: '休息', icon: CirclePause },
  free: { label: '自由時間', icon: Clock3 },
  meetup: { label: '集合', icon: UserRoundCheck },
  split: { label: '分隊', icon: UsersRound },
  todo: { label: '待辦', icon: ListTodo },
  note: { label: '備註', icon: StickyNote },
};

/** 一行摘要：有描述就取第一句，沒有就用地點。行程表上一眼掃過去要看得完。 */
function summarize(block: BlockData) {
  const first = block.desc?.split(/(?<=[。！？!?])\s*/)[0]?.trim();
  if (first && first.length <= 42) return first;
  if (first) return `${first.slice(0, 40)}…`;
  return block.place?.name ?? '';
}

export function Block({ block, speechLang, defaultOpen = false }: {
  block: BlockData;
  speechLang?: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const meta = blockMeta[block.type];
  const Icon = meta.icon;
  const style = { '--block-color': `var(--bt-${block.type})` } as CSSProperties;
  const summary = summarize(block);
  const placeLinkLabel = block.place?.mapUrl?.includes('airbnb.') ? '住宿連結' : '地圖／地點';
  // 有細節才值得展開；只有標題的積木不要放一個永遠空的箭頭
  const hasDetail = Boolean(
    block.desc || block.place || block.warn || block.groups?.length || block.affiliate?.url || block.images?.length || block.fare || block.address || block.budget || block.openHours || block.checkIn || block.checkOut,
  );
  const end = (() => {
    if (!block.durationMin) return '';
    const [h, m] = block.time.split(':').map(Number);
    if (Number.isNaN(h)) return '';
    const t = h * 60 + m + block.durationMin;
    return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  })();

  return (
    <article className={`block-card${open ? ' is-open' : ''}`} style={style}>
      <button
        className="block-summary"
        type="button"
        aria-expanded={hasDetail ? open : undefined}
        onClick={hasDetail ? () => setOpen((v) => !v) : undefined}
        disabled={!hasDetail}
      >
        <span className="block-time">
          <time dateTime={block.time}>{block.time || '—'}</time>
          {end && <small>→{end}</small>}
        </span>
        <span className="block-head">
          <span className="block-type"><Icon aria-hidden />{meta.label}</span>
          <span className="block-title">{block.title}</span>
          {summary && <span className="block-summary-text">{summary}</span>}
          {block.warn && !open && <span className="block-warn-dot" title={block.warn}>⚠️</span>}
        </span>
        {hasDetail && <ChevronDown className="block-chevron" size={16} aria-hidden />}
      </button>

      {block.place?.mapUrl && !open && <a className="block-map-shortcut" href={block.place.mapUrl} target="_blank" rel="noreferrer" aria-label={`開啟${block.place.name}${placeLinkLabel}`}><MapPin size={12} aria-hidden />{placeLinkLabel}</a>}
      {open && (
        <div className="block-detail">
          {block.desc && <p className="block-description">{block.desc}</p>}
          {block.place && (
            <div className="block-place-row">
              {block.place.mapUrl ? <a className="block-place" href={block.place.mapUrl} target="_blank" rel="noreferrer">
                <MapPin aria-hidden />
                <span>
                  {block.place.name}
                  {block.place.localName && <span className="local-name">{block.place.localName}</span>}
                </span>
              </a> : <span className="block-place"><MapPin aria-hidden /><span>{block.place.name}{block.place.localName && <span className="local-name">{block.place.localName}</span>}</span></span>}
              {block.place.localName && speechLang && (
                <button className="icon-button" type="button" aria-label="唸出當地語言"
                  onClick={() => speakLocal(block.place!.localName!, speechLang)}>
                  <Volume2 size={14} aria-hidden />
                </button>
              )}
            </div>
          )}
          {(block.fare || block.address || block.budget || block.openHours || block.checkIn || block.checkOut) && <dl className="block-facts">
            {([['交通費', block.fare], ['預算', block.budget], ['地址', block.address], ['營業時間', block.openHours], ['入住', block.checkIn], ['退房', block.checkOut]] as const).filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>}
          {block.images && block.images.length > 0 && <div className="block-photo-strip">{block.images.map((src, i) => <img key={`${src}-${i}`} src={src} alt={`${block.title}照片 ${i + 1}`} loading="lazy" />)}</div>}
          {block.warn && <p className="block-warning"><TriangleAlert aria-hidden />{block.warn}</p>}
          {block.groups && block.groups.length > 0 && (
            <ul className="split-groups">
              {block.groups.map((group) => (
                <li key={group.label}><strong>{group.label}</strong>：{group.desc}</li>
              ))}
            </ul>
          )}
          {block.affiliate?.url && (
            <div className="affiliate-box">
              <a className="text-link" href={block.affiliate.url} target="_blank" rel="nofollow sponsored noreferrer">
                到 {block.affiliate.platform} 查看
              </a>
              <p className="affiliate-disclosure">{affiliateDisclosure}</p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
