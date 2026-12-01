import type { User } from 'firebase/auth';
import {
  ChevronDown, ChevronLeft, ChevronRight,
  Plus, Settings, Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AvailabilityDialog } from '../components/calendar/AvailabilityDialog';
import { MonthsStrip } from '../components/calendar/MonthsStrip';
import { CreateTripDialog } from '../components/CreateTripDialog';
import { FamilySettingsDialog } from '../components/FamilySettingsDialog';
import {
  deleteAvailability, friendlyDataError, getFamily, getFamilyTrips,
  setHolidayCountries, subscribeAvailability, type DataSource,
} from '../lib/db';
import { buildIndex, fmtFull, loadHolidays, type HolidayDb, type HolidayIndex } from '../lib/holidays';
import { buildSchoolLayer, loadSchools, type SchoolDb } from '../lib/schools';
import { countryFlag, familyTheme, isSummer, playVariant, themeStyle, tripTheme } from '../lib/theme';
import { BoardingPass } from '../components/summer/BoardingPass';
import { PhotoWall, type Memory } from '../components/summer/PhotoWall';
import { SummerSky } from '../components/summer/SummerSky';
import { localIsoDate, tripCountdown } from '../lib/tripDates';
import type { AvailabilityEntry, Family as FamilyData } from '../types/trip';
import type { TripSummary } from '../types/legacy';

const STATUS_GROUPS = [
  { status: 'live', label: '進行中' },
  { status: 'upcoming', label: '即將出發' },
  { status: 'draft', label: '草稿' },
  { status: 'past', label: '回憶錄' },
] as const;
const MONTHS_SHOWN = 4;

// 家庭相簿：相片放 public/family/（已 gitignore，repo 是公開的，相片不進版控）
const FAMILY_MEMORIES: Record<string, Memory[]> = {
  mok: [
    { src: '/family/mok-0.jpg', caption: '北海道・落雪都要扮靚 ❄️' },
    { src: '/family/mok-1.jpg', caption: '機場集合，全員到齊！' },
    { src: '/family/mok-2.jpg', caption: '湯咖哩，一人一碗' },
    { src: '/family/mok-3.jpg', caption: '大熊仔都要入鏡' },
    { src: '/family/mok-4.jpg', caption: '食飽先有力行' },
  ],
};

export function Family({ user, authReady }: { user: User | null; authReady: boolean }) {
  const { family: familyId = '' } = useParams();
  const navigate = useNavigate();
  const [family, setFamily] = useState<FamilyData | null>();
  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [source, setSource] = useState<DataSource>('firestore');
  const [error, setError] = useState('');
  const [loadKey, setLoadKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [holidayDb, setHolidayDb] = useState<HolidayDb | null>(null);
  const [index, setIndex] = useState<HolidayIndex | null>(null);
  const [schoolDb, setSchoolDb] = useState<SchoolDb | null>(null);
  const [showSchool, setShowSchool] = useState(true);
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { year: d.getUTCFullYear(), month: d.getUTCMonth() }; });
  const [availability, setAvailability] = useState<AvailabilityEntry[]>([]);
  const [codes, setCodes] = useState<string[]>([]);
  const [availabilityDialog, setAvailabilityDialog] = useState<{ entry?: AvailabilityEntry } | null>(null);

  useEffect(() => {
    let active = true;
    setFamily(undefined); setError('');
    Promise.all([getFamily(familyId), getFamilyTrips(familyId)])
      .then(([nextFamily, nextTrips]) => {
        if (!active) return;
        setFamily(nextFamily.data);
        setTrips(nextTrips.data.sort((a, b) => a.meta.startDate.localeCompare(b.meta.startDate)));
        setSource(nextFamily.source === 'local' || nextTrips.source === 'local' ? 'local' : 'firestore');
      })
      .catch((caught) => { if (active) { setError(friendlyDataError(caught)); setFamily(null); } });
    return () => { active = false; };
  }, [familyId, loadKey]);

  useEffect(() => { loadHolidays().then((d) => { setHolidayDb(d); setIndex(buildIndex(d)); }).catch(() => setIndex(null)); }, []);
  useEffect(() => { loadSchools().then(setSchoolDb).catch(() => setSchoolDb(null)); }, []);
  useEffect(() => subscribeAvailability(familyId, setAvailability, () => setAvailability([])), [familyId]);
  useEffect(() => { if (family) setCodes(family.holidayCountries ?? ['HK']); }, [family]);

  const tripRanges = useMemo(
    () => trips.map((t) => ({ from: t.meta.startDate, to: t.meta.endDate, title: t.meta.title })),
    [trips],
  );
  const schoolLayer = useMemo(
    () => (schoolDb && family ? buildSchoolLayer(schoolDb, { [familyId]: family.members }) : null),
    [schoolDb, family, familyId],
  );

  const shift = (months: number) => setCursor((c) => {
    const d = new Date(Date.UTC(c.year, c.month + months, 1));
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
  });

  if (family === undefined) return <main className="page"><p className="loading">正在載入家庭資料…</p></main>;
  if (family === null) {
    return (
      <main className="page page-narrow">
        <h1>載入失敗</h1>
        {error && <p className="error-state">{error}</p>}
        <button className="primary-button" type="button" onClick={() => setLoadKey((k) => k + 1)}>重試</button>
      </main>
    );
  }

  const canEdit = Boolean(authReady && user && family.leaders.includes(user.uid) && source === 'firestore');
  const endLabel = new Date(Date.UTC(cursor.year, cursor.month + MONTHS_SHOWN - 1, 1));
  const today = localIsoDate();
  const nextTrip = trips.filter((t) => t.meta.endDate >= today).sort((a, b) => a.meta.startDate.localeCompare(b.meta.startDate))[0];
  const hasSchools = Boolean(schoolLayer?.schools.length);
  const activeSchool = showSchool && hasSchools ? schoolLayer : null;

  const theme = familyTheme(family.theme);
  const summer = isSummer(theme);
  const play = playVariant(theme);
  const memories = FAMILY_MEMORIES[familyId];

  return (
    <main className={`page family-page themed${summer ? ' is-summer' : ''}`} data-play={play.key} style={themeStyle(theme)}>
      {source === 'local' && <div className="dev-banner" role="status">開發模式：正在使用本機遷移資料，不是線上資料</div>}
      <nav className="family-nav" aria-label="家庭導覽">
        <a href="#family-trips">我哋嘅旅行</a><a href="#family-calendar">夾個好日子</a><a href="#family-members">一家人</a>
      </nav>

      <header className="family-hero">
        {summer && <SummerSky motif={play.motif} moon={play.moon} />}
        <div className="family-hero-copy">
          <p className="family-hero-code trip-code">{family.shortName} · OUR HAPPY LITTLE JOURNEYS</p>
          <h1>{family.name}</h1>
          <p className="family-tagline">{familyId === 'sunlau' ? '一齊出發，食好啲，笑多啲。' : '一家人，慢慢遊，開心就夠。'}</p>
          <p className="family-hero-stats">
            {trips.length} 趟行程 · {family.members.length} 位家人
            {nextTrip && <> · 下一趟 <b>{nextTrip.meta.title}</b>（{tripCountdown(nextTrip.meta, today).text}）</>}
          </p>
          {family.members.length > 0 && (
            <ul className="family-hero-avatars" aria-label="家庭成員">
              {family.members.map((m, i) => (
                <li key={m.id} style={{ '--i': i } as CSSProperties} title={[m.name, m.englishName].filter(Boolean).join(' · ')}>
                  <span aria-hidden>{m.avatar}</span>
                  <small>{m.name}</small>
                </li>
              ))}
            </ul>
          )}
        </div>
        {summer && memories ? <PhotoWall photos={memories} title="我哋去過嘅地方" /> : <div className="family-postcard" aria-label="家庭旅行回憶">
          {familyId === 'sunlau' ? <><img src="/family/sunlau-0.jpg" alt="家庭相簿：芭堤雅旅行大合照" fetchPriority="high" /><span>一齊去過嘅地方，都係好地方。</span><a className="photo-stamp" href="https://photos.app.goo.gl/jQoBiWFPsgr7chNe6" target="_blank" rel="noreferrer">PATTAYA · 2026<br />打開家庭相簿 ↗</a></> : <><div className="mok-postcard-art" aria-hidden><span>GO<br />TOGETHER.</span><svg viewBox="0 0 200 100"><path d="M0 60Q40 20 80 60T160 60T240 60M0 80Q40 40 80 80T160 80T240 80" fill="none" stroke="currentColor" strokeWidth="3"/><circle cx="150" cy="22" r="16" fill="currentColor"/></svg></div><span>下一站，繼續製造回憶。</span></>}
        </div>}
        {canEdit && (
          <div className="header-buttons">
            <button className="hero-button" type="button" onClick={() => setSettingsOpen(true)}>
              <Settings size={14} aria-hidden /> 家庭設定
            </button>
            <button className="hero-button is-solid" type="button" onClick={() => setCreateOpen(true)}>
              <Plus size={15} aria-hidden /> 開新行程
            </button>
          </div>
        )}
      </header>

      <section id="family-trips" className="panel" aria-label="行程">
        <div className="panel-head"><h2>行程</h2><span className="panel-hint">{trips.length} 趟</span></div>
        {summer && nextTrip?.meta.flights?.length ? (
          <Link className="next-trip-pass" to={`/f/${familyId}/t/${nextTrip.id}`} aria-label={`下一趟：${nextTrip.meta.title}`}>
            <span className="next-trip-label">下一趟 · {nextTrip.meta.title} →</span>
          </Link>
        ) : null}
        {summer && nextTrip?.meta.flights?.length ? <BoardingPass trip={nextTrip} /> : null}
        {trips.length === 0 && <p className="empty-row">還沒有行程。{canEdit ? '按上面「開新行程」開始。' : ''}</p>}
        {STATUS_GROUPS.map((group) => {
          const grouped = trips.filter((t) => t.meta.status === group.status);
          if (!grouped.length) return null;
          return (
            <div className="status-block" key={group.status}>
              <p className="status-heading"><span className={`status-dot is-${group.status}`} />{group.label}</p>
              <div className="trip-card-grid">
                {grouped.map((trip) => {
                  const countdown = tripCountdown(trip.meta, today);
                  return (
                    <Link className="trip-card themed" style={themeStyle(tripTheme(trip.meta))} to={`/f/${familyId}/t/${trip.id}`} key={trip.id}>
                      <span className="trip-card-cover" aria-hidden>
                        {trip.meta.heroImg ? <img src={trip.meta.heroImg} alt="" loading="lazy" /> : <span className="trip-card-flag-big">{countryFlag(trip.meta.country)}</span>}
                      </span>
                      <span className="trip-card-body">
                        <span className="trip-card-place">{countryFlag(trip.meta.country)} {trip.meta.city}</span>
                        <span className="block-card-title">{trip.meta.title}</span>
                        <span className="block-card-meta trip-code">{trip.meta.startDate} → {trip.meta.endDate}</span>
                        {trip.meta.subtitle && <span className="trip-date-note">{trip.meta.subtitle}</span>}
                        {countdown.kind !== 'after' && <span className={`trip-countdown is-${countdown.kind}`}>{countdown.text}</span>}
                        {trip.members && trip.members.length > 0 && (
                          <span className="trip-card-members" title={trip.members.map((m) => m.name).join('、')}>
                            {trip.members.slice(0, 9).map((m) => <i key={m.id}>{m.avatar}</i>)}
                            {trip.members.length > 9 && <i>＋{trip.members.length - 9}</i>}
                          </span>
                        )}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      <section id="family-calendar" className="panel" aria-label="年曆與檔期">
        <div className="panel-head">
          <h2>年曆</h2>
          <div className="month-nav">
            <button className="icon-button" type="button" aria-label="往前" onClick={() => shift(-MONTHS_SHOWN)}><ChevronLeft size={16} aria-hidden /></button>
            <span className="trip-code">{cursor.year}/{cursor.month + 1} – {endLabel.getUTCFullYear()}/{endLabel.getUTCMonth() + 1}</span>
            <button className="icon-button" type="button" aria-label="往後" onClick={() => shift(MONTHS_SHOWN)}><ChevronRight size={16} aria-hidden /></button>
            <button className="ghost-button" type="button" onClick={() => { const d = new Date(); setCursor({ year: d.getUTCFullYear(), month: d.getUTCMonth() }); }}>回到本月</button>
          </div>
        </div>

        <div className="chip-row" role="group" aria-label="要比對哪些地區的假期">
          {(holidayDb?.countries ?? []).map((country) => {
            const on = codes.includes(country.code);
            return (
              <button type="button" key={country.code} className="chip chip-home" aria-pressed={on}
                style={{ '--chip-color': `var(--hol-${country.code.toLowerCase()}, var(--accent))` } as CSSProperties}
                onClick={() => {
                  const next = on ? codes.filter((c) => c !== country.code) : [...codes, country.code];
                  setCodes(next);
                  if (canEdit) setHolidayCountries(familyId, next).catch(() => undefined);
                }}>
                {country.flag} {country.name}
              </button>
            );
          })}
          {hasSchools && schoolLayer && (
            <button type="button" className="chip chip-home" aria-pressed={showSchool}
              style={{ '--chip-color': 'var(--school)' } as CSSProperties}
              title={schoolLayer.schools.map(({ school, people }) => `${school.name}：${people.map((p) => p.name).join('、')}`).join('；')}
              onClick={() => setShowSchool((v) => !v)}>
              🏫 香港學校假期
            </button>
          )}
        </div>
        {!canEdit && <p className="field-hint">領隊登入後，勾選國家才會存回家庭設定。</p>}

        {index && holidayDb ? (
          <MonthsStrip
            startYear={cursor.year} startMonth={cursor.month} count={MONTHS_SHOWN}
            codes={codes} countries={holidayDb.countries} index={index}
            tripRanges={tripRanges}
            schoolByDate={activeSchool?.byDate}
          />
        ) : <p className="loading">正在載入假期資料…</p>}

        <p className="calendar-legend">
          <span className="legend-swatch is-holiday" aria-hidden /> 公眾假期
          <span className="legend-swatch is-trip" aria-hidden /> 行程期間
          {activeSchool && (
            <>
              <span className="legend-swatch is-school" aria-hidden /> 學校假期（
              {activeSchool.schools.map(({ school, people }) => `${school.shortName}：${people.map((p) => p.name).join('、')}`).join('；')}）
            </>
          )}
        </p>

        <div className="section-head">
          <h3>家人檔期</h3>
          <button className="ghost-button" type="button" onClick={() => setAvailabilityDialog({})}>
            <Plus size={14} aria-hidden /> 登記檔期
          </button>
        </div>
        {availability.length === 0 ? (
          <p className="empty-row">還沒有人登記。排下一趟前先登記誰不在，首頁的攻略就會自動標出來。</p>
        ) : (
          <ul className="availability-list">
            {availability.map((entry) => (
              <li className="availability-row" key={entry.id}>
                <span className={`availability-kind kind-${entry.kind}`} aria-hidden />
                <button className="availability-main" type="button" onClick={() => setAvailabilityDialog({ entry })}>
                  <span className="row-title">
                    {entry.memberIds.map((id) => family.members.find((m) => m.id === id)?.name ?? id).join('、')} · {entry.label}
                  </span>
                  <span className="row-meta trip-code">{fmtFull(entry.from)} – {fmtFull(entry.to)}</span>
                </button>
                {canEdit && (
                  <button className="icon-button" type="button" aria-label="刪除檔期"
                    onClick={() => deleteAvailability(familyId, entry.id).catch(() => undefined)}>
                    <Trash2 size={14} aria-hidden />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="family-members" className="panel" aria-label="家庭成員">
        <div className="panel-head">
          <button className="disclosure" type="button" aria-expanded={membersOpen} onClick={() => setMembersOpen((v) => !v)}>
            <ChevronDown size={16} aria-hidden className={membersOpen ? 'is-open' : ''} />
            <h2>家庭成員</h2>
            <span className="panel-hint">{family.members.length} 位</span>
          </button>
          {canEdit && <button className="ghost-button" type="button" onClick={() => setSettingsOpen(true)}>增減成員</button>}
        </div>
        <div className="member-strip">
          {family.members.map((m, i) => (
            <span className="member-chip is-colorful" style={{ '--chip-hue': (i * 47 + 160) % 360 } as CSSProperties} key={m.id}>
              {m.avatar} {m.name}
            </span>
          ))}
        </div>
        {membersOpen && (
          <ul className="row-list member-detail-list">
            {family.members.map((m) => (
              <li className="member-detail" key={m.id}>
                <span className="member-avatar" aria-hidden>{m.avatar}</span>
                <span className="row-title">{m.name} {m.englishName && <small>{m.englishName}</small>}</span>
                <span className="row-meta">{m.defaultRole || '—'}</span>
                <span className="row-meta trip-code">
                  {trips.filter((t) => t.members?.some((tm) => tm.id === m.id)).length} 趟
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="family-story">
        {familyId === 'sunlau' && <img src="/family/sunlau-1.jpg" alt="家庭相簿：芭堤雅海邊的日落回憶" loading="lazy" />}
        <div><p className="eyebrow">{familyId === 'sunlau' ? '99堅毅的領隊們' : '下一趟，一齊去'}</p><h2>好日子，就係一齊出發嘅日子。</h2><p>{familyId === 'sunlau' ? '彥 · 怡 · 琳，帶大家繼續爽爽去旅行。' : '將想去嘅地方，變成一家人嘅回憶。'}</p><small>家人毋須登入，即可查看行程。</small></div>
      </footer>
      {availabilityDialog && (
        <AvailabilityDialog familyId={familyId} members={family.members} entry={availabilityDialog.entry}
          uid={user?.uid ?? 'guest'} onClose={() => setAvailabilityDialog(null)}
          onSaved={() => setAvailabilityDialog(null)} />
      )}
      {settingsOpen && (
        <FamilySettingsDialog family={family} onClose={() => setSettingsOpen(false)}
          onSaved={() => setLoadKey((k) => k + 1)} />
      )}
      {createOpen && user && (
        <CreateTripDialog family={family} trips={trips} uid={user.uid}
          onClose={() => setCreateOpen(false)}
          onCreated={(tripId) => navigate(`/f/${familyId}/t/${tripId}/edit`)} />
      )}
    </main>
  );
}
