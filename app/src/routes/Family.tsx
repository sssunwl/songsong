import type { User } from 'firebase/auth';
import {
  ArrowLeft, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight,
  Plus, Settings, Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
import type { AvailabilityEntry, Family as FamilyData } from '../types/trip';
import type { TripSummary } from '../types/legacy';

const STATUS_GROUPS = [
  { status: 'live', label: '進行中' },
  { status: 'upcoming', label: '即將出發' },
  { status: 'draft', label: '草稿' },
  { status: 'past', label: '回憶錄' },
] as const;
const MONTHS_SHOWN = 4;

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
        setTrips(nextTrips.data.sort((a, b) => b.meta.startDate.localeCompare(a.meta.startDate)));
        setSource(nextFamily.source === 'local' || nextTrips.source === 'local' ? 'local' : 'firestore');
      })
      .catch((caught) => { if (active) { setError(friendlyDataError(caught)); setFamily(null); } });
    return () => { active = false; };
  }, [familyId, loadKey]);

  useEffect(() => { loadHolidays().then((d) => { setHolidayDb(d); setIndex(buildIndex(d)); }).catch(() => setIndex(null)); }, []);
  useEffect(() => subscribeAvailability(familyId, setAvailability, () => setAvailability([])), [familyId]);
  useEffect(() => { if (family) setCodes(family.holidayCountries ?? ['HK']); }, [family]);

  const tripRanges = useMemo(
    () => trips.map((t) => ({ from: t.meta.startDate, to: t.meta.endDate, title: t.meta.title })),
    [trips],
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

  return (
    <main className="page">
      {source === 'local' && <div className="dev-banner" role="status">開發模式：正在使用本機遷移資料，不是線上資料</div>}
      <Link className="back-link" to="/"><ArrowLeft size={16} aria-hidden />全部家庭</Link>

      <header className="family-head">
        <div>
          <p className="eyebrow trip-code">{family.shortName}</p>
          <h1>{family.name}</h1>
        </div>
        <div className="header-buttons">
          {canEdit && (
            <button className="ghost-button" type="button" onClick={() => setSettingsOpen(true)}>
              <Settings size={14} aria-hidden /> 家庭設定
            </button>
          )}
          {canEdit && (
            <button className="primary-button" type="button" onClick={() => setCreateOpen(true)}>
              <Plus size={15} aria-hidden /> 開新行程
            </button>
          )}
        </div>
      </header>

      <section className="panel" aria-label="行程">
        <div className="panel-head"><h2>行程</h2><span className="panel-hint">{trips.length} 趟</span></div>
        {trips.length === 0 && <p className="empty-row">還沒有行程。{canEdit ? '按右上角「開新行程」開始。' : ''}</p>}
        {STATUS_GROUPS.map((group) => {
          const grouped = trips.filter((t) => t.meta.status === group.status);
          if (!grouped.length) return null;
          return (
            <div className="status-block" key={group.status}>
              <p className="status-heading"><span className={`status-dot is-${group.status}`} />{group.label}</p>
              <div className="card-grid">
                {grouped.map((trip) => (
                  <Link className="block-card-link trip-card" to={`/f/${familyId}/t/${trip.id}`} key={trip.id}>
                    <span className="block-card-title">{trip.meta.title}</span>
                    <span className="block-card-meta trip-code">
                      {trip.meta.startDate} → {trip.meta.endDate}
                    </span>
                    {trip.members && trip.members.length > 0 && (
                      <span className="trip-card-members" title={trip.members.map((m) => m.name).join('、')}>
                        {trip.members.slice(0, 8).map((m) => <i key={m.id}>{m.avatar}</i>)}
                        {trip.members.length > 8 && <i>＋{trip.members.length - 8}</i>}
                      </span>
                    )}
                    <span className="block-card-foot">
                      {trip.meta.city}
                      <ArrowUpRight size={15} aria-hidden />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section className="panel" aria-label="年曆與檔期">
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
                style={{ '--chip-color': `var(--hol-${country.code.toLowerCase()}, var(--accent))` } as React.CSSProperties}
                onClick={() => {
                  const next = on ? codes.filter((c) => c !== country.code) : [...codes, country.code];
                  setCodes(next);
                  if (canEdit) setHolidayCountries(familyId, next).catch(() => undefined);
                }}>
                {country.flag} {country.name}
              </button>
            );
          })}
        </div>
        {!canEdit && <p className="field-hint">領隊登入後，勾選才會存回家庭設定。</p>}

        {index && holidayDb ? (
          <MonthsStrip
            startYear={cursor.year} startMonth={cursor.month} count={MONTHS_SHOWN}
            codes={codes} countries={holidayDb.countries} index={index}
            tripRanges={tripRanges}
          />
        ) : <p className="loading">正在載入假期資料…</p>}

        <p className="calendar-legend">
          <span className="legend-swatch is-holiday" aria-hidden /> 公眾假期
          <span className="legend-swatch is-trip" aria-hidden /> 行程期間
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

      <section className="panel" aria-label="家庭成員">
        <div className="panel-head">
          <button className="disclosure" type="button" aria-expanded={membersOpen} onClick={() => setMembersOpen((v) => !v)}>
            <ChevronDown size={16} aria-hidden className={membersOpen ? 'is-open' : ''} />
            <h2>家庭成員</h2>
            <span className="panel-hint">{family.members.length} 位</span>
          </button>
          {canEdit && <button className="ghost-button" type="button" onClick={() => setSettingsOpen(true)}>增減成員</button>}
        </div>
        <div className="member-strip">
          {family.members.map((m) => <span className="member-chip" key={m.id}>{m.avatar} {m.name}</span>)}
        </div>
        {membersOpen && (
          <ul className="row-list member-detail-list">
            {family.members.map((m) => (
              <li className="member-detail" key={m.id}>
                <span className="member-avatar" aria-hidden>{m.avatar}</span>
                <span className="row-title">{m.name}</span>
                <span className="row-meta">{m.defaultRole || '—'}</span>
                <span className="row-meta trip-code">
                  {trips.filter((t) => t.members?.some((tm) => tm.id === m.id)).length} 趟
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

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
