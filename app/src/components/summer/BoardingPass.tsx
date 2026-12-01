import { Plane } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { TripDocument } from '../../types/legacy';

/** 機場時區（只列常用的；未列的當 UTC+8）。航班時間一律是出發地當地時間。 */
const AIRPORT_TZ: Record<string, number> = {
  HKG: 8, TPE: 8, TSA: 8, OKA: 9, NRT: 9, HND: 9, KIX: 9, FUK: 9, CTS: 9, ICN: 9, PUS: 9, TAE: 9,
  BKK: 7, DMK: 7, HKT: 7, CNX: 7, SGN: 7, HAN: 7, SIN: 8, KUL: 8, MFM: 8,
};

export interface Leg {
  code: string; date: string; dep: string; arr: string; from: string; to: string;
  fromLabel: string; toLabel: string; departAt: number | null;
}

// 解析「2026/12/10 12:55 HKG T1 → 14:55 BKK」這種 flights 記錄（TripMeta 也是讀同一份）
export function parseLeg(code: unknown, text: unknown): Leg | null {
  if (typeof code !== 'string' || typeof text !== 'string') return null;
  const m = text.match(/(\d{4})\/(\d{1,2})\/(\d{1,2})\s+(\d{1,2}):(\d{2})\s+([A-Z]{3})([^→]*)→\s*(\d{1,2}:\d{2})\s+([A-Z]{3})(.*)$/);
  if (!m) return null;
  const [, y, mo, d, hh, mm, from, fromRest, arr, to, toRest] = m;
  const tz = AIRPORT_TZ[from] ?? 8;
  const departAt = Date.UTC(+y, +mo - 1, +d, +hh - tz, +mm);
  return {
    code, date: `${mo}/${d}`, dep: `${hh.padStart(2, '0')}:${mm}`, arr, from, to,
    fromLabel: fromRest.trim(), toLabel: toRest.trim(), departAt,
  };
}

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), ms); return () => window.clearInterval(t); }, [ms]);
  return now;
}

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * 登機證：倒數到起飛，點一下翻到回程。資料來自 meta.flights 第一筆。
 * 撕票口可以拖／點，純好玩，不影響任何資料。
 */
export function BoardingPass({ trip, passenger }: { trip: Pick<TripDocument, 'meta'> & { members?: TripDocument['members'] }; passenger?: string }) {
  const record = trip.meta.flights?.[0];
  const out = record ? parseLeg(record.flightOut, record.timeOut) : null;
  const back = record ? parseLeg(record.flightBack, record.timeBack) : null;
  const [side, setSide] = useState<'out' | 'back'>('out');
  const [torn, setTorn] = useState(false);
  const now = useNow();
  useEffect(() => { if (out?.departAt && now > out.departAt && back) setSide('back'); }, [Boolean(out?.departAt && now > out.departAt)]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!out) return null;
  const leg = side === 'out' || !back ? out : back;
  const left = leg.departAt ? leg.departAt - now : 0;
  const t = split(left);
  const status = record?.status as string | undefined;

  return (
    <section className={`boarding-pass${torn ? ' is-torn' : ''}`} aria-label="登機證倒數">
      <button type="button" className="bp-main" onClick={() => back && setSide((v) => (v === 'out' ? 'back' : 'out'))}
        aria-label={back ? '切換去程／回程' : undefined}>
        <span className="bp-top">
          <span className="bp-tag">{side === 'out' ? '去程 DEPART' : '回程 RETURN'}</span>
          <span className="bp-code trip-code">{leg.code}</span>
          {status && <span className="bp-status">{status}</span>}
        </span>
        <span className="bp-route">
          <span className="bp-port"><b>{leg.from}</b><small>{leg.dep}</small><em>{leg.fromLabel}</em></span>
          <span className="bp-flight" aria-hidden><i /><Plane size={20} /><i /></span>
          <span className="bp-port is-to"><b>{leg.to}</b><small>{leg.arr}</small><em>{leg.toLabel}</em></span>
        </span>
        <span className="bp-count" aria-live="off">
          {left > 0 ? (
            <>
              <span><b>{t.d}</b><small>日</small></span>
              <span><b>{pad(t.h)}</b><small>時</small></span>
              <span><b>{pad(t.m)}</b><small>分</small></span>
              <span className="is-sec"><b key={t.s}>{pad(t.s)}</b><small>秒</small></span>
            </>
          ) : <span className="bp-done">{side === 'out' ? '已經出發喇 🌴' : '旅程完滿結束 🧡'}</span>}
        </span>
        {back && <span className="bp-hint">點一下睇{side === 'out' ? '回程' : '去程'} ↻</span>}
      </button>
      <button type="button" className="bp-stub" onClick={() => setTorn((v) => !v)} aria-pressed={torn} aria-label="撕登機證票尾">
        <span className="bp-stub-date trip-code">{leg.date}</span>
        <span className="bp-stub-who">{passenger ?? `${trip.members?.length ?? 0} PAX`}</span>
        <span className="bp-barcode" aria-hidden />
        <small>{torn ? 'BON VOYAGE!' : '撕我'}</small>
      </button>
    </section>
  );
}
