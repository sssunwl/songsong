import { Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { saveFamilySettings } from '../lib/db';
import { familyTheme, type ThemeColors } from '../lib/theme';
import type { Family, TripMember } from '../types/trip';
import { ThemePicker } from './ThemePicker';

const AVATARS = ['🦁', '🐻', '🐯', '🐰', '🦊', '🐼', '🐵', '🐨', '🐮', '🐷', '🐸', '🐧', '👶', '🧑'];

export function FamilySettingsDialog({ family, onClose, onSaved }: {
  family: Family; onClose: () => void; onSaved: () => void;
}) {
  const [name, setName] = useState(family.name);
  const [shortName, setShortName] = useState(family.shortName);
  const [members, setMembers] = useState<TripMember[]>(family.members.map((m) => ({ ...m })));
  const [theme, setTheme] = useState<ThemeColors>(() => familyTheme(family.theme));
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  const patchMember = (id: string, patch: Partial<TripMember>) =>
    setMembers((current) => current.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  function addMember() {
    const id = `m${Date.now().toString(36)}`;
    setMembers((current) => [...current, { id, name: '', avatar: AVATARS[current.length % AVATARS.length] }]);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = members.filter((m) => m.name.trim());
    if (!name.trim()) { setError('家庭名稱不能空白。'); return; }
    setWorking(true); setError('');
    try {
      await saveFamilySettings(family.id, {
        name: name.trim(),
        shortName: shortName.trim(),
        members: cleaned.map((m) => ({ ...m, name: m.name.trim() })),
        theme: {
          ...family.theme,
          accent: theme.accent,
          accent2: theme.accent2,
          ...(theme.preset ? { preset: theme.preset } : {}),
        },
      });
      onSaved(); onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '存不進去，請稍後再試。');
      setWorking(false);
    }
  }

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={onClose}>
      <form className="editor-dialog" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="dialog-head">
          <h2>家庭設定</h2>
          <button className="sheet-close" type="button" onClick={onClose} aria-label="關閉"><X aria-hidden /></button>
        </div>

        <div className="field-row">
          <label className="field"><span>家庭名稱</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
          </label>
          <label className="field"><span>代號</span>
            <input value={shortName} onChange={(e) => setShortName(e.target.value)} maxLength={12} placeholder="SLFT" />
          </label>
        </div>

        <div className="editor-field">
          <span>家庭頁主題色</span>
          <ThemePicker value={theme.preset} onChange={(next) => { if (next) setTheme(next); }} />
        </div>

        <div className="section-head">
          <h3>成員</h3>
          <button className="ghost-button" type="button" onClick={addMember}><Plus size={14} aria-hidden /> 加一位</button>
        </div>
        <p className="field-hint">這是家庭的成員池。每趟行程可以再從這裡挑誰參加。名稱留白的會被移除。</p>

        <div className="member-editor-list">
          {members.map((member) => (
            <div className="member-editor-row" key={member.id}>
              <select className="member-avatar-select" value={member.avatar}
                onChange={(e) => patchMember(member.id, { avatar: e.target.value })} aria-label="頭像">
                {AVATARS.concat(AVATARS.includes(member.avatar) ? [] : [member.avatar]).map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
              <input className="member-name-input" value={member.name} placeholder="名字"
                onChange={(e) => patchMember(member.id, { name: e.target.value })} />
              <input className="member-role-input" value={member.defaultRole ?? ''} placeholder="角色（可留白）"
                onChange={(e) => patchMember(member.id, { defaultRole: e.target.value })} />
              <button className="icon-button" type="button" aria-label={`移除 ${member.name || '這位成員'}`}
                onClick={() => setMembers((c) => c.filter((m) => m.id !== member.id))}>
                <Trash2 size={14} aria-hidden />
              </button>
            </div>
          ))}
        </div>

        {error && <p className="error-state">{error}</p>}
        <div className="dialog-actions">
          <button className="ghost-button" type="button" onClick={onClose}>取消</button>
          <button className="primary-button" type="submit" disabled={working}>{working ? '儲存中…' : '儲存'}</button>
        </div>
      </form>
    </div>
  );
}
