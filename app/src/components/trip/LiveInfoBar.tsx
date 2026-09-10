import { Cloud, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { speakLocal, useExchangeRates, useWeather, weatherText } from '../../lib/liveInfo';

const SYMBOL: Record<string, string> = {
  KRW: '₩', THB: '฿', HKD: 'HK$', TWD: 'NT$', JPY: '¥', CNY: '¥', USD: '$',
};

/** 旅途中最常查的兩件事：現在當地幾度、這個價錢等於多少港幣。 */
export function LiveInfoBar({ city, coords, currency, speechLang, quickAmounts }: {
  city: string;
  coords?: { lat: number; lng: number };
  currency: string;
  speechLang: string;
  quickAmounts?: number[];
}) {
  const weather = useWeather(coords);
  const rates = useExchangeRates(currency);
  const [amount, setAmount] = useState('');

  const localTime = weather
    ? new Date(Date.now() + weather.utcOffsetSeconds * 1000 - new Date().getTimezoneOffset() * -60000)
    : null;

  const value = Number(amount) || 0;
  const converted = rates && value
    ? [['HKD', rates.HKD], ['TWD', rates.TWD]].filter(([, r]) => r).map(([code, r]) =>
        `${SYMBOL[code as string] ?? ''}${(value * (r as number)).toFixed(0)}`).join(' · ')
    : '';

  return (
    <div className="live-bar">
      <div className="live-cell">
        <span className="live-label">{city} 現在</span>
        <span className="live-value">
          {weather ? (
            <><Cloud size={15} aria-hidden /> {Math.round(weather.temperature)}° {weatherText(weather.weathercode)}</>
          ) : '—'}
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
          <input
            className="convert-input"
            inputMode="numeric"
            value={amount}
            placeholder="0"
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
            aria-label={`輸入 ${currency} 金額`}
          />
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
        <button className="ghost-button" type="button"
          onClick={() => speakLocal('안녕하세요', speechLang)}
          title="測試發聲">
          <Volume2 size={14} aria-hidden /> 測試發聲
        </button>
        <span className="live-sub">行程與必買卡片上的當地語言都可以點來唸</span>
      </div>
    </div>
  );
}
