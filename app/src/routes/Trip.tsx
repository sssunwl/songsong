import { ArrowLeft, Camera, ChevronDown, Info, MapPin } from 'lucide-react';
import type { User } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { DayView } from '../components/trip/DayView';
import { LiveInfoBar } from '../components/trip/LiveInfoBar';
import { speechLangFor, useDailyForecast, weatherEmoji } from '../lib/liveInfo';
import { BoardingPass } from '../components/summer/BoardingPass';
import { SummerToolbox } from '../components/summer/SummerToolbox';
import { MemberList } from '../components/MemberList';
import { TripHeader } from '../components/TripHeader';
import { TripMeta } from '../components/TripMeta';
import { PrivateBookings } from '../components/trip/PrivateBookings';
import { friendlyDataError, getFamily, getTrip, type DataSource } from '../lib/db';
import { isSummer, playVariant, themeStyle, tripTheme } from '../lib/theme';
import { localIsoDate } from '../lib/tripDates';
import type { TripDocument } from '../types/legacy';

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

  const forecast = useDailyForecast(trip?.meta.coords, trip?.meta.startDate ?? '', trip?.meta.endDate ?? '');
  const [activeDay, setActiveDay] = useState<string>('');
  const [toolsOpen, setToolsOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  useEffect(() => { setActiveDay(''); setToolsOpen(false); setDetailsOpen(false); }, [family, tripId]);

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

  const theme = tripTheme(trip.meta);
  const summer = isSummer(theme);
  const play = playVariant(theme);
  const liveInfo = (
    <LiveInfoBar
      city={trip.meta.city}
      coords={trip.meta.coords}
      currency={trip.meta.currency}
      speechLang={speechLang}
      quickAmounts={quickAmounts}
      phrases={trip.meta.phrases}
      phraseLabel={trip.meta.phraseLabel}
    />
  );

  return (
    <main className={`trip-page themed${summer ? ' is-summer' : ''}`} data-play={play.key} style={themeStyle(theme)}>
      {source === 'local' && <div className="dev-banner" role="status">開發模式：正在使用本機遷移資料，不是線上資料</div>}
      <TripHeader trip={trip} summer={summer} motif={play.motif} moon={play.moon} />
      <div className="trip-body">
        <Link className="back-link" to={`/f/${family}`}><ArrowLeft size={16} aria-hidden />返回家庭行程</Link>
        {(location.state as { editNotice?: string } | null)?.editNotice && (
          <p className="notice-banner" role="alert">{(location.state as { editNotice: string }).editNotice}</p>
        )}
        <nav className="trip-actions trip-shortcuts" aria-label="旅程快捷入口">
          <a className="secondary-button" href="#daily-itinerary"><MapPin size={14} aria-hidden />行程</a>
          <Link className="secondary-button" to={`/f/${family}/t/${tripId}/guide`}>指南＆必買</Link>
          {trip.meta.photosUrl && <a className="secondary-button" href={trip.meta.photosUrl} target="_blank" rel="noreferrer"><Camera size={14} aria-hidden />相簿</a>}
          <a className="secondary-button" href="#travel-details" onClick={() => setDetailsOpen(true)}><Info size={14} aria-hidden />旅行資料</a>
          {authReady && isLeader && <Link className="primary-link" to={`/f/${family}/t/${tripId}/edit`}>編輯行程</Link>}
        </nav>
        {authReady && user && !isLeader && <p className="permission-note">你不是這個家庭的領隊。</p>}
        {summer && <BoardingPass trip={trip} />}
        {summer ? (
          <SummerToolbox tripKey={`${family}-${tripId}`} city={trip.meta.city} coords={trip.meta.coords}
            currency={trip.meta.currency} members={trip.members} phrasesTool={liveInfo} phraseLabel={trip.meta.phraseLabel} />
        ) : (
        <div className="trip-tools">
        <button type="button" className="trip-tools-toggle" aria-expanded={toolsOpen} aria-controls="trip-tools-content" onClick={() => setToolsOpen((v) => !v)}><span>旅途小工具 <small>天氣 · 換算 · 常用語</small></span><ChevronDown size={16} aria-hidden /></button>
        {toolsOpen && <div id="trip-tools-content">{liveInfo}</div>}
        </div>
        )}

        <nav id="daily-itinerary" className="day-tabs-float" aria-label="日期">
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
              {summer && forecast[day.date] && (
                <span className="day-tab-weather" title={`${Math.round(forecast[day.date].min)}–${Math.round(forecast[day.date].max)}° · 降雨 ${forecast[day.date].rain}%`}>
                  {weatherEmoji(forecast[day.date].code)} {Math.round(forecast[day.date].max)}°
                </span>
              )}
              {day.id === todayDayId && <span className="day-tab-today">今天</span>}
            </button>
          ))}
        </nav>

        {activeDay && <DayView key={`${tripId}-${activeDay}`} trip={trip} dayId={activeDay} speechLang={speechLang} summer={summer} tripKey={`${family}-${tripId}`} />}

        <details id="travel-details" className="travel-details" open={detailsOpen} onToggle={(event) => setDetailsOpen(event.currentTarget.open)}><summary>同行成員、航班、住宿與緊急電話</summary>
        <section className="member-section" aria-labelledby="travelers-heading">
          <h2 id="travelers-heading">同行成員</h2>
          <MemberList members={trip.members} />
        </section>
        <TripMeta trip={trip} />
        {authReady && isLeader && user && <PrivateBookings key={`${user.uid}-${family}-${tripId}`} uid={user.uid} familyId={family} tripId={tripId} />}
        </details>
      </div>
    </main>
  );
}
