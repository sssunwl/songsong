import type { User } from 'firebase/auth';
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AvailabilityDialog } from '../components/calendar/AvailabilityDialog';
import { MonthCalendar } from '../components/calendar/MonthCalendar';
import { CreateTripDialog } from '../components/CreateTripDialog';
import { MemberList } from '../components/MemberList';
import {
  deleteAvailability, friendlyDataError, getFamily, getFamilyTrips,
  setHolidayCountries, subscribeAvailability, type DataSource,
} from '../lib/db';
import { buildIndex, fmtDay, loadHolidays, type HolidayDb, type HolidayIndex } from '../lib/holidays';
import type { AvailabilityEntry } from '../types/trip';
import type { Family as FamilyData } from '../types/trip';
import type { TripSummary } from '../types/legacy';

const statusGroups = [
  { status: 'upcoming', label: '即將出發' },
  { status: 'live', label: '進行中' },
  { status: 'past', label: '回憶錄' },
] as const;

export function Family({ user, authReady }: { user: User | null; authReady: boolean }) {
  const { family: familyId = '' } = useParams();
  const navigate = useNavigate();
  const [family, setFamily] = useState<FamilyData | null>();
  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [source, setSource] = useState<DataSource>('firestore');
  const [error, setError] = useState('');
  const [loadKey, setLoadKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [holidayDb, setHolidayDb] = useState<HolidayDb | null>(null);
  const [index, setIndex] = useState<HolidayIndex | null>(null);
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() }; });
  const [availability, setAvailability] = useState<AvailabilityEntry[]>([]);
  const [codes, setCodes] = useState<string[]>([]);
  const [availabilityDialog, setAvailabilityDialog] = useState<{ entry?: AvailabilityEntry } | null>(null);

  useEffect(() => {
    loadHolidays().then((data) => { setHolidayDb(data); setIndex(buildIndex(data)); }).catch(() => setIndex(null));
  }, []);

  useEffect(() => subscribeAvailability(familyId, setAvailability, () => setAvailability([])), [familyId]);
  useEffect(() => { if (family) setCodes(family.holidayCountries ?? ['HK']); }, [family]);

  useEffect(() => {
    let active = true;
    setFamily(undefined);
    setError('');
    Promise.all([getFamily(familyId), getFamilyTrips(familyId)])
      .then(([nextFamily, nextTrips]) => {
        if (!active) return;
        setFamily(nextFamily.data);
        setTrips(nextTrips.data.sort((a, b) => b.meta.startDate.localeCompare(a.meta.startDate)));
        setSource(nextFamily.source === 'local' || nextTrips.source === 'local' ? 'local' : 'firestore');
      })
      .catch((caught) => {
        if (!active) return;
        setError(friendlyDataError(caught));
        setFamily(null);
      });
    return () => { active = false; };
  }, [familyId, loadKey]);

  if (family === undefined) return <main className="page"><p className="loading">正在載入家庭資料…</p></main>;
  if (family === null) {
    if (error) return <main className="page page-narrow"><h1>載入失敗</h1><p className="error-state">{error}</p><button className="primary-button" type="button" onClick={() => setLoadKey((key) => key + 1)}>重試</button></main>;
    return (
      <main className="page page-narrow">
        <Link className="back-link" to="/"><ArrowLeft size={16} aria-hidden />返回首頁</Link>
        <h1>找不到這個家庭</h1>
        <p className="error-state">請檢查家庭連結是否正確。</p>
      </main>
    );
  }

  const canEdit = Boolean(authReady && user && family.leaders.includes(user.uid) && source === 'firestore');

  return (
    <main className="page">
      {source === 'local' && <div className="dev-banner" role="status">開發模式：正在使用本機遷移資料，不是線上資料</div>}
      <Link className="back-link" to="/"><ArrowLeft size={16} aria-hidden />全部家庭</Link>
      <p className="eyebrow trip-code">{family.shortName}</p>
      <div className="family-title-row"><h1>{family.name}</h1>{authReady && user && family.leaders.includes(user.uid) && source === 'firestore' && <button className="primary-button" type="button" onClick={() => setCreateOpen(true)}><Plus aria-hidden />開新行程</button>}</div>

      <section className="member-section" aria-labelledby="members-heading">
        <h2 id="members-heading">家庭成員</h2>
        <MemberList members={family.members} />
      </section>

      <section className="calendar-section" aria-labelledby="calendar-heading">
        <div className="section-head">
          <h2 id="calendar-heading">月曆</h2>
          <div className="month-nav">
            <button className="icon-button" type="button" aria-label="上個月"
              onClick={() => setCursor((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { ...c, month: c.month - 1 }))}>
              <ChevronLeft size={16} aria-hidden />
            </button>
            <span className="trip-code">{cursor.year} 年 {cursor.month + 1} 月</span>
            <button className="icon-button" type="button" aria-label="下個月"
              onClick={() => setCursor((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { ...c, month: c.month + 1 }))}>
              <ChevronRight size={16} aria-hidden />
            </button>
          </div>
        </div>

        {index ? (
          <MonthCalendar
            year={cursor.year}
            month={cursor.month}
            codes={codes}
            index={index}
            availability={availability}
            members={family.members}
            tripRanges={trips.map((trip) => ({ from: trip.meta.startDate, to: trip.meta.endDate, title: trip.meta.title }))}
          />
        ) : <p className="loading">正在載入假期資料…</p>}

        <div className="chip-row" role="group" aria-label="要比對哪些地區的假期">
          {(holidayDb?.countries ?? []).map((country) => {
            const on = codes.includes(country.code);
            return (
              <button type="button" key={country.code} className="chip" aria-pressed={on}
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

        <div className="section-head">
          <h3>家人檔期</h3>
          <button className="ghost-button" type="button" onClick={() => setAvailabilityDialog({})}>
            <Plus size={14} aria-hidden /> 登記檔期
          </button>
        </div>
        {availability.length === 0 ? (
          <p className="empty-row">還沒有人登記。排下一趟前先登記誰不在，攻略就會自動標出來。</p>
        ) : (
          <ul className="availability-list">
            {availability.map((entry) => (
              <li className="availability-row" key={entry.id}>
                <span className={`availability-kind kind-${entry.kind}`} aria-hidden />
                <button className="availability-main" type="button" onClick={() => setAvailabilityDialog({ entry })}>
                  <span className="row-title">{entry.memberIds.map((id) => family.members.find((m) => m.id === id)?.name ?? id).join('、')} · {entry.label}</span>
                  <span className="row-meta trip-code">{fmtDay(entry.from)} – {fmtDay(entry.to)}</span>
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

      <section className="trip-section" aria-labelledby="trips-heading">
        <h2 id="trips-heading">行程</h2>
        {statusGroups.map((group) => {
          const groupedTrips = trips.filter((trip) => trip.meta.status === group.status);
          return (
            <div className="status-group" key={group.status}>
              <p className="status-heading"><span className="status-dot" />{group.label}</p>
              {groupedTrips.length === 0 ? (
                <p className="empty-row">目前沒有行程。</p>
              ) : (
                <div className="trip-list">
                  {groupedTrips.map((trip) => (
                    <Link className="trip-row" to={`/f/${familyId}/t/${trip.id}`} key={trip.id}>
                      <span>
                        <span className="row-title">{trip.meta.title}</span>
                        <span className="row-meta mono">{trip.meta.startDate} → {trip.meta.endDate}</span>
                      </span>
                      <ArrowUpRight className="row-arrow" aria-hidden />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>
      {availabilityDialog && (
        <AvailabilityDialog
          familyId={familyId}
          members={family.members}
          entry={availabilityDialog.entry}
          uid={user?.uid ?? 'guest'}
          onClose={() => setAvailabilityDialog(null)}
          onSaved={() => setAvailabilityDialog(null)}
        />
      )}
      {createOpen && user && <CreateTripDialog family={family} trips={trips} uid={user.uid} onClose={() => setCreateOpen(false)} onCreated={(tripId) => navigate(`/f/${familyId}/t/${tripId}/edit`)} />}
    </main>
  );
}
