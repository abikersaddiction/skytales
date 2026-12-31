import type { Locale, Season, WeatherCondition } from '../types';
import {
  ACTIVITY_NAMES,
  BACKDROP_NAMES,
  CONDITION_LABELS,
  SEASON_LABELS,
  SUPPORTED_LOCALES,
  UI_MESSAGES,
  type MessageKey
} from './messages';

export { LOCALE_NATIVE_NAMES, LOCALE_SHORT_LABELS, SUPPORTED_LOCALES } from './messages';
export type { MessageKey } from './messages';

export function normalizeLocale(raw: string | null | undefined): Locale | null {
  if (!raw) return null;
  const base = raw.trim().toLowerCase().split(/[-_]/)[0];
  return (SUPPORTED_LOCALES as readonly string[]).includes(base) ? (base as Locale) : null;
}

export function detectBrowserLocale(languages?: readonly string[]): Locale {
  let candidates: readonly string[] = [];
  if (languages && languages.length > 0) {
    candidates = languages;
  } else if (typeof navigator !== 'undefined') {
    candidates = navigator.languages && navigator.languages.length > 0
      ? navigator.languages
      : navigator.language
        ? [navigator.language]
        : [];
  }

  for (const candidate of candidates) {
    const match = normalizeLocale(candidate);
    if (match) return match;
  }
  return 'en';
}

export function translate(locale: Locale, key: MessageKey): string {
  return UI_MESSAGES[locale][key] ?? UI_MESSAGES.en[key];
}

export function translateCondition(locale: Locale, condition: WeatherCondition): string {
  return CONDITION_LABELS[locale][condition] ?? CONDITION_LABELS.en[condition];
}

export function translateSeason(locale: Locale, season: Season): string {
  return SEASON_LABELS[locale][season] ?? SEASON_LABELS.en[season];
}

export function translateBackdropName(locale: Locale, id: string, fallbackName: string): string {
  return BACKDROP_NAMES[locale][id] ?? BACKDROP_NAMES.en[id] ?? fallbackName;
}

export function translateActivityName(locale: Locale, id: string, fallbackName: string): string {
  return ACTIVITY_NAMES[locale][id] ?? ACTIVITY_NAMES.en[id] ?? fallbackName;
}
