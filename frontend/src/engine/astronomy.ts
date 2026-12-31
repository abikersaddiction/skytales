import type { Season } from '../types';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function getDayOfYear(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const diff = date.getTime() - start;
  return Math.max(1, Math.min(366, Math.floor(diff / 86_400_000)));
}

export function getSeasonForDate(date: Date, latitude = 57): Season {
  const month = date.getUTCMonth() + 1;
  const northern: Season =
    month >= 3 && month <= 5
      ? 'spring'
      : month >= 6 && month <= 8
        ? 'summer'
        : month >= 9 && month <= 11
          ? 'autumn'
          : 'winter';

  if (latitude >= 0) return northern;
  const flip: Record<Season, Season> = {
    spring: 'autumn',
    summer: 'winter',
    autumn: 'spring',
    winter: 'summer'
  };
  return flip[northern];
}

/**
 * Computes solar altitude in degrees using a lightweight NOAA-style approximation.
 * Positive values are above the horizon; negative values are below (twilight/night).
 */
export function computeSunAltitudeDeg(latitude: number, longitude: number, date: Date): number {
  const day = getDayOfYear(date);
  const utcHours =
    date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;

  // Fractional year in radians
  const gamma = ((2 * Math.PI) / 365) * (day - 1 + (utcHours - 12) / 24);

  // Equation of time (minutes)
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  // Solar declination (radians)
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const timeOffset = eqTime + 4 * longitude;
  const trueSolarTime = (utcHours * 60 + timeOffset + 1440) % 1440;
  let hourAngleDeg = trueSolarTime / 4 - 180;
  if (hourAngleDeg < -180) hourAngleDeg += 360;

  const latRad = latitude * DEG_TO_RAD;
  const haRad = hourAngleDeg * DEG_TO_RAD;

  const cosZenith = Math.max(
    -1,
    Math.min(1, Math.sin(latRad) * Math.sin(decl) + Math.cos(latRad) * Math.cos(decl) * Math.cos(haRad))
  );

  return 90 - Math.acos(cosZenith) * RAD_TO_DEG;
}

/**
 * Synthesizes solar altitude from Manual Mode local hour (0-24) and optional day of year.
 */
export function computeManualSunAltitudeDeg(timeOfDay: number, dayOfYear = 172): number {
  const hourAngle = ((timeOfDay - 12) / 24) * 2 * Math.PI;
  const seasonalBias = 0.28 * Math.sin(((dayOfYear - 80) / 365) * 2 * Math.PI);
  const raw = Math.cos(hourAngle) + seasonalBias;
  return Math.max(-65, Math.min(70, raw * 48));
}

/**
 * Computes approximate moon phase in [0, 1): 0 = new moon, 0.5 = full moon.
 */
export function computeMoonPhase(date: Date): number {
  const synodicMonthDays = 29.53058867;
  // Known new moon reference: 2000-01-06T18:14:00Z
  const refMs = Date.UTC(2000, 0, 6, 18, 14, 0);
  const daysSince = (date.getTime() - refMs) / 86_400_000;
  const phase = (daysSince % synodicMonthDays) / synodicMonthDays;
  return phase < 0 ? phase + 1 : phase;
}

export function getLocalHourForTimezone(date: Date, timezone?: string | null): number {
  if (!timezone) {
    return date.getHours() + date.getMinutes() / 60;
  }
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(date);
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? date.getHours());
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? date.getMinutes());
    return (h % 24) + m / 60;
  } catch {
    return date.getHours() + date.getMinutes() / 60;
  }
}
