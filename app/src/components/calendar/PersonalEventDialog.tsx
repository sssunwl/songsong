import { X } from 'lucide-react';
import { useState } from 'react';
import { deletePersonalEvent, savePersonalEvent } from '../../lib/db';
import type { PersonalEvent, PersonalEventKind } from '../../types/trip';

const KINDS: { value: PersonalEventKind; label: string; hint: string }[] = [
  { value: 'work', label: '工作', hint: '會擋住請假攻略的窗口' },
  { value: 'block', label: '不要排', hint: '會擋住請假攻略的窗口' },
  { value: 'personal', label: '私事', hint: '只標示，不擋窗口' },
  { value: 'travel', label: '旅行', hint: '只標示，不擋窗口' },
];

export function PersonalEventDialog({ uid, event, defaultDate, onClose, onSaved }: {
  uid: string;
  event?: PersonalEvent | null;
  defaultDate?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    title: event?.title ?? '',
    from: event?.from ?? defaultDate ?? '',
    to: event?.to ?? defaultDate ?? '',
    allDay: event?.allDay ?? true,
    startTime: event?.startTime ?? '',
    endTime: event?.endTime ?? '',
    kind: event?.kind ?? ('work' as PersonalEventKind),
    note: event?.note ?? '',
  });
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const patch = (next: Partial<typeof form>) => setForm((current) => ({ ...current, ...next }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.to < form.from) { setError('結束日期不可早於開始日期。'); return; }
    setWorking(true); setError('');
    try {
      await savePersonalEvent(uid, {
        title: form.title, from: form.from, to: form.to, allDay: form.allDay,
        startTime: form.allDay ? undefined : form.startTime || undefined,
        endTime: form.allDay ? undefined : form.endTime || undefined,
        kind: form.kind, note: form.note || undefined, id: event?.id,
      });
      onSaved(); onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '存不進去，請稍後再試。');
      setWorking(false);
    }
  }

  async function remove() {
    if (!event) return;
    setWorking(true);
    try { await deletePersonalEvent(uid, event.id); onSaved(); onClose(); }
    catch { setError('刪不掉，請稍後再試。'); setWorking(false); }
  }

  return (
    <div className="dialog-backdrop" role="presentation" onClick={onClose}>
      <form className="editor-dialog editor-dialog-small" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="dialog-head">
          <h2>{event ? '改個人行程' : '加個人行程'}</h2>
          <button className="sheet-close" type="button" onClick={onClose} aria-label="關閉"><X aria-hidden /></button>
        </div>

        <label className="field"><span>標題</span>
          <input value={form.title} onChange={(e) => patch({ title: e.target.value })} maxLength={200} required autoFocus />
        </label>

        <div className="field-row">
          <label className="field"><span>從</span>
            <input type="date" value={form.from} onChange={(e) => patch({ from: e.target.value, to: form.to || e.target.value })} required />
          </label>
          <label className="field"><span>到</span>
            <input type="date" value={form.to} onChange={(e) => patch({ to: e.target.value })} required />
          </label>
        </div>

        <label className="field field-inline">
          <input type="checkbox" checked={form.allDay} onChange={(e) => patch({ allDay: e.target.checked })} />
          <span>整天</span>
        </label>
        {!form.allDay && (
          <div className="field-row">
            <label className="field"><span>開始</span>
              <input type="time" value={form.startTime} onChange={(e) => patch({ startTime: e.target.value })} />
            </label>
            <label className="field"><span>結束</span>
              <input type="time" value={form.endTime} onChange={(e) => patch({ endTime: e.target.value })} />
            </label>
          </div>
        )}

        <fieldset className="editor-field">
          <legend>類型</legend>
          <div className="chip-row">
            {KINDS.map((kind) => (
              <button type="button" key={kind.value} className="chip" aria-pressed={form.kind === kind.value}
                onClick={() => patch({ kind: kind.value })} title={kind.hint}>{kind.label}</button>
            ))}
          </div>
          <p className="field-hint">{KINDS.find((k) => k.value === form.kind)?.hint}</p>
        </fieldset>

        {error && <p className="error-state">{error}</p>}
        <div className="dialog-actions">
          {event && <button className="ghost-button danger-text" type="button" onClick={remove} disabled={working}>刪除</button>}
          <button className="ghost-button" type="button" onClick={onClose}>取消</button>
          <button className="primary-button" type="submit" disabled={working}>{working ? '儲存中…' : '儲存'}</button>
        </div>
      </form>
    </div>
  );
}
