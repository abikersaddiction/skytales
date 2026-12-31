import type { ActivityDefinition, BackdropDefinition, PaletteTokens, WeatherState } from '../types';

export type ByteExpression = 'happy' | 'calm' | 'excited' | 'sleepy' | 'surprised';

interface KeyframePalette {
  sky: [string, string, string, string];
  sun: string;
  sunMid: string;
  sunFade: string;
  cloud: [string, string];
  far1: [string, string];
  far2: [string, string];
  mid1: [string, string];
  mid2: [string, string];
  mid3: [string, string];
  roofLit: [string, string];
  wallL: [string, string, string];
  wallR: [string, string, string];
  ceil: [string, string];
  wood: [string, string];
  woodD: [string, string];
  sill: [string, string, string];
  desk: [string, string, string, string];
  curtainL: [string, string, string, string];
  curtainR: [string, string, string];
  byteHead: [string, string, string, string];
  byteBody: [string, string, string];
  foliage: [string, string];
  lamp: string;
  led: string;
  outline: string;
  beam: number;
  cloudOp: number;
}

export interface LightingOutput {
  cssVars: Record<string, string>;
  skyStops: [string, string, string, string];
  sunColor: string;
  sunMid: string;
  sunFade: string;
  cloudStops: [string, string];
  cloudOpacity: number;
  starsOpacity: number;
  lightsOpacity: number;
  sunbeamOpacity: number;
  isNight: boolean;
  celestialX: number;
  celestialY: number;
  expression: ByteExpression;
  palette: PaletteTokens;
}

const KEYFRAMES: Record<'night' | 'dawn' | 'sunny' | 'dusk' | 'rain' | 'snow', KeyframePalette> = {
  night: {
    sky: ['#0E1728', '#182740', '#243858', '#304769'], sun: '#F2F5FF', sunMid: '#C7D3F0', sunFade: '#334C72',
    cloud: ['#384F70', '#22334C'],
    far1: ['#304462', '#263854'], far2: ['#253651', '#1D2C44'],
    mid1: ['#1E2C42', '#172336'], mid2: ['#182336', '#111A29'], mid3: ['#121A2A', '#0C121E'],
    roofLit: ['#384A63', '#223044'],
    wallL: ['#131B29', '#1A2436', '#212D42'], wallR: ['#172133', '#202C40', '#2A384E'], ceil: ['#0E1520', '#182233'],
    wood: ['#5E402E', '#3D291F'], woodD: ['#3B281E', '#231814'], sill: ['#5A4132', '#7A563E', '#5E4433'],
    desk: ['#4D3526', '#7A5337', '#A47147', '#704B32'],
    curtainL: ['#483024', '#704A35', '#85583D', '#523628'], curtainR: ['#7E543B', '#603F2E', '#3D291F'],
    byteHead: ['#8E99AB', '#BCC6D4', '#DAE0E8', '#FFE4A6'], byteBody: ['#8691A3', '#B8C2D0', '#D4DCE6'],
    foliage: ['#3C6355', '#213B34'], lamp: '#FFC966', led: '#FFE082', outline: '#0B121D', beam: 0.0, cloudOp: 0.28
  },
  dawn: {
    sky: ['#304868', '#967F7C', '#F2AD77', '#FDE2B0'], sun: '#FFF2C8', sunMid: '#FFD699', sunFade: '#F2AE79',
    cloud: ['#FFE9C8', '#DFAD8A'],
    far1: ['#DFB599', '#CD9A7B'], far2: ['#C8967B', '#B07B63'],
    mid1: ['#B3816D', '#916053'], mid2: ['#926557', '#6E4842'], mid3: ['#704C45', '#4D3332'],
    roofLit: ['#DEA883', '#A8725A'],
    wallL: ['#223042', '#2E3F54', '#3B4E63'], wallR: ['#2E4055', '#3B4F65', '#4E5B6B'], ceil: ['#1D2938', '#304154'],
    wood: ['#8E603F', '#613E2A'], woodD: ['#5E3D2B', '#3A241B'], sill: ['#AC744A', '#CE9662', '#B0784E'],
    desk: ['#8D5A38', '#BE804F', '#DAA065', '#B47849'],
    curtainL: ['#7E4B32', '#B87447', '#D28F59', '#8A5337'], curtainR: ['#CE8C57', '#AA693E', '#704129'],
    byteHead: ['#C4C2C2', '#E5DBD0', '#F7EEE0', '#FFE4B5'], byteBody: ['#B6B6B8', '#E2DAD0', '#F4EBD8'],
    foliage: ['#7EA368', '#426142'], lamp: '#FFD882', led: '#FFD15C', outline: '#1A2533', beam: 0.65, cloudOp: 0.78
  },
  sunny: {
    sky: ['#4E8FCE', '#7AB4E6', '#BFE1F9', '#E6F4FE'], sun: '#FFFBEA', sunMid: '#FFF0A8', sunFade: '#D9ECFA',
    cloud: ['#FFFFFF', '#D7E9F7'],
    far1: ['#BBD6EA', '#9FC2DC'], far2: ['#9ABBD5', '#82A6C2'],
    mid1: ['#85A5BF', '#6B8CA6'], mid2: ['#6D8AA3', '#526D85'], mid3: ['#566E84', '#3E5366'],
    roofLit: ['#C9A07B', '#967052'],
    wallL: ['#3F576E', '#4F6980', '#5E7990'], wallR: ['#4B647A', '#5E7990', '#718A9E'], ceil: ['#374D61', '#546E84'],
    wood: ['#A8784E', '#795234'], woodD: ['#785236', '#4E3524'], sill: ['#C8915C', '#E6B57D', '#CA935F'],
    desk: ['#AD7448', '#D69C64', '#EEBE82', '#CE925A'],
    curtainL: ['#9D603B', '#D48F56', '#EAA86A', '#A56740'], curtainR: ['#E6A669', '#C6804B', '#8E5634'],
    byteHead: ['#D3D8DC', '#EFF1EC', '#FAF9F3', '#FFFDF4'], byteBody: ['#C9CDD1', '#EFEFE8', '#FAF8F0'],
    foliage: ['#78B562', '#3F7241'], lamp: '#FFE6A3', led: '#FFD15C', outline: '#233142', beam: 0.72, cloudOp: 0.72
  },
  dusk: {
    sky: ['#2B425E', '#8B7D6B', '#F6B966', '#FDE09E'], sun: '#FFF7CE', sunMid: '#FFE69A', sunFade: '#F9BC68',
    cloud: ['#FFF0C4', '#E7B374'],
    far1: ['#EFC28A', '#DF9E63'], far2: ['#DDA26C', '#C68456'],
    mid1: ['#CC8D5E', '#A86B49'], mid2: ['#B0724E', '#85523D'], mid3: ['#8C5944', '#5E3A32'],
    roofLit: ['#E8B074', '#B0734C'],
    wallL: ['#1F2D3D', '#2A3B4F', '#35485E'], wallR: ['#2A3C50', '#364A5E', '#4B5662'], ceil: ['#1B2736', '#2D3F52'],
    wood: ['#9A6842', '#6B442D'], woodD: ['#6B452F', '#42291E'], sill: ['#B97B48', '#DDA262', '#BE834E'],
    desk: ['#9A623B', '#CC8A50', '#E7AE68', '#C68449'],
    curtainL: ['#8D5132', '#CA7F47', '#E09A58', '#995938'], curtainR: ['#DE9857', '#BC7340', '#7B462B'],
    byteHead: ['#BEB9B0', '#ECE0CA', '#FBF1D9', '#FFDFA0'], byteBody: ['#B0AFB0', '#EBE0CB', '#FBECCF'],
    foliage: ['#8EB068', '#4A6B40'], lamp: '#FFD573', led: '#FFD15C', outline: '#1D2939', beam: 0.92, cloudOp: 0.88
  },
  rain: {
    sky: ['#445464', '#607284', '#8395A7', '#A2B2C2'], sun: '#C7D3DE', sunMid: '#9EB0C0', sunFade: '#7A8D9F',
    cloud: ['#95A6B6', '#697B8C'],
    far1: ['#8D9EAE', '#778899'], far2: ['#768798', '#627384'],
    mid1: ['#637485', '#516171'], mid2: ['#4F5F6F', '#3E4C5C'], mid3: ['#3C4957', '#2B3642'],
    roofLit: ['#7C8791', '#56626E'],
    wallL: ['#1F2936', '#2A3747', '#334254'], wallR: ['#263342', '#324152', '#3D4C5D'], ceil: ['#1A232E', '#2A3644'],
    wood: ['#77543D', '#523829'], woodD: ['#52392B', '#33241C'], sill: ['#7B6150', '#967761', '#7A6050'],
    desk: ['#6E4F3B', '#966A4B', '#B0805A', '#8C6245'],
    curtainL: ['#634638', '#8F634B', '#A37356', '#6C4C3D'], curtainR: ['#9E7055', '#7F5642', '#553A2E'],
    byteHead: ['#AEBAC6', '#D1DBE4', '#E3EBF2', '#F0E6D2'], byteBody: ['#A4B1BE', '#CFD9E3', '#E0E8F0'],
    foliage: ['#5B8263', '#365446'], lamp: '#FFD573', led: '#5CC8FF', outline: '#18222E', beam: 0.08, cloudOp: 0.96
  },
  snow: {
    sky: ['#6582A1', '#8EAAC7', '#C9DDF0', '#EAF2FA'], sun: '#F8FBFF', sunMid: '#DFEBF7', sunFade: '#B8CFE4',
    cloud: ['#FFFFFF', '#CADAE8'],
    far1: ['#CBDBEB', '#B1C5D9'], far2: ['#B0C4D8', '#95ACC3'],
    mid1: ['#94AAC0', '#7B92AA'], mid2: ['#7990A8', '#60768F'], mid3: ['#5F758E', '#485D74'],
    roofLit: ['#EDF4FA', '#C7D8E8'],
    wallL: ['#2A3B4F', '#364A61', '#425972'], wallR: ['#34485E', '#43586E', '#546A80'], ceil: ['#243344', '#384D63'],
    wood: ['#896146', '#5F412F'], woodD: ['#5E412F', '#3B281E'], sill: ['#A68066', '#C89F7E', '#A88268'],
    desk: ['#8A6246', '#B8845B', '#D09D70', '#A87652'],
    curtainL: ['#75503A', '#A8704D', '#BD825B', '#805740'], curtainR: ['#B87E57', '#996444', '#694633'],
    byteHead: ['#C4D2DF', '#E5EEF6', '#F4F8FC', '#FFF8E4'], byteBody: ['#BBC9D6', '#E4EDF5', '#F3F8FC'],
    foliage: ['#6E9292', '#3F5D64'], lamp: '#FFDC85', led: '#52D1FF', outline: '#1E2C3B', beam: 0.16, cloudOp: 0.88
  }
};

function hexToRgb(h: string): [number, number, number] {
  const clean = h.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16)
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function lerpHex(a: string, b: string, t: number): string {
  const u = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * u, g1 + (g2 - g1) * u, b1 + (b2 - b1) * u);
}

function lerpArr<T extends string[]>(a: T, b: T, t: number): T {
  return a.map((c, i) => lerpHex(c, b[i], t)) as T;
}

function blendKeyframes(p0: KeyframePalette, p1: KeyframePalette, u: number): KeyframePalette {
  return {
    sky: lerpArr(p0.sky, p1.sky, u),
    sun: lerpHex(p0.sun, p1.sun, u),
    sunMid: lerpHex(p0.sunMid, p1.sunMid, u),
    sunFade: lerpHex(p0.sunFade, p1.sunFade, u),
    cloud: lerpArr(p0.cloud, p1.cloud, u),
    far1: lerpArr(p0.far1, p1.far1, u),
    far2: lerpArr(p0.far2, p1.far2, u),
    mid1: lerpArr(p0.mid1, p1.mid1, u),
    mid2: lerpArr(p0.mid2, p1.mid2, u),
    mid3: lerpArr(p0.mid3, p1.mid3, u),
    roofLit: lerpArr(p0.roofLit, p1.roofLit, u),
    wallL: lerpArr(p0.wallL, p1.wallL, u),
    wallR: lerpArr(p0.wallR, p1.wallR, u),
    ceil: lerpArr(p0.ceil, p1.ceil, u),
    wood: lerpArr(p0.wood, p1.wood, u),
    woodD: lerpArr(p0.woodD, p1.woodD, u),
    sill: lerpArr(p0.sill, p1.sill, u),
    desk: lerpArr(p0.desk, p1.desk, u),
    curtainL: lerpArr(p0.curtainL, p1.curtainL, u),
    curtainR: lerpArr(p0.curtainR, p1.curtainR, u),
    byteHead: lerpArr(p0.byteHead, p1.byteHead, u),
    byteBody: lerpArr(p0.byteBody, p1.byteBody, u),
    foliage: lerpArr(p0.foliage, p1.foliage, u),
    lamp: lerpHex(p0.lamp, p1.lamp, u),
    led: lerpHex(p0.led, p1.led, u),
    outline: lerpHex(p0.outline, p1.outline, u),
    beam: p0.beam + (p1.beam - p0.beam) * u,
    cloudOp: p0.cloudOp + (p1.cloudOp - p0.cloudOp) * u
  };
}

function sampleByHour(hour: number): KeyframePalette {
  const h = ((hour % 24) + 24) % 24;
  const stops: Array<[number, KeyframePalette]> = [
    [0, KEYFRAMES.night],
    [5.0, KEYFRAMES.night],
    [7.0, KEYFRAMES.dawn],
    [10.5, KEYFRAMES.sunny],
    [15.5, KEYFRAMES.sunny],
    [18.5, KEYFRAMES.dusk],
    [20.8, KEYFRAMES.night],
    [24.0, KEYFRAMES.night]
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, p0] = stops[i];
    const [t1, p1] = stops[i + 1];
    if (h >= t0 && h <= t1) {
      const u = t1 === t0 ? 0 : (h - t0) / (t1 - t0);
      return blendKeyframes(p0, p1, u);
    }
  }
  return KEYFRAMES.dusk;
}

export function resolvePaletteTokens(
  backdrop: BackdropDefinition,
  activity: ActivityDefinition | null,
  weather: WeatherState
): PaletteTokens {
  return {
    ...backdrop.palette.base,
    ...(backdrop.palette.seasonalOverrides?.[weather.season] ?? {}),
    ...(activity?.paletteOverrides ?? {})
  };
}

export function computeLighting(
  backdrop: BackdropDefinition,
  activity: ActivityDefinition | null,
  weather: WeatherState,
  sunAltitudeDeg: number
): LightingOutput {
  const baseTokens = resolvePaletteTokens(backdrop, activity, weather);
  let p = sampleByHour(weather.timeOfDay);

  // Weather mood shift while respecting dark night contrast
  const nightWeight = sunAltitudeDeg < -6 ? 1 : sunAltitudeDeg < 6 ? (6 - sunAltitudeDeg) / 12 : 0;
  if (weather.condition === 'rain' || weather.condition === 'storm') {
    const rainStrength = weather.condition === 'storm' ? 0.92 : 0.78 * (1 - nightWeight * 0.55);
    p = blendKeyframes(p, KEYFRAMES.rain, rainStrength);
    p.led = '#5CC8FF';
    if (weather.condition === 'storm') {
      p.sky = lerpArr(p.sky, ['#1B2635', '#2A394C', '#3C4E63', '#52657A'], 0.55);
      p.outline = '#101822';
    }
  } else if (weather.condition === 'snow') {
    p = blendKeyframes(p, KEYFRAMES.snow, 0.85 * (1 - nightWeight * 0.55));
    p.led = '#52D1FF';
  } else if (weather.condition === 'cloudy' || weather.condition === 'fog') {
    const overcastAmt = weather.condition === 'fog' ? 0.7 : 0.45 * Math.max(0.5, weather.cloudCover);
    p = blendKeyframes(p, KEYFRAMES.rain, overcastAmt * (1 - nightWeight * 0.45));
    p.led = nightWeight > 0.6 ? '#FFE082' : '#5CC8FF';
  }

  // Blend seasonal / activity token overrides subtly
  if (weather.season === 'autumn' && weather.condition !== 'snow') {
    p.foliage = lerpArr(p.foliage, [baseTokens.foliage, '#7C4B2A'], 0.45);
  }
  if (activity?.paletteOverrides?.byteLed) {
    p.led = activity.paletteOverrides.byteLed;
  }

  const isNight = sunAltitudeDeg < -2;
  const hourNorm = isNight
    ? ((weather.timeOfDay >= 20 ? weather.timeOfDay - 20 : weather.timeOfDay + 4) / 10)
    : Math.max(0, Math.min(1, (weather.timeOfDay - 6) / 14));

  const celestialX = backdrop.id === 'city-rooftops' ? 1045 + hourNorm * 575 : 320 + hourNorm * 1280;
  const celestialY = backdrop.id === 'city-rooftops'
    ? 448 - Math.sin(hourNorm * Math.PI) * 268
    : 520 - Math.sin(hourNorm * Math.PI) * 330;

  const starsOpacity = isNight
    ? weather.condition === 'clear' || weather.condition === 'partly-cloudy'
      ? 0.95
      : 0.25
    : sunAltitudeDeg < 4
      ? 0.28
      : 0;

  const weatherDark =
    weather.condition === 'rain' ||
    weather.condition === 'storm' ||
    weather.condition === 'fog' ||
    weather.precipitationIntensity > 0;
  const lightsOpacity = isNight ? 1.0 : sunAltitudeDeg < 14 || weatherDark ? 0.96 : 0.25;

  const beamScale = isNight ? 0 : Math.max(0, Math.sin(hourNorm * Math.PI));
  const sunbeamOpacity = isNight ? 0 : p.beam * (0.48 + 0.52 * (1 - beamScale));

  const expression: ByteExpression =
    weather.condition === 'storm'
      ? 'surprised'
      : weather.condition === 'snow'
        ? 'excited'
        : weather.condition === 'rain' || weather.condition === 'fog'
          ? 'calm'
          : isNight
            ? 'sleepy'
            : 'happy';

  const palette: PaletteTokens = {
    skyTop: p.sky[0],
    skyBottom: p.sky[2],
    sunMoon: p.sun,
    bgFar: p.far1[1],
    bgMid: p.mid2[0],
    bgNear: p.mid3[0],
    ground: baseTokens.ground,
    foliage: p.foliage[0],
    accent: baseTokens.accent,
    shadow: p.wallL[0],
    outline: p.outline,
    lightEmissive: p.lamp,
    byteShell: p.byteHead[2],
    byteLed: p.led
  };

  const cssVars: Record<string, string> = {
    '--sky-top': palette.skyTop,
    '--sky-bottom': palette.skyBottom,
    '--sun-moon': palette.sunMoon,
    '--bg-far': palette.bgFar,
    '--bg-mid': palette.bgMid,
    '--bg-near': palette.bgNear,
    '--ground': palette.ground,
    '--foliage': palette.foliage,
    '--accent': palette.accent,
    '--shadow': palette.shadow,
    '--outline-color': palette.outline,
    '--light-emissive': palette.lightEmissive,
    '--byte-shell': palette.byteShell,
    '--byte-led': palette.byteLed,
    '--wind-tilt': `${(weather.windSpeedMs * weather.windDirection * 1.4).toFixed(1)}px`,
    '--sway-deg': `${Math.min(5.5, 0.4 + weather.windSpeedMs * 0.22).toFixed(2)}deg`,
    '--sway-dur': `${Math.max(1.8, 6.8 - weather.windSpeedMs * 0.22).toFixed(2)}s`,
    // Golden Master derived gradient stops
    '--g-sky-0': p.sky[0],
    '--g-sky-1': p.sky[1],
    '--g-sky-2': p.sky[2],
    '--g-sky-3': p.sky[3],
    '--g-sun-0': p.sun,
    '--g-sun-1': p.sunMid,
    '--g-sun-2': p.sunFade,
    '--g-sun-3': p.sky[2],
    '--g-cld-0': p.cloud[0],
    '--g-cld-1': p.cloud[1],
    '--g-f1-0': p.far1[0],
    '--g-f1-1': p.far1[1],
    '--g-f2-0': p.far2[0],
    '--g-f2-1': p.far2[1],
    '--g-m1-0': p.mid1[0],
    '--g-m1-1': p.mid1[1],
    '--g-m2-0': p.mid2[0],
    '--g-m2-1': p.mid2[1],
    '--g-m3-0': p.mid3[0],
    '--g-m3-1': p.mid3[1],
    '--g-rl-0': p.roofLit[0],
    '--g-rl-1': p.roofLit[1],
    '--g-wl-0': p.wallL[0],
    '--g-wl-1': p.wallL[1],
    '--g-wl-2': p.wallL[2],
    '--g-wr-0': p.wallR[0],
    '--g-wr-1': p.wallR[1],
    '--g-wr-2': p.wallR[2],
    '--g-ceil-0': p.ceil[0],
    '--g-ceil-1': p.ceil[1],
    '--g-wd-0': p.wood[0],
    '--g-wd-1': p.wood[1],
    '--g-wdd-0': p.woodD[0],
    '--g-wdd-1': p.woodD[1],
    '--g-sil-0': p.sill[0],
    '--g-sil-1': p.sill[1],
    '--g-sil-2': p.sill[2],
    '--g-dk-0': p.desk[0],
    '--g-dk-1': p.desk[1],
    '--g-dk-2': p.desk[2],
    '--g-dk-3': p.desk[3],
    '--g-ct-0': p.curtainL[0],
    '--g-ct-1': p.curtainL[1],
    '--g-ct-2': p.curtainL[2],
    '--g-ct-3': p.curtainL[3],
    '--g-ctr-0': p.curtainR[0],
    '--g-ctr-1': p.curtainR[1],
    '--g-ctr-2': p.curtainR[2],
    '--g-bh-0': p.byteHead[0],
    '--g-bh-1': p.byteHead[1],
    '--g-bh-2': p.byteHead[2],
    '--g-bh-3': p.byteHead[3],
    '--g-bb-0': p.byteBody[0],
    '--g-bb-1': p.byteBody[1],
    '--g-bb-2': p.byteBody[2],
    '--g-fl-0': p.foliage[0],
    '--g-fl-1': p.foliage[1],
    '--g-lh-0': p.led,
    '--g-lh-1': p.led,
    '--g-lpl-0': p.lamp,
    '--g-lpl-1': p.lamp,
    '--g-lpl-2': p.lamp,
    '--g-bhg-0': '#FFF9DB',
    '--g-bhg-1': p.lamp,
    '--g-bhg-2': p.lamp,
    '--g-sb-0': p.sun,
    '--g-sb-1': p.lamp,
    '--g-sb-2': p.sky[2]
  };

  return {
    cssVars,
    skyStops: p.sky,
    sunColor: p.sun,
    sunMid: p.sunMid,
    sunFade: p.sunFade,
    cloudStops: p.cloud,
    cloudOpacity: Math.max(0.25, Math.min(1, p.cloudOp * (0.55 + 0.45 * weather.cloudCover))),
    starsOpacity,
    lightsOpacity,
    sunbeamOpacity,
    isNight,
    celestialX,
    celestialY,
    expression,
    palette
  };
}
