// 家庭與行程的主題色（SPEC 附錄 F）。
//
// 只存兩個顏色：accent（主色，按鈕、連結、標題漸層起點）與 accent2（輔色，漸層終點、點綴）。
// 深色模式與文字對比由 global.css 的 .themed 用 color-mix 推算，資料裡不存第二套。

import type { CSSProperties } from 'react';

export interface ThemeColors {
  preset?: string;
  accent: string;
  accent2: string;
}

export const THEME_PRESETS: (ThemeColors & { preset: string; name: string })[] = [
  { preset: 'ocean', name: '海洋藍', accent: '#2F7A96', accent2: '#56C2D6' },
  { preset: 'mango', name: '芒果橘', accent: '#D9722E', accent2: '#F4B942' },
  { preset: 'sakura', name: '櫻花粉', accent: '#C8506E', accent2: '#F29DB3' },
  { preset: 'matcha', name: '抹茶綠', accent: '#4E8B3F', accent2: '#B5D16A' },
  { preset: 'grape', name: '葡萄紫', accent: '#7A55B8', accent2: '#E08BC8' },
  { preset: 'lagoon', name: '湖水青', accent: '#0E8C80', accent2: '#F2C14E' },
  { preset: 'chili', name: '辣椒紅', accent: '#C8413B', accent2: '#F59E5B' },
  { preset: 'night', name: '夜市靛', accent: '#3C4FA8', accent2: '#EE6F9E' },
  { preset: 'summer', name: '夏日汽水', accent: '#F2603F', accent2: '#14B4C2' },
];

const byPreset = (preset: string) => THEME_PRESETS.find((t) => t.preset === preset) ?? THEME_PRESETS[0];

// 沒指定主題的行程，依目的地給一個有記憶點的顏色。
// 韓國海洋藍、泰國芒果橘沿用舊站釜山團與芭堤雅團的配色。
const COUNTRY_PRESET: [RegExp, string][] = [
  [/韓國|南韓|korea/i, 'ocean'],
  [/泰國|thai/i, 'mango'],
  [/日本|japan/i, 'sakura'],
  [/台灣|臺灣|taiwan/i, 'matcha'],
  [/越南|vietnam|馬來|malaysia|印尼|峇里|bali/i, 'lagoon'],
  [/中國|大陸|china/i, 'chili'],
  [/新加坡|singapore|香港|澳門/i, 'night'],
];

const COUNTRY_FLAG: [RegExp, string][] = [
  [/韓國|南韓|korea/i, '🇰🇷'], [/泰國|thai/i, '🇹🇭'], [/日本|japan/i, '🇯🇵'],
  [/台灣|臺灣|taiwan/i, '🇹🇼'], [/越南|vietnam/i, '🇻🇳'], [/中國|大陸|china/i, '🇨🇳'],
  [/新加坡|singapore/i, '🇸🇬'], [/香港/i, '🇭🇰'], [/澳門/i, '🇲🇴'], [/馬來|malaysia/i, '🇲🇾'],
];

export function countryFlag(country = '') {
  return COUNTRY_FLAG.find(([pattern]) => pattern.test(country))?.[1] ?? '✈️';
}

function hashPreset(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return THEME_PRESETS[h % THEME_PRESETS.length];
}

function isHex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

export function tripTheme(meta: { theme?: Partial<ThemeColors>; country?: string; city?: string; title?: string }): ThemeColors {
  if (meta.theme?.preset && !isHex(meta.theme.accent)) return byPreset(meta.theme.preset);
  if (isHex(meta.theme?.accent)) {
    return { preset: meta.theme?.preset, accent: meta.theme!.accent!, accent2: isHex(meta.theme?.accent2) ? meta.theme!.accent2! : meta.theme!.accent! };
  }
  const hit = COUNTRY_PRESET.find(([pattern]) => pattern.test(`${meta.country ?? ''}${meta.city ?? ''}`));
  return hit ? byPreset(hit[1]) : hashPreset(meta.title ?? meta.city ?? '');
}

export function familyTheme(theme?: Partial<ThemeColors> & { bg?: string }): ThemeColors {
  if (theme?.preset && !isHex(theme.accent)) return byPreset(theme.preset);
  if (!isHex(theme?.accent)) return byPreset('lagoon');
  return { preset: theme?.preset, accent: theme!.accent!, accent2: isHex(theme?.accent2) ? theme!.accent2! : theme!.accent! };
}

export function themeStyle(theme: ThemeColors): CSSProperties {
  return { '--theme-accent': theme.accent, '--theme-accent-2': theme.accent2 } as CSSProperties;
}

/**
 * 互動版面（styles/summer.css）：浪花／花瓣背景、登機證倒數、打卡、工具箱、拍立得。
 * 2026-12-02 起全部家庭同行程都用，只係顏色同背景小動畫按 preset 唔同（data-play）。
 */
export const isSummer = (_theme?: { preset?: string }) => true;

export type SkyMotif = 'bubble' | 'petal' | 'leaf' | 'star' | 'spark';

const PLAY: Record<string, { motif: SkyMotif; moon?: boolean }> = {
  summer: { motif: 'bubble' }, ocean: { motif: 'bubble' }, lagoon: { motif: 'bubble' },
  mango: { motif: 'spark' }, chili: { motif: 'spark' },
  sakura: { motif: 'petal' }, matcha: { motif: 'leaf' },
  night: { motif: 'star', moon: true }, grape: { motif: 'star', moon: true },
};

/** 對應 summer.css 的 [data-play]；自訂顏色（冇 preset）用 custom，直接食 accent／accent2。 */
export function playVariant(theme: ThemeColors) {
  const key = theme.preset && PLAY[theme.preset] ? theme.preset : 'custom';
  return { key, ...(PLAY[key] ?? { motif: 'bubble' as SkyMotif }) };
}
