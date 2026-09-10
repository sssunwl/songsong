import { useEffect, useState } from 'react';

/**
 * 全站的連線狀態。家人多數在旅途中用行動數據或飯店 wifi 看行程，
 * 斷線時看到的是快取資料——要講清楚，不要讓人以為那是最新的。
 */
export function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);
  return online;
}
