import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useExchangeRates, useWeather, weatherEmoji, weatherText } from '../../lib/liveInfo';
import type { TripMember } from '../../types/trip';

/* ── 小工具共用：本機記住（每部手機各自一份，不寫 Firestore） ── */
function useLocal<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) as T : initial; } catch { return initial; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 忽略 */ } }, [key, value]);
  return [value, setValue] as const;
}

export function Confetti({ burst }: { burst: number }) {
  if (!burst) return null;
  const pieces = Array.from({ length: 26 }, (_, i) => i);
  return (
    <span className="confetti" key={burst} aria-hidden>
      {pieces.map((i) => (
        <i key={i} style={{ '--cx': `${(i * 37) % 100}%`, '--cr': `${(i * 53) % 360}deg`, '--cd': `${(i % 7) * 0.05}s`, '--ch': (i * 47) % 360 } as CSSProperties} />
      ))}
    </span>
  );
}

/* ── 1. 天氣＋防曬 ── */
function SunTool({ coords, city }: { coords?: { lat: number; lng: number }; city: string }) {
  const weather = useWeather(coords);
  const [uv, setUv] = useState<number | null>(null);
  const [cups, setCups] = useLocal(`songsong_water_${new Date().toDateString()}`, 0);
  useEffect(() => {
    if (!coords) return;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}&daily=uv_index_max&forecast_days=1&timezone=auto`)
      .then((r) => r.json()).then((d) => setUv(d.daily?.uv_index_max?.[0] ?? null)).catch(() => undefined);
  }, [coords?.lat, coords?.lng]);
  const uvLevel = uv == null ? '' : uv >= 11 ? '極高・避開正午' : uv >= 8 ? '甚高・SPF50 每 2 小時補' : uv >= 6 ? '高・帽＋太陽眼鏡' : uv >= 3 ? '中・塗防曬就得' : '低';
  return (
    <div className="tool-sun">
      <div className="tool-sun-now">
        <span className="tool-sun-emoji">{weather ? weatherEmoji(weather.weathercode) : '☀️'}</span>
        <div><b>{weather ? `${Math.round(weather.temperature)}°` : '—'}</b><small>{city} 而家 · {weather ? weatherText(weather.weathercode) : '載入中'}</small></div>
      </div>
      <div className="uv-meter" style={{ '--uv': Math.min(uv ?? 0, 12) / 12 } as CSSProperties}>
        <span className="uv-track"><i /></span>
        <small>紫外線 {uv ?? '—'}　{uvLevel}</small>
      </div>
      <div className="water-row">
        <span>今日飲咗</span>
        <span className="water-cups" aria-label={`${cups} 杯水`}>
          {Array.from({ length: 8 }, (_, i) => (
            <button key={i} type="button" className={i < cups ? 'is-full' : ''} onClick={() => setCups(i < cups ? i : i + 1)} aria-label={`第 ${i + 1} 杯`}>💧</button>
          ))}
        </span>
      </div>
    </div>
  );
}

/* ── 2. 分帳 ── */
function BillSplit({ currency, members }: { currency: string; members: TripMember[] }) {
  const rates = useExchangeRates(currency);
  const [amount, setAmount] = useState('');
  const [people, setPeople] = useState(Math.max(members.length, 1));
  const [tip, setTip] = useState(0);
  const total = (Number(amount) || 0) * (1 + tip / 100);
  const each = people ? total / people : 0;
  const hkd = rates?.HKD ? each * rates.HKD : null;
  return (
    <div className="tool-split">
      <label className="split-amount">
        <span>{currency} 總數</span>
        <input inputMode="decimal" value={amount} placeholder="例如 6800" onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} />
      </label>
      <div className="split-people">
        <span>幾多人夾</span>
        <button type="button" onClick={() => setPeople((p) => Math.max(1, p - 1))} aria-label="少一人">−</button>
        <b>{people}</b>
        <button type="button" onClick={() => setPeople((p) => p + 1)} aria-label="多一人">＋</button>
      </div>
      <div className="split-tips" role="group" aria-label="小費">
        {[0, 5, 10].map((p) => <button key={p} type="button" aria-pressed={tip === p} onClick={() => setTip(p)}>{p ? `+${p}% 小費` : '唔使小費'}</button>)}
      </div>
      <p className="split-result">
        每人 <b>{Math.ceil(each).toLocaleString()}</b> {currency}
        {hkd != null && each > 0 && <small>≈ HK${Math.ceil(hkd).toLocaleString()}</small>}
      </p>
    </div>
  );
}

/* ── 3. 今晚邊個埋單轉盤 ── */
function SpinWheel({ members }: { members: TripMember[] }) {
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<TripMember | null>(null);
  const [burst, setBurst] = useState(0);
  const n = Math.max(members.length, 1);
  const slice = 360 / n;
  const gradient = useMemo(() => members.map((_, i) => `hsl(${(i * 360) / n + 10} 85% 66%) ${i * slice}deg ${(i + 1) * slice}deg`).join(','), [members, n, slice]);
  const spin = () => {
    if (spinning || !members.length) return;
    const pick = Math.floor(Math.random() * n);
    // 指針在頂部；轉到 pick 那格的中間
    const target = 360 * 6 + (360 - (pick * slice + slice / 2));
    setWinner(null); setSpinning(true);
    setAngle((a) => a - (a % 360) + target);
    window.setTimeout(() => { setSpinning(false); setWinner(members[pick]); setBurst((b) => b + 1); }, 4200);
  };
  return (
    <div className="tool-wheel">
      <div className="wheel-stage">
        <span className="wheel-pointer" aria-hidden>▼</span>
        <div className="wheel" style={{ background: `conic-gradient(${gradient})`, transform: `rotate(${angle}deg)` }}>
          {members.map((m, i) => (
            <span key={m.id} className="wheel-label" style={{ transform: `rotate(${i * slice + slice / 2}deg) translateY(calc(var(--wheel-r) * -0.64))` }}>
              <span><i>{m.avatar}</i><small>{m.name}</small></span>
            </span>
          ))}
        </div>
        <button type="button" className="wheel-hub" onClick={spin} disabled={spinning}>{spinning ? '…' : '轉！'}</button>
        <Confetti burst={burst} />
      </div>
      <p className="wheel-result" aria-live="polite">{winner ? <>今晚 <b>{winner.avatar} {winner.name}</b> 請飲凍檸茶！</> : '飲品、甜品、Grab 車費，交俾天意。'}</p>
    </div>
  );
}

/* ── 4. 行李清單 ── */
const PACKING = ['護照', '泰銖現金（SEA 只收現金）', '信用卡／八達通', '防曬 SPF50', '太陽眼鏡＋帽', '薄外套（商場冷氣勁）', '拖鞋', '充電寶（唔可以寄艙）', 'eSIM／漫遊', '腸胃藥＋止痛藥', '細雨遮', '環保袋'];
function PackingList({ storageKey }: { storageKey: string }) {
  const [done, setDone] = useLocal<string[]>(storageKey, []);
  const [burst, setBurst] = useState(0);
  const pct = Math.round((done.length / PACKING.length) * 100);
  const toggle = (item: string) => {
    const next = done.includes(item) ? done.filter((x) => x !== item) : [...done, item];
    setDone(next);
    if (next.length === PACKING.length) setBurst((b) => b + 1);
  };
  return (
    <div className="tool-pack">
      <div className="pack-bar" style={{ '--pct': `${pct}%` } as CSSProperties}><i /><span>{pct === 100 ? '執好晒！🧳' : `${done.length}/${PACKING.length}`}</span></div>
      <ul>
        {PACKING.map((item) => (
          <li key={item}><button type="button" aria-pressed={done.includes(item)} onClick={() => toggle(item)}><span aria-hidden>{done.includes(item) ? '✅' : '⬜️'}</span>{item}</button></li>
        ))}
      </ul>
      <Confetti burst={burst} />
    </div>
  );
}

/* ── 工具箱外殼：一排彩色膠囊，點開下面展開對應工具 ── */
export function SummerToolbox({ tripKey, city, coords, currency, members, phrasesTool, phraseLabel }: {
  tripKey: string; city: string; coords?: { lat: number; lng: number }; currency: string;
  members: TripMember[]; phrasesTool: ReactNode; phraseLabel?: string;
}) {
  const tools: { id: string; icon: string; label: string; body: ReactNode }[] = [
    { id: 'sun', icon: '☀️', label: '天氣防曬', body: <SunTool coords={coords} city={city} /> },
    { id: 'split', icon: '🧾', label: '夾數', body: <BillSplit currency={currency} members={members} /> },
    { id: 'wheel', icon: '🎡', label: '邊個請飲', body: <SpinWheel members={members} /> },
    { id: 'talk', icon: '💬', label: `換算＋${phraseLabel || '常用語'}`, body: phrasesTool },
    { id: 'pack', icon: '🧳', label: '執行李', body: <PackingList storageKey={`songsong_pack_${tripKey}`} /> },
  ];
  const [open, setOpen] = useState<string>('');
  const panelRef = useRef<HTMLDivElement>(null);
  const active = tools.find((t) => t.id === open);
  return (
    <section className="summer-toolbox" aria-label="夏日工具箱">
      <div className="toolbox-tiles" role="tablist">
        {tools.map((t, i) => (
          <button key={t.id} type="button" role="tab" aria-selected={open === t.id} className="toolbox-tile"
            style={{ '--i': i } as CSSProperties}
            onClick={() => setOpen((v) => (v === t.id ? '' : t.id))}>
            <span className="toolbox-icon" aria-hidden>{t.icon}</span>{t.label}
          </button>
        ))}
      </div>
      {active && <div className="toolbox-panel" role="tabpanel" ref={panelRef} key={active.id}>{active.body}</div>}
    </section>
  );
}
