import type { ActivityDefinition, WeatherState } from '../types';

function matchesTimeOfDay(hour: number, startHour: number, endHour: number): boolean {
  if (startHour <= endHour) {
    return hour >= startHour && hour <= endHour;
  }
  // Wraps midnight (e.g. 21 -> 5)
  return hour >= startHour || hour <= endHour;
}

export function selectMatchingActivity(
  activities: ActivityDefinition[],
  backdropId: string,
  weather: WeatherState
): ActivityDefinition | null {
  const compatible = activities.filter((a) => a.compatibleBackdrops.includes(backdropId));
  if (compatible.length === 0) return null;

  const exactMatches = compatible.filter((a) => {
    const wm = a.weatherMatch;
    if (!wm.conditions.includes(weather.condition)) return false;
    if (!wm.seasons.includes(weather.season)) return false;
    if (
      weather.temperatureC < wm.temperatureRangeC.min ||
      weather.temperatureC > wm.temperatureRangeC.max
    ) {
      return false;
    }
    if (wm.timeOfDayRange) {
      if (!matchesTimeOfDay(weather.timeOfDay, wm.timeOfDayRange.startHour, wm.timeOfDayRange.endHour)) {
        return false;
      }
    }
    return true;
  });

  if (exactMatches.length > 0) {
    return [...exactMatches].sort((a, b) => {
      const prioDiff = (b.weatherMatch.priority ?? 0) - (a.weatherMatch.priority ?? 0);
      if (prioDiff !== 0) return prioDiff;
      if (a.isFallback !== b.isFallback) return a.isFallback ? 1 : -1;
      return a.id.localeCompare(b.id);
    })[0];
  }

  return compatible.find((a) => a.isFallback) ?? compatible[0];
}
