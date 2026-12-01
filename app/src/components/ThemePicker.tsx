import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { THEME_PRESETS, type ThemeColors } from '../lib/theme';

/** 家庭設定與行程編輯器共用的主題色選擇。onChange(null) = 回到自動配色 */
export function ThemePicker({ value, onChange, autoLabel, disabled }: {
  value?: string;
  onChange: (theme: ThemeColors | null) => void;
  /** 有傳才出現「自動」選項（行程依目的地配色） */
  autoLabel?: string;
  disabled?: boolean;
}) {
  const selected = THEME_PRESETS.find((t) => t.preset === value);
  return (
    <div className="theme-picker">
      <div className="theme-swatches" role="radiogroup" aria-label="主題色">
        {autoLabel && (
          <button type="button" role="radio" aria-checked={!value} className="theme-swatch is-auto"
            disabled={disabled} onClick={() => onChange(null)} title={autoLabel}>
            自動
          </button>
        )}
        {THEME_PRESETS.map((theme) => (
          <button
            key={theme.preset}
            type="button"
            role="radio"
            aria-checked={value === theme.preset}
            aria-label={theme.name}
            title={theme.name}
            className="theme-swatch"
            style={{ '--sw-a': theme.accent, '--sw-b': theme.accent2 } as CSSProperties}
            disabled={disabled}
            onClick={() => onChange({ preset: theme.preset, accent: theme.accent, accent2: theme.accent2 })}
          >
            {value === theme.preset && <Check size={14} aria-hidden />}
          </button>
        ))}
      </div>
      <span className="theme-picker-name">{selected ? selected.name : autoLabel ?? ''}</span>
    </div>
  );
}
