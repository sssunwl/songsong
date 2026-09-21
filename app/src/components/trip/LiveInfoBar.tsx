import { ChevronDown, Cloud, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { speakLocal, useExchangeRates, useWeather, weatherText } from '../../lib/liveInfo';
import type { Phrase } from '../../types/trip';

const SYMBOL: Record<string, string> = {
  KRW: '₩', THB: '฿', HKD: 'HK$', TWD: 'NT$', JPY: '¥', CNY: '¥', USD: '$',
};

/**
 * 旅途中最常查的三件事：當地天氣時間、價錢換算、跟店員說話。
 * 常用語讀行程自己的 meta.phrases——原本這裡寫死了韓文「안녕하세요」，
 * 泰國團會拿泰語語音去唸韓文。
 */
export function LiveInfoBar({ city, coords, currency, speechLang, quickAmounts, phrases, phraseLabel }: {
  city: string;
  coords?: { lat: number; lng: number };
  currency: string;
  speechLang: string;
  quickAmounts?: number[];
  phrases?: Phrase[];
  phraseLabel?: string;
}) {
  const weather = useWeather(coords);
  const rates = useExchangeRates(currency);
  const [amount, setAmount] = useState('');
  const [phrasesOpen, setPhrasesOpen] = useState(false);
  const [category, setCategory] = useState('');

  const categories = useMemo(() => [...new Set((phrases ?? []).map((p) => p.category))], [phrases]);
  const activeCategory = category || categories[0] || '';
  const shownPhrases = (phrases ?? []).filter((p) => p.category === activeCategory);

  const localTime = weather ? new Date(Date.now() + weather.utcOffsetSeconds * 1000) : null;
  const value = Number(amount) || 0;
  const converted = rates && value
    ? (['HKD', 'TWD'] as const).filter((code) => rates[code] && code !== currency)
        .map((code) => `${SYMBOL[code]}${Math.round(value * rates[code]).toLocaleString()}`).join(' · ')
    : '';

  return (
    <div className="live-wrap">
      <div className="live-bar">
        <div className="live-cell">
          <span className="live-label">{city} 現在</span>
          <span className="live-value">
            {weather ? <><Cloud size={15} aria-hidden /> {Math.round(weather.temperature)}° {weatherText(weather.weathercode)}</> : '—'}
          </span>
          {localTime && (
            <span className="live-sub trip-code">
              當地 {String(localTime.getUTCHours()).padStart(2, '0')}:{String(localTime.getUTCMinutes()).padStart(2, '0')}
            </span>
          )}
        </div>

        <div className="live-cell live-convert">
          <span className="live-label">{currency} 換算</span>
          <div className="convert-row">
            <input className="convert-input" inputMode="decimal" value={amount} placeholder="0"
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} aria-label={`輸入 ${currency} 金額`} />
            <span className="convert-out">{converted || (rates ? '≈ —' : '載入中…')}</span>
          </div>
          {quickAmounts && (
            <div className="convert-quick">
              {quickAmounts.map((q) => (
                <button className="chip" type="button" key={q} onClick={() => setAmount(String(q))}>
                  {SYMBOL[currency] ?? ''}{q.toLocaleString()}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="live-cell">
          <span className="live-label">說給店員聽</span>
          {phrases && phrases.length > 0 ? (
            <button className="ghost-button" type="button" aria-expanded={phrasesOpen} onClick={() => setPhrasesOpen((v) => !v)}>
              <Volume2 size={14} aria-hidden /> {phraseLabel ?? '當地語言'}常用語 {phrases.length} 句
              <ChevronDown size={14} aria-hidden className={phrasesOpen ? 'is-open' : ''} />
            </button>
          ) : (
            <span className="live-sub">這趟還沒有常用語。行程卡上的當地地名仍可點來唸。</span>
          )}
        </div>
      </div>

      {phrasesOpen && phrases && phrases.length > 0 && (
        <div className="phrase-panel">
          <div className="chip-row" role="tablist" aria-label="常用語分類">
            {categories.map((c) => (
              <button type="button" key={c} role="tab" className="chip" aria-pressed={c === activeCategory} onClick={() => setCategory(c)}>{c}</button>
            ))}
          </div>
          <ul className="phrase-list">
            {shownPhrases.map((p) => (
              <li key={`${p.category}-${p.local}`}>
                <button className="phrase-row" type="button" onClick={() => speakLocal(p.local, speechLang)} title="點一下唸出來">
                  <span className="phrase-zh">{p.zh}</span>
                  <span className="phrase-local">{p.local}</span>
                  {p.roman && <span className="phrase-roman trip-code">{p.roman}</span>}
                  <Volume2 size={15} aria-hidden className="phrase-speak" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
