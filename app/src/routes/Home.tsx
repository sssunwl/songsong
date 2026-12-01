import type { User } from 'firebase/auth';
import { ArrowUpRight, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LeaveWindows } from '../components/calendar/LeaveWindows';
import { MonthsStrip } from '../components/calendar/MonthsStrip';
import { PersonalEventDialog } from '../components/calendar/PersonalEventDialog';
import { getFamily, getFamilyTrips, subscribeAvailability, subscribePersonalEvents } from '../lib/db';
import {
  buildIndex, eachDay, findWindowsTiered, fmtFull, iso, loadHolidays,
  type HolidayDb, type HolidayIndex,
} from '../lib/holidays';
import { buildSchoolLayer, loadSchools, type SchoolDb } from '../lib/schools';
import { familyTheme, themeStyle } from '../lib/theme';
import { annotateWindows, type AnnotatedWindow } from '../lib/windowConflicts';
import type { AvailabilityEntry, Family, PersonalEvent } from '../types/trip';
import type { TripSummary } from '../types/legacy';

const FAMILIES = [
  { id: 'sunlau', name: '99豬仔團', shortName: 'SLFT' },
  { id: 'mok', name: 'Mok Family', shortName: 'MokFT' },
  { id: 'bbpig', name: '爆爆豬B', shortName: 'BBPIG' },
];
const MONTHS_SHOWN = 4;
const YEARS_AHEAD = 3;

export function Home({ user, authReady }: { user: User | null; authReady: boolean }) {
  const [db, setDb] = useState<HolidayDb | null>(null);
  const [index, setIndex] = useState<HolidayIndex | null>(null);
  const [error, setError] = useState('');
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { year: d.getUTCFullYear(), month: d.getUTCMonth() }; });
  const [homeCodes, setHomeCodes] = useState<string[]>(['HK', 'TW']);
  const [destCodes, setDestCodes] = useState<string[]>([]);
  const [hovered, setHovered] = useState<AnnotatedWindow | null>(null);
  const [availability, setAvailability] = useState<AvailabilityEntry[]>([]);
  const [families, setFamilies] = useState<Record<string, Family | null>>({});
  const [tripsByFamily, setTripsByFamily] = useState<Record<string, TripSummary[]>>({});
  const [schoolDb, setSchoolDb] = useState<SchoolDb | null>(null);
  const [showSchool, setShowSchool] = useState(true);
  const [events, setEvents] = useState<PersonalEvent[]>([]);
  const [dialog, setDialog] = useState<{ event?: PersonalEvent; date?: string } | null>(null);

  useEffect(() => {
    loadHolidays().then((data) => { setDb(data); setIndex(buildIndex(data)); })
      .catch((caught) => setError(caught instanceof Error ? caught.message : '假期資料載入失敗'));
  }, []);

  useEffect(() => {
    Promise.all(FAMILIES.map((f) => getFamily(f.id).then((r) => [f.id, r.data] as const).catch(() => [f.id, null] as const)))
      .then((entries) => setFamilies(Object.fromEntries(entries)));
    Promise.all(FAMILIES.map((f) => getFamilyTrips(f.id).then((r) => [f.id, r.data] as const).catch(() => [f.id, [] as TripSummary[]] as const)))
      .then((entries) => setTripsByFamily(Object.fromEntries(entries)));
    // 學校假期是附加資訊，載不到就不顯示那個開關，不擋整頁
    loadSchools().then(setSchoolDb).catch(() => setSchoolDb(null));
    return subscribeAvailability('sunlau', setAvailability, () => setAvailability([]));
  }, []);

  useEffect(() => {
    if (!user) { setEvents([]); return; }
    return subscribePersonalEvents(user.uid, setEvents, () => setEvents([]));
  }, [user]);

  const members = families.sunlau?.members ?? [];
  const trips = useMemo(() => Object.values(tripsByFamily).flat(), [tripsByFamily]);

  const schoolLayer = useMemo(() => {
    if (!schoolDb) return null;
    const membersByFamily = Object.fromEntries(Object.entries(families).map(([id, family]) => [id, family?.members ?? []]));
    return buildSchoolLayer(schoolDb, membersByFamily);
  }, [schoolDb, families]);
  const hasSchools = Boolean(schoolLayer?.schools.length);
  const activeSchool = showSchool && hasSchools ? schoolLayer : null;

  // 資料涵蓋的年份 → 攻略搜尋範圍。往前保留（有過去的旅行記錄），往後三年。
  const range = useMemo(() => {
    if (!db) return null;
    const years = Object.keys(db.years).map(Number).sort();
    const thisYear = new Date().getUTCFullYear();
    return {
      first: Math.min(years[0] ?? thisYear, thisYear - 1),
      last: Math.max(years[years.length - 1] ?? thisYear, thisYear + YEARS_AHEAD),
    };
  }, [db]);

  const windows = useMemo(() => {
    if (!index || !range) return [];
    const raw = findWindowsTiered(index, homeCodes, `${range.first}-01-01`, `${range.last}-12-31`);
    return annotateWindows(raw, availability, members, events);
  }, [index, range, homeCodes, availability, members, events]);

  // 只顯示目前視窗前後的窗口，不然一次列三年會爆
  const visibleWindows = useMemo(() => {
    const from = iso(new Date(Date.UTC(cursor.year, cursor.month, 1)));
    const to = iso(new Date(Date.UTC(cursor.year, cursor.month + MONTHS_SHOWN, 0)));
    return windows.filter((w) => !(w.to < from || w.from > to));
  }, [windows, cursor]);

  const leaveDates = useMemo(() => {
    const map = new Map<string, string[]>();
    if (!hovered) return map;
    for (const code of homeCodes) {
      for (const date of hovered.leave[code]?.dates ?? []) {
        map.set(date, [...(map.get(date) ?? []), code]);
      }
    }
    return map;
  }, [hovered, homeCodes]);

  const personalByDate = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const event of events) {
      for (const date of eachDay(event.from, event.to)) map.set(date, [...(map.get(date) ?? []), event.title]);
    }
    return map;
  }, [events]);

  const shift = (months: number) => setCursor((c) => {
    const d = new Date(Date.UTC(c.year, c.month + months, 1));
    if (range) {
      if (d.getUTCFullYear() < range.first) return c;
      if (d.getUTCFullYear() > range.last) return c;
    }
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
  });

  const toggle = (list: string[], set: (next: string[]) => void, code: string) =>
    set(list.includes(code) ? list.filter((c) => c !== code) : [...list, code]);

  if (error) return <main className="page page-narrow"><h1>爽爽</h1><p className="error-state">{error}</p></main>;
  if (!index || !db || !range) return <main className="page"><p className="loading">正在載入假期資料…</p></main>;

  const endLabel = new Date(Date.UTC(cursor.year, cursor.month + MONTHS_SHOWN - 1, 1));

  return (
    <main className="page">
      <header className="home-head">
        <div>
          <p className="eyebrow">Songsong</p>
          <h1>下次幾時去</h1>
          <p className="lede">港台假期攤在同一張紙上，攻略算好，人不齊的自動往後排。</p>
        </div>
      </header>

      <section className="panel" aria-label="假期年曆">
        <div className="panel-head">
          <h2>年曆</h2>
          <div className="month-nav">
            <button className="icon-button" type="button" aria-label="往前四個月" onClick={() => shift(-MONTHS_SHOWN)}>
              <ChevronLeft size={16} aria-hidden />
            </button>
            <span className="trip-code">
              {cursor.year}/{cursor.month + 1} – {endLabel.getUTCFullYear()}/{endLabel.getUTCMonth() + 1}
            </span>
            <button className="icon-button" type="button" aria-label="往後四個月" onClick={() => shift(MONTHS_SHOWN)}>
              <ChevronRight size={16} aria-hidden />
            </button>
            <button className="ghost-button" type="button" onClick={() => { const d = new Date(); setCursor({ year: d.getUTCFullYear(), month: d.getUTCMonth() }); }}>
              回到本月
            </button>
          </div>
        </div>

        <div className="country-picker">
          <div className="country-group">
            <span className="country-label">家人所在地</span>
            <div className="chip-row">
              {db.countries.map((c) => (
                <button type="button" key={c.code} className="chip chip-home" aria-pressed={homeCodes.includes(c.code)}
                  style={{ '--chip-color': `var(--hol-${c.code.toLowerCase()}, var(--accent))` } as React.CSSProperties}
                  onClick={() => toggle(homeCodes, setHomeCodes, c.code)}>
                  {c.flag} {c.name}
                </button>
              ))}
            </div>
          </div>
          <div className="country-group">
            <span className="country-label">想去的地方<span className="country-hint">（看當地是否也在放假）</span></span>
            <div className="chip-row">
              {db.countries.filter((c) => !homeCodes.includes(c.code)).map((c) => (
                <button type="button" key={c.code} className="chip" aria-pressed={destCodes.includes(c.code)}
                  onClick={() => toggle(destCodes, setDestCodes, c.code)}>
                  {c.flag} {c.name}
                </button>
              ))}
            </div>
          </div>
          {hasSchools && schoolLayer && (
            <div className="country-group">
              <span className="country-label">
                學校假期
                <span className="country-hint">
                  （{schoolLayer.schools.map(({ school, people }) => `${school.shortName}：${people.map((p) => p.name).join('、')}`).join('；')}）
                </span>
              </span>
              <div className="chip-row">
                <button type="button" className="chip chip-home" aria-pressed={showSchool}
                  style={{ '--chip-color': 'var(--school)' } as React.CSSProperties}
                  onClick={() => setShowSchool((v) => !v)}>
                  🏫 香港學校假期
                </button>
              </div>
            </div>
          )}
        </div>

        <MonthsStrip
          startYear={cursor.year}
          startMonth={cursor.month}
          count={MONTHS_SHOWN}
          codes={homeCodes}
          countries={db.countries}
          index={index}
          highlight={hovered ? { from: hovered.from, to: hovered.to } : null}
          leaveDates={leaveDates}
          tripRanges={trips.map((t) => ({ from: t.meta.startDate, to: t.meta.endDate, title: t.meta.title }))}
          personalByDate={user ? personalByDate : undefined}
          schoolByDate={activeSchool?.byDate}
          onSelectDay={user ? (date) => setDialog({ date }) : undefined}
        />

        <p className="calendar-legend">
          <span className="legend-swatch is-holiday" aria-hidden /> 公眾假期
          <span className="legend-swatch is-leave" aria-hidden /> 要請假的日子
          <span className="legend-swatch is-highlight" aria-hidden /> 攻略區間
          <span className="legend-swatch is-trip" aria-hidden /> 已排的行程
          {activeSchool && <><span className="legend-swatch is-school" aria-hidden /> 學校假期</>}
          {user && <><span className="legend-swatch has-personal" aria-hidden /> 我的行程</>}
        </p>
      </section>

      <section className="panel" aria-label="請假攻略">
        <div className="panel-head">
          <h2>請假攻略</h2>
          <span className="panel-hint">
            以「{homeCodes.map((c) => db.countries.find((x) => x.code === c)?.name).filter(Boolean).join(' + ')}」都能休假為條件，每人請假上限 5 天。滑過任一條會在年曆上高亮。
          </span>
        </div>
        <LeaveWindows
          windows={visibleWindows}
          homeCodes={homeCodes}
          destCodes={destCodes}
          index={index}
          countries={db.countries}
          onHover={setHovered}
          schoolLayer={activeSchool}
        />
      </section>

      <div className="home-columns">
        <section className="panel" aria-label="我的家庭">
          <div className="panel-head"><h2>我的家庭</h2></div>
          <div className="card-grid">
            {FAMILIES.map((entry) => {
              const family = families[entry.id];
              const count = tripsByFamily[entry.id]?.length ?? 0;
              return (
                <Link className="family-card themed" style={themeStyle(familyTheme(family?.theme))} to={`/f/${entry.id}`} key={entry.id}>
                  <span className="family-card-avatars" aria-hidden>
                    {(family?.members ?? []).slice(0, 7).map((m) => <i key={m.id}>{m.avatar}</i>)}
                  </span>
                  <span className="block-card-title">{family?.name ?? entry.name}</span>
                  <span className="block-card-meta trip-code">
                    {family?.shortName ?? entry.shortName}{family ? ` · ${family.members.length} 位家人` : ''}
                  </span>
                  <span className="block-card-foot">
                    {count > 0 ? `${count} 趟行程` : '查看行程'}
                    <ArrowUpRight size={15} aria-hidden />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="panel" aria-label="我的行程">
          <div className="panel-head">
            <h2>我的行程</h2>
            {authReady && user && (
              <button className="ghost-button" type="button" onClick={() => setDialog({})}>
                <Plus size={14} aria-hidden /> 加一筆
              </button>
            )}
          </div>
          {!authReady && <p className="loading">…</p>}
          {authReady && !user && (
            <p className="empty-row"><Link to="/login">登入</Link>後才會顯示個人行程。年曆與攻略是公開資料。</p>
          )}
          {authReady && user && (events.length === 0
            ? <p className="empty-row">還沒有個人行程。點年曆上任何一天就能加。</p>
            : (
              <ul className="row-list">
                {events.map((event) => (
                  <li key={event.id}>
                    <button className="row-button" type="button" onClick={() => setDialog({ event })}>
                      <span className="row-title">{event.title}</span>
                      <span className="row-meta trip-code">
                        {fmtFull(event.from)}{event.to !== event.from && ` – ${fmtFull(event.to)}`}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ))}
        </section>
      </div>

      {dialog && user && (
        <PersonalEventDialog uid={user.uid} event={dialog.event} defaultDate={dialog.date}
          onClose={() => setDialog(null)} onSaved={() => setDialog(null)} />
      )}
    </main>
  );
}
