import type { Locale, Season, WeatherCondition } from '../types';

export const SUPPORTED_LOCALES: readonly Locale[] = ['en', 'da', 'de'];

export const LOCALE_SHORT_LABELS: Record<Locale, string> = {
  en: 'EN',
  da: 'DA',
  de: 'DE'
};

export const LOCALE_NATIVE_NAMES: Record<Locale, string> = {
  en: 'English',
  da: 'Dansk',
  de: 'Deutsch'
};

export const UI_MESSAGES = {
  en: {
    'hud.showHud': 'Show HUD',
    'hud.showHudTitle': 'Show interface',
    'hud.hide': 'Hide',
    'hud.hideTitle': 'Hide interface',
    'hud.selectBackdrop': 'Select backdrop',
    'hud.selectLanguage': 'Select language',
    'hud.controls': 'Controls',
    'hud.manualMode': 'Manual Mode',
    'hud.share': 'Share',
    'hud.copied': 'Copied!',
    'hud.shareTooltip': 'Copy shareable link',
    'hud.now': 'Now',
    'hud.forecastScrubber': 'Forecast hour scrubber',
    'hud.loading': 'Loading…',
    'hud.staleBanner': 'Using cached forecast — MET Norway is temporarily unavailable.',
    'hud.offlineManual': 'Live weather unavailable — switched to Manual Mode.',
    'hud.geoUnavailable': 'Browser geolocation is not available.',
    'hud.geoDenied': 'Location permission denied. Using saved city.',
    'hud.myLocation': 'My Location',
    'hud.attributionWeather': 'Weather: MET Norway (CC BY 4.0)',
    'hud.attributionGeocoding': 'Geocoding: Open-Meteo (CC BY 4.0)',

    'search.dialogLabel': 'Search locations',
    'search.title': 'Locations',
    'search.close': 'Close',
    'search.placeholder': 'Search a city (min 2 letters)…',
    'search.useMyLocation': 'Use my location',
    'search.resetDefault': 'Reset to Aalborg',
    'search.searching': 'Searching…',
    'search.unavailable': 'City search is temporarily unavailable.',
    'search.savedCities': 'Saved Cities',
    'search.removeCity': 'Remove city',

    'drawer.dialogLabel': 'Scene and weather controls',
    'drawer.title': 'Controls',
    'drawer.close': 'Close',
    'drawer.liveWeather': 'Live Weather',
    'drawer.manualMode': 'Manual Mode',
    'drawer.moodPresets': 'Mood Presets',
    'drawer.presetDusk': 'Golden Dusk',
    'drawer.presetSunny': 'Sunny Day',
    'drawer.presetRain': 'Rainy Day',
    'drawer.presetSnow': 'Snowy Winter',
    'drawer.presetStorm': 'Storm Watch',
    'drawer.presetNight': 'Cozy Night',
    'drawer.backdropAndActivity': 'Backdrop & Activity',
    'drawer.backdrop': 'Backdrop',
    'drawer.activity': 'Activity',
    'drawer.activityAuto': 'Auto (match weather)',
    'drawer.manualEnvironment': 'Manual Environment',
    'drawer.timeOfDay': 'Time of Day',
    'drawer.temperature': 'Temperature',
    'drawer.windSpeed': 'Wind Speed',
    'drawer.precipitation': 'Precipitation',
    'drawer.cloudCover': 'Cloud Cover',
    'drawer.condition': 'Condition',
    'drawer.season': 'Season',
    'drawer.language': 'Language',
    'drawer.pointerParallax': 'Pointer parallax',
    'drawer.reduceMotion': 'Reduce motion'
  },
  da: {
    'hud.showHud': 'Vis HUD',
    'hud.showHudTitle': 'Vis brugerflade',
    'hud.hide': 'Skjul',
    'hud.hideTitle': 'Skjul brugerflade',
    'hud.selectBackdrop': 'Vælg baggrund',
    'hud.selectLanguage': 'Vælg sprog',
    'hud.controls': 'Kontrol',
    'hud.manualMode': 'Manuel tilstand',
    'hud.share': 'Del',
    'hud.copied': 'Kopieret!',
    'hud.shareTooltip': 'Kopiér delbart link',
    'hud.now': 'Nu',
    'hud.forecastScrubber': 'Timeprognose',
    'hud.loading': 'Indlæser…',
    'hud.staleBanner': 'Bruger gemt prognose — MET Norway er midlertidigt utilgængelig.',
    'hud.offlineManual': 'Livevejr er utilgængeligt — skiftet til manuel tilstand.',
    'hud.geoUnavailable': 'Browserens placeringstjeneste er ikke tilgængelig.',
    'hud.geoDenied': 'Adgang til placering blev afvist. Bruger gemt by.',
    'hud.myLocation': 'Min placering',
    'hud.attributionWeather': 'Vejr: MET Norway (CC BY 4.0)',
    'hud.attributionGeocoding': 'Geokodning: Open-Meteo (CC BY 4.0)',

    'search.dialogLabel': 'Søg efter steder',
    'search.title': 'Steder',
    'search.close': 'Luk',
    'search.placeholder': 'Søg efter en by (mindst 2 bogstaver)…',
    'search.useMyLocation': 'Brug min placering',
    'search.resetDefault': 'Nulstil til Aalborg',
    'search.searching': 'Søger…',
    'search.unavailable': 'Bysøgning er midlertidigt utilgængelig.',
    'search.savedCities': 'Gemte byer',
    'search.removeCity': 'Fjern by',

    'drawer.dialogLabel': 'Scene- og vejrindstillinger',
    'drawer.title': 'Kontrol',
    'drawer.close': 'Luk',
    'drawer.liveWeather': 'Livevejr',
    'drawer.manualMode': 'Manuel tilstand',
    'drawer.moodPresets': 'Stemningsforudindstillinger',
    'drawer.presetDusk': 'Gylden skumring',
    'drawer.presetSunny': 'Solrig dag',
    'drawer.presetRain': 'Regnvejrsdag',
    'drawer.presetSnow': 'Snedækket vinter',
    'drawer.presetStorm': 'Storm ved vinduet',
    'drawer.presetNight': 'Hyggelig nat',
    'drawer.backdropAndActivity': 'Baggrund og aktivitet',
    'drawer.backdrop': 'Baggrund',
    'drawer.activity': 'Aktivitet',
    'drawer.activityAuto': 'Auto (match vejr)',
    'drawer.manualEnvironment': 'Manuelt miljø',
    'drawer.timeOfDay': 'Tidspunkt',
    'drawer.temperature': 'Temperatur',
    'drawer.windSpeed': 'Vindhastighed',
    'drawer.precipitation': 'Nedbør',
    'drawer.cloudCover': 'Skydække',
    'drawer.condition': 'Vejrtype',
    'drawer.season': 'Årstid',
    'drawer.language': 'Sprog',
    'drawer.pointerParallax': 'Markør-parallax',
    'drawer.reduceMotion': 'Reducer bevægelse'
  },
  de: {
    'hud.showHud': 'HUD zeigen',
    'hud.showHudTitle': 'Oberfläche anzeigen',
    'hud.hide': 'Ausblenden',
    'hud.hideTitle': 'Oberfläche ausblenden',
    'hud.selectBackdrop': 'Hintergrund wählen',
    'hud.selectLanguage': 'Sprache wählen',
    'hud.controls': 'Steuerung',
    'hud.manualMode': 'Manueller Modus',
    'hud.share': 'Teilen',
    'hud.copied': 'Kopiert!',
    'hud.shareTooltip': 'Teilbaren Link kopieren',
    'hud.now': 'Jetzt',
    'hud.forecastScrubber': 'Stundenvorhersage',
    'hud.loading': 'Lädt…',
    'hud.staleBanner': 'Gespeicherte Vorhersage — MET Norway ist vorübergehend nicht erreichbar.',
    'hud.offlineManual': 'Live-Wetter nicht verfügbar — auf manuellen Modus gewechselt.',
    'hud.geoUnavailable': 'Browser-Standortdienst ist nicht verfügbar.',
    'hud.geoDenied': 'Standortzugriff abgelehnt. Gespeicherte Stadt wird genutzt.',
    'hud.myLocation': 'Mein Standort',
    'hud.attributionWeather': 'Wetter: MET Norway (CC BY 4.0)',
    'hud.attributionGeocoding': 'Geokodierung: Open-Meteo (CC BY 4.0)',

    'search.dialogLabel': 'Orte suchen',
    'search.title': 'Orte',
    'search.close': 'Schließen',
    'search.placeholder': 'Stadt suchen (mind. 2 Buchstaben)…',
    'search.useMyLocation': 'Meinen Standort nutzen',
    'search.resetDefault': 'Auf Aalborg zurücksetzen',
    'search.searching': 'Suche…',
    'search.unavailable': 'Stadtsuche ist vorübergehend nicht verfügbar.',
    'search.savedCities': 'Gespeicherte Städte',
    'search.removeCity': 'Stadt entfernen',

    'drawer.dialogLabel': 'Szenen- und Wettersteuerung',
    'drawer.title': 'Steuerung',
    'drawer.close': 'Schließen',
    'drawer.liveWeather': 'Live-Wetter',
    'drawer.manualMode': 'Manueller Modus',
    'drawer.moodPresets': 'Stimmungsvorlagen',
    'drawer.presetDusk': 'Goldene Dämmerung',
    'drawer.presetSunny': 'Sonniger Tag',
    'drawer.presetRain': 'Regentag',
    'drawer.presetSnow': 'Schneewinter',
    'drawer.presetStorm': 'Sturmwache',
    'drawer.presetNight': 'Gemütliche Nacht',
    'drawer.backdropAndActivity': 'Hintergrund & Aktivität',
    'drawer.backdrop': 'Hintergrund',
    'drawer.activity': 'Aktivität',
    'drawer.activityAuto': 'Auto (passend zum Wetter)',
    'drawer.manualEnvironment': 'Manuelle Umgebung',
    'drawer.timeOfDay': 'Tageszeit',
    'drawer.temperature': 'Temperatur',
    'drawer.windSpeed': 'Windgeschwindigkeit',
    'drawer.precipitation': 'Niederschlag',
    'drawer.cloudCover': 'Bewölkung',
    'drawer.condition': 'Wetterlage',
    'drawer.season': 'Jahreszeit',
    'drawer.language': 'Sprache',
    'drawer.pointerParallax': 'Maus-Parallaxe',
    'drawer.reduceMotion': 'Bewegung reduzieren'
  }
} as const satisfies Record<Locale, Record<string, string>>;

export type MessageKey = keyof typeof UI_MESSAGES.en;

export const CONDITION_LABELS: Record<Locale, Record<WeatherCondition, string>> = {
  en: {
    clear: 'Clear Sky',
    'partly-cloudy': 'Partly Cloudy',
    cloudy: 'Cloudy',
    fog: 'Foggy',
    rain: 'Rain',
    snow: 'Snow',
    storm: 'Thunderstorm'
  },
  da: {
    clear: 'Klart vejr',
    'partly-cloudy': 'Delvist skyet',
    cloudy: 'Skyet',
    fog: 'Tåget',
    rain: 'Regn',
    snow: 'Sne',
    storm: 'Tordenvejr'
  },
  de: {
    clear: 'Klarer Himmel',
    'partly-cloudy': 'Teilweise bewölkt',
    cloudy: 'Bewölkt',
    fog: 'Nebelig',
    rain: 'Regen',
    snow: 'Schnee',
    storm: 'Gewitter'
  }
};

export const SEASON_LABELS: Record<Locale, Record<Season, string>> = {
  en: {
    spring: 'Spring',
    summer: 'Summer',
    autumn: 'Autumn',
    winter: 'Winter'
  },
  da: {
    spring: 'Forår',
    summer: 'Sommer',
    autumn: 'Efterår',
    winter: 'Vinter'
  },
  de: {
    spring: 'Frühling',
    summer: 'Sommer',
    autumn: 'Herbst',
    winter: 'Winter'
  }
};

export const BACKDROP_NAMES: Record<Locale, Record<string, string>> = {
  en: {
    'city-rooftops': 'City Rooftops',
    'nordic-meadow': 'Swedish Lake & Cabin',
    'alpine-cafe': 'Alpine Café Terrace'
  },
  da: {
    'city-rooftops': 'Byens tage',
    'nordic-meadow': 'Svensk sø og hytte',
    'alpine-cafe': 'Alpecaféens terrasse'
  },
  de: {
    'city-rooftops': 'Dächer der Stadt',
    'nordic-meadow': 'Schwedischer See & Hütte',
    'alpine-cafe': 'Alpencafé-Terrasse'
  }
};

export const ACTIVITY_NAMES: Record<Locale, Record<string, string>> = {
  en: {
    'lofi-desk-coding': 'Lo-Fi Desk Coding',
    'window-rain-tea': 'Rainy Window Cocoa',
    'storm-watch-window': 'Storm Watch',
    'snowy-window-scarf': 'Snowy Day & Cozy Scarf',
    'lake-campfire': 'Lakeside Campfire',
    'lake-rain-shelter': 'Rainy Timber Shelter',
    'lake-winter-campfire': 'Winter Snow Campfire',
    'alpine-morning-ski': 'Morning Ski Coffee',
    'alpine-winter-snow': 'Snowy Alpine Cocoa',
    'alpine-rain-umbrella': 'Rainy Terrace Umbrella'
  },
  da: {
    'lofi-desk-coding': 'Lo-Fi kodning ved skrivebordet',
    'window-rain-tea': 'Varm kakao i regnvejr',
    'storm-watch-window': 'Storm ved vinduet',
    'snowy-window-scarf': 'Snedag og varmt halstørklæde',
    'lake-campfire': 'Lejrbål ved søen',
    'lake-rain-shelter': 'Shelter i regnvejr',
    'lake-winter-campfire': 'Vinterbål i sneen',
    'alpine-morning-ski': 'Morgenkaffe før ski',
    'alpine-winter-snow': 'Varm kakao i alpesne',
    'alpine-rain-umbrella': 'Parasol i regnvejr'
  },
  de: {
    'lofi-desk-coding': 'Lo-Fi-Coding am Schreibtisch',
    'window-rain-tea': 'Heißer Kakao am Regenfenster',
    'storm-watch-window': 'Sturmwache am Fenster',
    'snowy-window-scarf': 'Schneetag & warmer Schal',
    'lake-campfire': 'Lagerfeuer am See',
    'lake-rain-shelter': 'Holzunterstand im Regen',
    'lake-winter-campfire': 'Winterfeuer im Schnee',
    'alpine-morning-ski': 'Morgenkaffee vor dem Skifahren',
    'alpine-winter-snow': 'Kakao im Alpenschnee',
    'alpine-rain-umbrella': 'Regenschirm auf der Terrasse'
  }
};
