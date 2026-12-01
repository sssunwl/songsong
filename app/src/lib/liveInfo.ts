import { useEffect, useState } from 'react';

/**
 * 旅途中的兩個小工具：當地天氣與匯率。舊站有、改版時掉了。
 * 兩個都對外部 API，失敗就安靜降級——旅行中網路本來就不穩，
 * 不要為了一個附屬資訊擋住整頁。
 */

export interface Weather {
  temperature: number;
  weathercode: number;
  utcOffsetSeconds: number;
}

export function useWeather(coords?: { lat: number; lng: number }) {
  const [weather, setWeather] = useState<Weather | null>(null);
  useEffect(() => {
    if (!coords) return;
    let active = true;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}&current_weather=true&timezone=auto`)
      .then((r) => r.json())
      .then((d) => {
        if (!active || !d.current_weather) return;
        setWeather({
          temperature: d.current_weather.temperature,
          weathercode: d.current_weather.weathercode,
          utcOffsetSeconds: d.utc_offset_seconds ?? 0,
        });
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [coords?.lat, coords?.lng]);
  return weather;
}

const WEATHER_TEXT: Record<number, string> = {
  0: '晴', 1: '大致晴', 2: '多雲時晴', 3: '陰',
  45: '有霧', 48: '霧凇', 51: '毛毛雨', 53: '小雨', 55: '雨',
  61: '小雨', 63: '中雨', 65: '大雨', 71: '小雪', 73: '中雪', 75: '大雪',
  80: '陣雨', 81: '陣雨', 82: '大陣雨', 95: '雷雨', 96: '雷雨', 99: '強雷雨',
};
export const weatherText = (code: number) => WEATHER_TEXT[code] ?? '—';

const CURRENCIES = ['HKD', 'TWD', 'JPY', 'KRW', 'THB', 'CNY', 'USD'];

export function useExchangeRates(base?: string) {
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    if (!base) return;
    const cacheKey = `songsong_rates_${base}`;
    const today = new Date().toDateString();
    try {
      const saved = JSON.parse(localStorage.getItem(cacheKey) ?? 'null');
      if (saved?.date === today) { setRates(saved.rates); return; }
    } catch { /* localStorage 可能被停用，忽略 */ }

    let active = true;
    fetch(`https://open.er-api.com/v6/latest/${base}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active || !d.rates) return;
        const filtered: Record<string, number> = {};
        for (const c of CURRENCIES) if (d.rates[c]) filtered[c] = d.rates[c];
        setRates(filtered);
        try { localStorage.setItem(cacheKey, JSON.stringify({ date: today, rates: filtered })); } catch { /* 忽略 */ }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [base]);
  return rates;
}

/** 用瀏覽器的語音合成唸出當地語言，給店員聽。舊站的 speakLocal。 */
export function speakLocal(text: string, lang: string) {
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

/** 由國家推出語音合成用的語言代碼 */
export function speechLangFor(country: string, city: string) {
  const key = `${country}${city}`;
  if (/韓|Korea/.test(key)) return 'ko-KR';
  if (/日本|Japan/.test(key)) return 'ja-JP';
  if (/泰|Thai/.test(key)) return 'th-TH';
  if (/越南|Vietnam/.test(key)) return 'vi-VN';
  if (/台灣|台北|Taiwan/.test(key)) return 'zh-TW';
  if (/香港|Hong Kong/.test(key)) return 'zh-HK';
  return 'zh-TW';
}

export interface DailyForecast { max: number; min: number; rain: number; uv: number; code: number }

/**
 * 旅程每一天的預報（夏日主題的日期分頁用）。Open-Meteo 只預報 16 天內，
 * 超出範圍時 API 會回錯，這裡安靜回空物件，分頁照常顯示日期。
 */
export function useDailyForecast(coords: { lat: number; lng: number } | undefined, start: string, end: string) {
  const [days, setDays] = useState<Record<string, DailyForecast>>({});
  useEffect(() => {
    if (!coords || !start || !end) return;
    let active = true;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}`
      + `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,weathercode&timezone=auto&start_date=${start}&end_date=${end}`;
    fetch(url).then((r) => r.json()).then((d) => {
      if (!active || !d.daily?.time) return;
      const out: Record<string, DailyForecast> = {};
      d.daily.time.forEach((date: string, i: number) => {
        out[date] = {
          max: d.daily.temperature_2m_max[i], min: d.daily.temperature_2m_min[i],
          rain: d.daily.precipitation_probability_max[i] ?? 0, uv: d.daily.uv_index_max[i] ?? 0,
          code: d.daily.weathercode[i],
        };
      });
      setDays(out);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [coords?.lat, coords?.lng, start, end]);
  return days;
}

export function weatherEmoji(code: number) {
  if (code === 0) return '☀️';
  if (code <= 2) return '🌤️';
  if (code === 3) return '☁️';
  if (code >= 95) return '⛈️';
  if (code >= 51) return '🌦️';
  return '🌫️';
}
