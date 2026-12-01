import { useEffect, useState } from 'react';
import { getPrivateTripBookings, type PrivateTripBooking } from '../../lib/db';

export function PrivateBookings({ uid, familyId, tripId }: { uid: string; familyId: string; tripId: string }) {
  const [bookings, setBookings] = useState<PrivateTripBooking[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setBookings([]); setError('');
    getPrivateTripBookings(uid, familyId, tripId).then((items) => { if (active) setBookings(items); })
      .catch(() => { if (active) setError('私人訂單資料暫時無法載入，請稍後重試。'); });
    return () => { active = false; };
  }, [uid, familyId, tripId]);
  if (!bookings.length && !error) return null;
  return <section className="private-bookings" aria-label="領隊私人訂單"><h3>領隊私人訂單</h3><p className="field-hint">只限目前獲授權領隊的帳號查看，公開行程及文字版不包含訂單編號。</p>{error && <p role="alert">{error}</p>}{bookings.map((item, i) => <dl className="meta-list" key={i}><div className="meta-row"><dt>同行者</dt><dd>{item.members}</dd></div><div className="meta-row"><dt>訂單編號</dt><dd className="mono">{item.reference}</dd></div>{item.note && <div className="meta-row"><dt>備註</dt><dd>{item.note}</dd></div>}</dl>)}</section>;
}
