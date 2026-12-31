import { describe, expect, it } from 'vitest';
import {
  detectBrowserLocale,
  normalizeLocale,
  translateActivityName,
  translateBackdropName
} from '../i18n';
import { ACTIVITY_NAMES, BACKDROP_NAMES, CONDITION_LABELS, SEASON_LABELS, UI_MESSAGES } from '../i18n/messages';
import { formatConditionLabel } from '../engine/units';

describe('i18n', () => {
  it('keeps identical keys across en, da, and de dictionaries', () => {
    const enMsgKeys = Object.keys(UI_MESSAGES.en).sort();
    expect(Object.keys(UI_MESSAGES.da).sort()).toEqual(enMsgKeys);
    expect(Object.keys(UI_MESSAGES.de).sort()).toEqual(enMsgKeys);

    const enCondKeys = Object.keys(CONDITION_LABELS.en).sort();
    expect(Object.keys(CONDITION_LABELS.da).sort()).toEqual(enCondKeys);
    expect(Object.keys(CONDITION_LABELS.de).sort()).toEqual(enCondKeys);

    const enSeasonKeys = Object.keys(SEASON_LABELS.en).sort();
    expect(Object.keys(SEASON_LABELS.da).sort()).toEqual(enSeasonKeys);
    expect(Object.keys(SEASON_LABELS.de).sort()).toEqual(enSeasonKeys);

    const enBackdropKeys = Object.keys(BACKDROP_NAMES.en).sort();
    expect(Object.keys(BACKDROP_NAMES.da).sort()).toEqual(enBackdropKeys);
    expect(Object.keys(BACKDROP_NAMES.de).sort()).toEqual(enBackdropKeys);

    const enActivityKeys = Object.keys(ACTIVITY_NAMES.en).sort();
    expect(Object.keys(ACTIVITY_NAMES.da).sort()).toEqual(enActivityKeys);
    expect(Object.keys(ACTIVITY_NAMES.de).sort()).toEqual(enActivityKeys);
  });

  it('normalizes and detects browser locales with English fallback', () => {
    expect(normalizeLocale('da-DK')).toBe('da');
    expect(normalizeLocale('DE_at')).toBe('de');
    expect(normalizeLocale('en-US')).toBe('en');
    expect(normalizeLocale('fr-FR')).toBeNull();

    expect(detectBrowserLocale(['fr-FR', 'da-DK'])).toBe('da');
    expect(detectBrowserLocale(['de-DE', 'en-GB'])).toBe('de');
    expect(detectBrowserLocale(['es-ES', 'ja-JP'])).toBe('en');
  });

  it('translates backdrop and activity names with fallback for unknown IDs', () => {
    expect(translateBackdropName('da', 'city-rooftops', 'Fallback')).toBe('Byens tage');
    expect(translateBackdropName('de', 'nordic-meadow', 'Fallback')).toBe('Schwedischer See & Hütte');
    expect(translateBackdropName('da', 'unknown-backdrop', 'Custom Fallback')).toBe('Custom Fallback');

    expect(translateActivityName('da', 'window-rain-tea', 'Fallback')).toBe('Varm kakao i regnvejr');
    expect(translateActivityName('de', 'lofi-desk-coding', 'Fallback')).toBe('Lo-Fi-Coding am Schreibtisch');
    expect(translateActivityName('de', 'unknown-activity', 'Custom Activity')).toBe('Custom Activity');
  });

  it('formats weather condition labels in all supported locales', () => {
    expect(formatConditionLabel('partly-cloudy')).toBe('Partly Cloudy');
    expect(formatConditionLabel('partly-cloudy', 'da')).toBe('Delvist skyet');
    expect(formatConditionLabel('partly-cloudy', 'de')).toBe('Teilweise bewölkt');
  });
});
