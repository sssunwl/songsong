import { describe, expect, it } from 'vitest';
import { THEME_PRESETS, countryFlag, familyTheme, tripTheme } from '../src/lib/theme';

describe('tripTheme', () => {
  it('沒設主題時依目的地配色（沿用舊站釜山藍、芭堤雅橘）', () => {
    expect(tripTheme({ country: '韓國', city: '釜山' }).preset).toBe('ocean');
    expect(tripTheme({ country: '泰國', city: '曼谷' }).preset).toBe('mango');
    expect(tripTheme({ country: '台灣', city: '台北' }).preset).toBe('matcha');
  });

  it('領隊選的主題優先於目的地', () => {
    expect(tripTheme({ country: '韓國', theme: { preset: 'grape', accent: '#7A55B8', accent2: '#E08BC8' } }).preset).toBe('grape');
  });

  it('認不出的目的地也有固定顏色，同一趟每次一樣', () => {
    const first = tripTheme({ country: '冰島', title: '冰島極光' });
    expect(tripTheme({ country: '冰島', title: '冰島極光' })).toEqual(first);
    expect(THEME_PRESETS.map((t) => t.preset)).toContain(first.preset);
  });
});

describe('familyTheme', () => {
  it('舊家庭資料只有 accent 沒有 accent2 也不會壞', () => {
    expect(familyTheme({ accent: '#0B6E63', bg: '#E8ECEB' })).toMatchObject({ accent: '#0B6E63', accent2: '#0B6E63' });
    expect(familyTheme(undefined).preset).toBe('lagoon');
  });
});

describe('countryFlag', () => {
  it('認得的國家給國旗，其他給飛機', () => {
    expect(countryFlag('台灣')).toBe('🇹🇼');
    expect(countryFlag('冰島')).toBe('✈️');
  });
});
