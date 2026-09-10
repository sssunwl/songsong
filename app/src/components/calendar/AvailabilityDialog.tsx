import { X } from 'lucide-react';
import { useState } from 'react';
import { saveAvailability } from '../../lib/db';
import type { AvailabilityEntry, TripMember } from '../../types/trip';

const KINDS: { value: AvailabilityEntry['kind']; label: string; hint: string }[] = [
  { value: 'trip', label: '去旅行', hint: '人不在，排行程時要避開' },
  { value: 'busy', label: '有事', hint: '請不到假、開學、工作' },
  { value: 'free', label: '特別得閒', hint: '反向標記，不會擋窗口' },
];

export function AvailabilityDialog({ familyId, members, entry, uid, onClose, onSaved }: {
  familyId: string;
  members: TripMember[];
  entry?: AvailabilityEntry | null;
  uid: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    memberIds: entry?.memberIds ?? [],
    from: entry?.from ?? '',
    to: entry?.to ?? '',
    kind: entry?.kind ?? ('trip' as AvailabilityEntry['kind']),
    label: entry?.label ?? '',
    note: entry?.note ?? '',
  });
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const patch = (next: Partial<typeof form>) => setForm((current) => ({ ...current, ...next }));

  function toggleMember(id: string) {
    patch({ memberIds: form.memberIds.includes(id) ? form.memberIds.filter((m) => m !== id) : [...form.memberIds, id] });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.memberIds.length) { setError('至少要選一位家人。'); return; }
    if (form.to < form.from) { setError('結束日期不可早於開始日期。'); return; }
    setWorking(true); setError('');
    try {
      await saveAvailability(familyId, { ...form, id: entry?.id, createdBy: uid });
      onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '存不進去，請稍後再試。');
      setWorking(false);
    }
  }

  return (
    <div className="dialog-backdrop" role="presentation" onClick={onClose}>
      <form className="editor-dialog editor-dialog-small" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="dialog-head">
          <h2>{entry ? '改檔期' : '登記檔期'}</h2>
          <button className="sheet-close" type="button" onClick={onClose} aria-label="關閉"><X aria-hidden /></button>
        </div>

        <fieldset className="editor-field">
          <legend>誰</legend>
          <div className="chip-row">
            {members.map((member) => (
              <button
                type="button"
                key={member.id}
                className="chip"
                aria-pressed={form.memberIds.includes(member.id)}
                onClick={() => toggleMember(member.id)}
              >
                {member.avatar} {member.name}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="field-row">
          <label className="field"><span>從</span>
            <input type="date" value={form.from} onChange={(e) => patch({ from: e.target.value, to: form.to || e.target.value })} required />
          </label>
          <label className="field"><span>到</span>
            <input type="date" value={form.to} onChange={(e) => patch({ to: e.target.value })} required />
          </label>
        </div>

        <fieldset className="editor-field">
          <legend>狀態</legend>
          <div className="chip-row">
            {KINDS.map((kind) => (
              <button type="button" key={kind.value} className="chip" aria-pressed={form.kind === kind.value}
                onClick={() => patch({ kind: kind.value })} title={kind.hint}>
                {kind.label}
              </button>
            ))}
          </div>
          <p className="field-hint">{KINDS.find((k) => k.value === form.kind)?.hint}</p>
        </fieldset>

        <label className="field"><span>說明</span>
          <input value={form.label} onChange={(e) => patch({ label: e.target.value })} placeholder="沖繩 · 自己先去" maxLength={200} required />
        </label>
        <label className="field"><span>備註（可留白）</span>
          <input value={form.note} onChange={(e) => patch({ note: e.target.value })} maxLength={200} />
        </label>

        {error && <p className="error-state">{error}</p>}
        <div className="dialog-actions">
          <button className="ghost-button" type="button" onClick={onClose}>取消</button>
          <button className="primary-button" type="submit" disabled={working}>{working ? '儲存中…' : '儲存'}</button>
        </div>
      </form>
    </div>
  );
}
