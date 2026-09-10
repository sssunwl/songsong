import type { User } from 'firebase/auth';
import { ArrowUpRight, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LeaveWindows } from '../components/calendar/LeaveWindows';
import { PersonalEventDialog } from '../components/calendar/PersonalEventDialog';
import { YearCalendar } from '../components/calendar/YearCalendar';
import { getFamily, subscribeAvailability, subscribePersonalEvents } from '../lib/db';
import {
  buildIndex, eachDay, fmtDay, loadHolidays,
  type HolidayDb, type HolidayIndex,
} from '../lib/holidays';
import { annotateWindows, type AnnotatedWindow } from '../lib/windowConflicts';
import { findWindows } from '../lib/holidays';
import type { AvailabilityEntry, PersonalEvent, TripMember } from '../types/trip';

const FAMILIES = [
  { id: 'sunlau', name: 'Sun & Lau Family', shortName: 'SLFT' },
  { id: 'mok', name: 'Mok Family', shortName: 'MokFT' },
];
const HOME_CODES = ['HK', 'TW'];

export function Home({ user, authReady }: { user: User | null; authReady: boolean }) {
  const [db, setDb] = useState<HolidayDb | null>(null);
  const [index, setIndex] = useState<HolidayIndex | null>(null);
  const [error, setError] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [hovered, setHovered] = useState<AnnotatedWindow | null>(null);
  const [availability, setAvailability] = useState<AvailabilityEntry[]>([]);
  const [members, setMembers] = useState<TripMember[]>([]);
  const [events, setEvents] = useState<PersonalEvent[]>([]);
  const [dialog, setDialog] = useState<{ event?: PersonalEvent; date?: string } | null>(null);

  useEffect(() => {
    loadHolidays()
      .then((data) => { setDb(data); setIndex(buildIndex(data)); })
      .catch((caught) => setError(caught instanceof Error ? caught.message : '假期資料載入失敗'));
  }, []);

  // 家人檔期取 sunlau（站長自己的家庭）——攻略要標「這段有誰不在」
  useEffect(() => {
    getFamily('sunlau').then((loaded) => setMembers(loaded.data?.members ?? [])).catch(() => setMembers([]));
    return subscribeAvailability('sunlau', setAvailability, () => setAvailability([]));
  }, []);

  useEffect(() => {
    if (!user) { setEvents([]); return; }
    return subscribePersonalEvents(user.uid, setEvents, () => setEvents([]));
  }, [user]);

  const years = useMemo(() => (db ? Object.keys(db.years).map(Number).sort() : []), [db]);

  const windows = useMemo(() => {
    if (!index) return [];
    const raw = findWindows(index, HOME_CODES, `${year}-01-01`, `${year}-12-31`);
    return annotateWindows(raw, availability, members, events);
  }, [index, year, availability, members, events]);

  const personalByDate = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const event of events) {
      for (const date of eachDay(event.from, event.to)) {
        map.set(date, [...(map.get(date) ?? []), event.title]);
      }
    }
    return map;
  }, [events]);

  if (error) return <main className="page page-narrow"><h1>爽爽</h1><p className="error-state">{error}</p></main>;
  if (!index || !db) return <main className="page"><p className="loading">正在載入假期資料…</p></main>;

  return (
    <main className="page">
      <header className="home-head">
        <div>
          <p className="eyebrow">Songsong</p>
          <h1>下次幾時去</h1>
          <p className="lede">港台假期攤在一張紙上，攻略算好，人不齊的自動往後排。</p>
        </div>
        <div className="year-switch" role="group" aria-label="年份">
          {years.map((y) => (
            <button type="button" key={y} className="chip" aria-pressed={y === year} onClick={() => setYear(y)}>{y}</button>
          ))}
        </div>
      </header>

      <div className="home-layout">
        <section aria-label={`${year} 年曆`}>
          <h2 className="section-title">{year} 年曆</h2>
          <YearCalendar
            year={year}
            codes={HOME_CODES}
            index={index}
            highlight={hovered ? { from: hovered.from, to: hovered.to } : null}
            personalByDate={user ? personalByDate : undefined}
            onSelectDay={user ? (date) => setDialog({ date }) : undefined}
          />
          <p className="calendar-legend">
            <span className="legend-swatch is-holiday" aria-hidden /> 港台公眾假期
            {user && <><span className="legend-swatch has-personal" aria-hidden /> 個人行程</>}
            <span className="legend-swatch is-highlight" aria-hidden /> 攻略區間
          </p>
        </section>

        <aside>
          <h2 className="section-title">請假攻略 · 港台都放到</h2>
          <LeaveWindows windows={windows} codes={HOME_CODES} onHover={setHovered} />
          <p className="field-hint">
            請假天數依港台各自的法定假期分開計算——同一段假期，兩邊要請的日數不一樣。
          </p>

          <h2 className="section-title">我的行程</h2>
          {!authReady && <p className="loading">…</p>}
          {authReady && !user && (
            <p className="empty-row">
              <Link to="/login">登入</Link>後才會顯示個人行程。上面的年曆與攻略是公開資料。
            </p>
          )}
          {authReady && user && (
            <>
              <button className="ghost-button" type="button" onClick={() => setDialog({})}>
                <Plus size={14} aria-hidden /> 加一筆
              </button>
              {events.length === 0
                ? <p className="empty-row">還沒有個人行程。點年曆上任何一天就能加。</p>
                : (
                  <ul className="link-list">
                    {events.map((event) => (
                      <li key={event.id}>
                        <button className="link-row" type="button" onClick={() => setDialog({ event })}>
                          <span>
                            <span className="row-title">{event.title}</span>
                            <span className="row-meta trip-code">{fmtDay(event.from)}{event.to !== event.from && `–${fmtDay(event.to)}`}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
            </>
          )}

          <h2 className="section-title">我的家庭</h2>
          <nav className="link-list" aria-label="家庭清單">
            {FAMILIES.map((family) => (
              <Link className="link-row" to={`/f/${family.id}`} key={family.id}>
                <span>
                  <span className="row-title">{family.name}</span>
                  <span className="row-meta trip-code">{family.shortName}</span>
                </span>
                <ArrowUpRight className="row-arrow" aria-hidden />
              </Link>
            ))}
          </nav>
        </aside>
      </div>

      {dialog && user && (
        <PersonalEventDialog
          uid={user.uid}
          event={dialog.event}
          defaultDate={dialog.date}
          onClose={() => setDialog(null)}
          onSaved={() => setDialog(null)}
        />
      )}
    </main>
  );
}
