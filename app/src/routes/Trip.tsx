import { ArrowLeft } from 'lucide-react';
import type { User } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { DayView } from '../components/trip/DayView';
import { LiveInfoBar } from '../components/trip/LiveInfoBar';
import { speechLangFor } from '../lib/liveInfo';
import { MemberList } from '../components/MemberList';
import { TripHeader } from '../components/TripHeader';
import { TripMeta } from '../components/TripMeta';
import { friendlyDataError, getFamily, getTrip, type DataSource } from '../lib/db';
import type { TripDocument } from '../types/legacy';

function localIsoDate() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function Trip({ user, authReady }: { user: User | null; authReady: boolean }) {
  const { family = '', trip: tripId = '' } = useParams();
  const location = useLocation();
  const [trip, setTrip] = useState<TripDocument | null>();
  const [isLeader, setIsLeader] = useState(false);
  const [source, setSource] = useState<DataSource>('firestore');
  const [error, setError] = useState('');
  const [loadKey, setLoadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setTrip(undefined);
    setError('');
    Promise.all([getTrip(family, tripId), getFamily(family)])
      .then(([nextTrip, nextFamily]) => {
        if (!active) return;
        setTrip(nextTrip.data);
        setSource(nextTrip.source === 'local' || nextFamily.source === 'local' ? 'local' : 'firestore');
        setIsLeader(Boolean(user && nextFamily.data?.leaders.includes(user.uid)));
      })
      .catch((caught) => {
        if (!active) return;
        setError(friendlyDataError(caught));
        setTrip(null);
      });
    return () => { active = false; };
  }, [family, tripId, user, loadKey]);

  const [activeDay, setActiveDay] = useState<string>('');

  const todayDayId = useMemo(() => {
    if (!trip) return undefined;
    const today = localIsoDate();
    if (today < trip.meta.startDate || today > trip.meta.endDate) return undefined;
    return trip.days.find((day) => day.date === today)?.id;
  }, [trip]);

  // 旅途中預設打開「今天」，其餘時候打開第一天
  useEffect(() => {
    if (!trip) return;
    setActiveDay((current) => current || todayDayId || trip.days[0]?.id || '');
  }, [trip, todayDayId]);

  if (trip === undefined) return <main className="page"><p className="loading">正在載入行程…</p></main>;
  if (trip === null) {
    if (error) return <main className="page page-narrow"><h1>載入失敗</h1><p className="error-state">{error}</p><button className="primary-button" type="button" onClick={() => setLoadKey((key) => key + 1)}>重試</button></main>;
    return (
      <main className="page page-narrow">
        <Link className="back-link" to={`/f/${family}`}><ArrowLeft size={16} aria-hidden />返回家庭</Link>
        <h1>找不到這趟行程</h1>
        <p className="error-state">請檢查行程連結是否正確。</p>
      </main>
    );
  }

  // 行程有明確設定語言就用它；舊資料沒有才從國家城市推
  const speechLang = trip.meta.phraseLang ?? speechLangFor(trip.meta.country ?? '', trip.meta.city ?? '');
  const quickAmounts = trip.meta.currency === 'KRW' ? [1000, 10000, 50000]
    : trip.meta.currency === 'JPY' ? [500, 1000, 5000]
    : trip.meta.currency === 'TWD' ? [100, 500, 1000]
    : trip.meta.currency === 'THB' ? [100, 500, 1000]
    : [100, 500, 1000];

  return (
    <main>
      {source === 'local' && <div className="dev-banner" role="status">開發模式：正在使用本機遷移資料，不是線上資料</div>}
      <TripHeader trip={trip} />
      <div className="trip-body">
        <Link className="back-link" to={`/f/${family}`}><ArrowLeft size={16} aria-hidden />返回家庭行程</Link>
        {(location.state as { editNotice?: string } | null)?.editNotice && (
          <p className="notice-banner" role="alert">{(location.state as { editNotice: string }).editNotice}</p>
        )}
        <div className="trip-actions">
          <Link className="secondary-button" to={`/f/${family}/t/${tripId}/guide`}>指南＆必買</Link>
          {authReady && isLeader && <Link className="primary-link" to={`/f/${family}/t/${tripId}/edit`}>編輯行程</Link>}
        </div>
        {authReady && user && !isLeader && <p className="permission-note">你不是這個家庭的領隊。</p>}
        <LiveInfoBar
          city={trip.meta.city}
          coords={trip.meta.coords}
          currency={trip.meta.currency}
          speechLang={speechLang}
          quickAmounts={quickAmounts}
          phrases={trip.meta.phrases}
          phraseLabel={trip.meta.phraseLabel}
        />

        <nav className="day-tabs-float" aria-label="日期">
          {trip.days.map((day, i) => (
            <button
              type="button"
              key={day.id}
              className="day-tab-float"
              aria-current={day.id === activeDay}
              onClick={() => setActiveDay(day.id)}
            >
              <span className="day-tab-num">Day {i + 1}</span>
              <span className="day-tab-date trip-code">{day.date.slice(5).replace('-', '/')}</span>
              {day.id === todayDayId && <span className="day-tab-today">今天</span>}
            </button>
          ))}
        </nav>

        {activeDay && <DayView trip={trip} dayId={activeDay} speechLang={speechLang} />}

        <section className="member-section" aria-labelledby="travelers-heading">
          <h2 id="travelers-heading">同行成員</h2>
          <MemberList members={trip.members} />
        </section>
        <TripMeta trip={trip} />
      </div>
    </main>
  );
}
