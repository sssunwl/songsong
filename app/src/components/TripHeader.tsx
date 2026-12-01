import { ExternalLink } from 'lucide-react';
import { countryFlag, type SkyMotif } from '../lib/theme';
import { tripCountdown } from '../lib/tripDates';
import { SummerSky } from './summer/SummerSky';
import type { TripDocument } from '../types/legacy';

export function TripHeader({ trip, summer = false, motif, moon }: { trip: TripDocument; summer?: boolean; motif?: SkyMotif; moon?: boolean }) {
  const countdown = tripCountdown(trip.meta);
  return (
    <header className="trip-hero">
      {summer && <SummerSky compact motif={motif} moon={moon} />}
      <div className="trip-hero-copy">
        <p className="eyebrow">{countryFlag(trip.meta.country)} {trip.meta.country} · {trip.meta.city}</p>
        <h1>{trip.meta.title}</h1>
        {trip.meta.subtitle && <p className="trip-subtitle">{trip.meta.subtitle}</p>}
        <div className="trip-hero-row">
          <time className="trip-dates" dateTime={trip.meta.startDate}>
            {trip.meta.startDate} → {trip.meta.endDate}
          </time>
          <span className={`trip-countdown is-${countdown.kind}`}>{countdown.text}</span>
        </div>
        {trip.meta.photosUrl && (
          <a className="text-link" href={trip.meta.photosUrl} target="_blank" rel="noreferrer">
            家庭相簿 <ExternalLink size={14} aria-hidden />
          </a>
        )}
      </div>
      {trip.meta.heroImg && (
        <div className="trip-hero-media">
          <img src={trip.meta.heroImg} alt={`${trip.meta.city}行程封面`} />
        </div>
      )}
    </header>
  );
}
