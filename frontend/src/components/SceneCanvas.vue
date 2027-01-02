<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ActivityDefinition, BackdropDefinition, WeatherState } from '../types';
import { computeLighting } from '../engine/lighting';
import { createParticleController } from '../engine/particleEngine';

const props = defineProps<{
  backdrop: BackdropDefinition | null;
  activity: ActivityDefinition | null;
  weather: WeatherState;
  sunAltitudeDeg: number;
  moonPhase: number;
  reducedMotion: boolean;
  parallaxEnabled: boolean;
}>();

const stageRef = ref<HTMLElement | null>(null);
const weatherCanvasRef = ref<HTMLCanvasElement | null>(null);
const frontWeatherCanvasRef = ref<HTMLCanvasElement | null>(null);
const motesCanvasRef = ref<HTMLCanvasElement | null>(null);

const pointerX = ref(0);
const pointerY = ref(0);
const isMobilePortrait = ref(false);
const blinkClosed = ref(false);

let blinkTimer: number | null = null;
let particles: ReturnType<typeof createParticleController> | null = null;

const lighting = computed(() => {
  if (!props.backdrop) return null;
  return computeLighting(props.backdrop, props.activity, props.weather, props.sunAltitudeDeg);
});

const effectiveViewBox = computed(() => {
  if (!props.backdrop) return '0 0 1920 1080';
  const vp = props.backdrop.viewport;
  if (isMobilePortrait.value) {
    return `${vp.safeZone.x} ${vp.safeZone.y} ${vp.safeZone.width} ${vp.safeZone.height}`;
  }
  return `0 0 ${vp.width} ${vp.height}`;
});

const effectivePreserveAspectRatio = computed(() =>
  isMobilePortrait.value ? 'xMidYMid meet' : 'xMidYMid slice'
);

// Merge backdrop and activity layers, allowing activity foreground-frame to override backdrop foreground-frame.
const composedLayers = computed(() => {
  if (!props.backdrop) return [];
  const activityHasFg = props.activity?.layers.some((l) => l.role === 'foreground-frame') ?? false;
  const backdropLayers = props.backdrop.layers.filter((l) => !(activityHasFg && l.role === 'foreground-frame'));
  const activityLayers = props.activity?.layers ?? [];
  return [...backdropLayers, ...activityLayers].sort((a, b) => a.zIndex - b.zIndex);
});

const backgroundLayers = computed(() => composedLayers.value.filter((l) => l.zIndex < 25));
const midForegroundLayers = computed(() => composedLayers.value.filter((l) => l.zIndex >= 25 && l.zIndex < 40));
const topForegroundLayers = computed(() => composedLayers.value.filter((l) => l.zIndex >= 40));

// Detect window-cutout (glass) or shelter-cutout (open timber frame) polygon so weather clips cleanly behind it.
const cutoutInfo = computed<{ kind: 'window' | 'shelter'; points: string } | null>(() => {
  for (const layer of props.activity?.layers ?? []) {
    const winMatch = layer.svg.match(/id="window-cutout"[^>]*points="([^"]+)"/);
    if (winMatch) return { kind: 'window', points: winMatch[1] };
    const shelterMatch = layer.svg.match(/id="shelter-cutout"[^>]*points="([^"]+)"/);
    if (shelterMatch) return { kind: 'shelter', points: shelterMatch[1] };
  }
  return null;
});

const windowCutoutPoints = computed<string | null>(() => cutoutInfo.value?.points ?? null);
const cutoutKind = computed<'window' | 'shelter' | null>(() => cutoutInfo.value?.kind ?? null);
const isInterior = computed(() => cutoutKind.value !== null);
const hasWindowGlass = computed(() => cutoutKind.value === 'window');

const moonShadowOffsetX = computed(() => {
  // phase 0 = new moon, 0.5 = full moon
  const d = (props.moonPhase - 0.5) * 2;
  return (d * 68).toFixed(1);
});

function layerTransformStyle(depth: number): Record<string, string> {
  if (!props.parallaxEnabled || props.reducedMotion || isMobilePortrait.value) {
    return { transform: 'translate3d(0, 0, 0)' };
  }
  const tx = (-pointerX.value * depth * 24).toFixed(1);
  const ty = (-pointerY.value * depth * 12).toFixed(1);
  return { transform: `translate3d(${tx}px, ${ty}px, 0)` };
}

function handlePointerMove(event: PointerEvent) {
  if (!stageRef.value || props.reducedMotion || !props.parallaxEnabled) return;
  const rect = stageRef.value.getBoundingClientRect();
  pointerX.value = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
  pointerY.value = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
}

function handlePointerLeave() {
  pointerX.value = 0;
  pointerY.value = 0;
}

function syncDynamicSvgElements() {
  const stage = stageRef.value;
  const light = lighting.value;
  if (!stage || !light) return;

  // Apply dynamic opacity to emissive #lights groups and sunbeams inside injected SVGs
  stage.querySelectorAll<SVGElement>('#lights, [data-lights]').forEach((el) => {
    if (el.dataset.lights === 'byte-led') {
      el.style.opacity = '1';
      return;
    }
    const baseScale =
      el.dataset.lights === 'lamp-cone'
        ? 0.58
        : el.dataset.lights === 'lamp-halo'
          ? 0.6
          : el.dataset.lights === 'lantern'
            ? 0.92
            : 1;
    el.style.opacity = String(light.lightsOpacity * baseScale);
    el.style.transition = 'opacity 0.4s ease';
  });

  // Toggle winter snow overlays inside Swedish Lake and Alpine Café backdrops without swapping assets
  const isWinter =
    props.weather.condition === 'snow' ||
    props.activity?.id === 'lake-winter-campfire' ||
    props.activity?.id === 'alpine-winter-snow';
  stage.querySelectorAll<SVGElement>('[data-snow-cap]').forEach((el) => {
    el.setAttribute('opacity', isWinter ? '1' : '0');
  });

  // Light morning snow dusting stays visible in dry/clear/dusk/night moods and hides in rain/storm
  const isRainy =
    props.weather.condition === 'rain' ||
    props.weather.condition === 'storm' ||
    props.activity?.id === 'alpine-rain-umbrella';
  stage.querySelectorAll<SVGElement>('[data-dry-snow]').forEach((el) => {
    el.setAttribute('opacity', isRainy || isWinter ? '0' : '1');
  });

  const lakeSunReflect = stage.querySelector<SVGElement>('#lake-sun-reflect');
  if (lakeSunReflect) {
    const refl =
      props.weather.condition === 'storm'
        ? 0
        : props.weather.condition === 'rain'
          ? 0.08
          : props.weather.condition === 'snow'
            ? 0.14
            : props.weather.condition === 'cloudy' || props.weather.condition === 'fog'
              ? 0.22
              : light.isNight
                ? 0.56
                : 0.76;
    lakeSunReflect.setAttribute('opacity', String(refl));
  }

  const reflectWins = stage.querySelector<SVGElement>('#reflect-cabin-wins');
  if (reflectWins) {
    reflectWins.setAttribute('opacity', String(0.35 + light.lightsOpacity * 0.65));
  }

  stage.querySelectorAll<SVGElement>('[data-sunbeam="primary"]').forEach((el) => {
    el.style.opacity = String(light.sunbeamOpacity);
    el.style.transition = 'opacity 0.4s ease';
  });
  stage.querySelectorAll<SVGElement>('[data-sunbeam="secondary"]').forEach((el) => {
    el.style.opacity = String(light.sunbeamOpacity * 0.55);
    el.style.transition = 'opacity 0.4s ease';
  });

  const rimL = stage.querySelector<SVGElement>('#curtain-rim-l');
  if (rimL) rimL.style.opacity = String(Math.max(0.08, light.sunbeamOpacity * 0.78));
  const rimR = stage.querySelector<SVGElement>('#curtain-rim-r');
  if (rimR) rimR.style.opacity = String(Math.max(0.08, light.sunbeamOpacity * 0.72));
  const byteRim = stage.querySelector<SVGElement>('#byte-rim-light');
  if (byteRim) byteRim.style.opacity = String(Math.max(0.18, light.sunbeamOpacity * 0.8));
  const deskPool = stage.querySelector<SVGElement>('#desk-lamp-pool');
  if (deskPool) deskPool.style.opacity = String(light.lightsOpacity * 0.88);
  const wallGlow = stage.querySelector<SVGElement>('#wall-warm-glow');
  if (wallGlow) wallGlow.style.opacity = String(light.lightsOpacity * 0.24);
  const ledHalo = stage.querySelector<SVGElement>('#byte-led-halo');
  if (ledHalo) ledHalo.style.opacity = String(light.isNight ? 0.58 : 0.34);

  // Sync Byte's LED eyes & mouth expression relative to the active activity's own visor coordinates.
  const eyeScaleMap: Record<string, number> = {
    sleepy: 0.38,
    calm: 0.82,
    excited: 1.04,
    surprised: 0.92,
    happy: 1.0
  };
  const scale = eyeScaleMap[light.expression] ?? 1.0;

  stage.querySelectorAll<SVGElement>('#eye-left, #eye-right').forEach((eye) => {
    if (!eye.dataset.baseY) {
      eye.dataset.baseY = eye.getAttribute('y') ?? '0';
      eye.dataset.baseH = eye.getAttribute('height') ?? '60';
      eye.dataset.baseRx = eye.getAttribute('rx') ?? '16';
    }
    const baseY = parseFloat(eye.dataset.baseY ?? '0');
    const baseH = parseFloat(eye.dataset.baseH ?? '60');
    const baseRx = parseFloat(eye.dataset.baseRx ?? '16');
    const centerY = baseY + baseH / 2;

    if (blinkClosed.value) {
      const h = Math.min(8, baseH);
      eye.setAttribute('y', (centerY - h / 2).toFixed(1));
      eye.setAttribute('height', h.toFixed(1));
      eye.setAttribute('rx', (h / 2).toFixed(1));
    } else {
      const h = Math.max(8, baseH * scale);
      eye.setAttribute('y', (centerY - h / 2).toFixed(1));
      eye.setAttribute('height', h.toFixed(1));
      eye.setAttribute('rx', Math.min(baseRx, h / 2).toFixed(1));
    }
  });

  const mouth = stage.querySelector<SVGElement>('#byte-mouth');
  if (mouth) {
    if (!mouth.dataset.baseD) {
      mouth.dataset.baseD = mouth.getAttribute('d') ?? '';
    }
    const baseD = mouth.dataset.baseD ?? '';
    if (baseD.includes('674,')) {
      const cityMouths: Record<string, string> = {
        sleepy: 'M 636,496 Q 674,514 712,496',
        calm: 'M 632,494 Q 674,518 716,494',
        excited: 'M 620,488 Q 674,540 728,488',
        surprised: 'M 654,504 Q 674,486 694,504 Q 674,522 654,504',
        happy: 'M 628,492 Q 674,530 720,492'
      };
      mouth.setAttribute('d', cityMouths[light.expression] ?? baseD);
    } else if (baseD.includes('960,')) {
      const meadowMouths: Record<string, string> = {
        sleepy: 'M 928,628 Q 960,642 992,628',
        calm: 'M 926,626 Q 960,646 994,626',
        excited: 'M 918,622 Q 960,660 1002,622',
        surprised: 'M 944,632 Q 960,616 976,632 Q 960,648 944,632',
        happy: 'M 922,626 Q 960,656 998,626'
      };
      mouth.setAttribute('d', meadowMouths[light.expression] ?? baseD);
    } else if (baseD.includes('842,')) {
      const alpineMouths: Record<string, string> = {
        sleepy: 'M 822,624 Q 842,632 864,622',
        calm: 'M 820,624 Q 842,636 866,622',
        excited: 'M 816,622 Q 842,648 870,618',
        surprised: 'M 832,626 Q 842,614 854,624 Q 842,638 832,626',
        happy: 'M 818,624 Q 842,642 868,620'
      };
      mouth.setAttribute('d', alpineMouths[light.expression] ?? baseD);
    } else {
      mouth.setAttribute('d', baseD);
    }
  }

  // Enforce mobile safeZone viewBox and aspect-ratio fit on dynamically injected SVG elements
  stage.querySelectorAll<SVGSVGElement>('.injected-layer-svg svg').forEach((svg) => {
    svg.setAttribute('viewBox', effectiveViewBox.value);
    svg.setAttribute('preserveAspectRatio', effectivePreserveAspectRatio.value);
  });
}

function updateMedia() {
  isMobilePortrait.value = window.innerHeight > window.innerWidth * 1.1;
  syncDynamicSvgElements();
}

function scheduleBlink() {
  const delay = 3400 + Math.random() * 2600;
  blinkTimer = window.setTimeout(() => {
    if (!props.reducedMotion) {
      blinkClosed.value = true;
      syncDynamicSvgElements();
      window.setTimeout(() => {
        blinkClosed.value = false;
        syncDynamicSvgElements();
      }, 140);
    }
    scheduleBlink();
  }, delay);
}

function syncParticles() {
  if (!particles || !lighting.value) return;
  const hasCampfire = Boolean(stageRef.value?.querySelector('#campfire-group'));
  const hasLakeWater = props.backdrop?.id === 'nordic-meadow';
  particles.update({
    condition: props.weather.condition,
    intensity: props.weather.precipitationIntensity,
    windSpeedMs: props.weather.windSpeedMs,
    windDirection: props.weather.windDirection,
    sunbeamOpacity: lighting.value.sunbeamOpacity,
    reducedMotion: props.reducedMotion,
    isInterior: isInterior.value,
    cutoutKind: cutoutKind.value,
    hasCampfire,
    hasLakeWater
  });
}

watch(
  [lighting, composedLayers, effectiveViewBox, effectivePreserveAspectRatio],
  () => {
    requestAnimationFrame(() => {
      syncDynamicSvgElements();
      syncParticles();
    });
  },
  { flush: 'post', deep: true }
);

watch(
  () => [props.weather, lighting.value, props.reducedMotion, cutoutKind.value, props.activity?.id, props.backdrop?.id] as const,
  () => {
    requestAnimationFrame(syncParticles);
  },
  { deep: true }
);

onMounted(() => {
  updateMedia();
  window.addEventListener('resize', updateMedia);
  if (weatherCanvasRef.value) {
    particles = createParticleController(
      weatherCanvasRef.value,
      motesCanvasRef.value,
      frontWeatherCanvasRef.value
    );
    syncParticles();
    particles.start();
  }
  scheduleBlink();
  requestAnimationFrame(() => {
    syncDynamicSvgElements();
    syncParticles();
  });
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateMedia);
  if (blinkTimer !== null) window.clearTimeout(blinkTimer);
  particles?.destroy();
});
</script>

<template>
  <div
    ref="stageRef"
    class="scene-stage"
    :class="{ 'reduced-motion': reducedMotion, 'is-mobile-portrait': isMobilePortrait }"
    :style="lighting?.cssVars"
    @pointermove="handlePointerMove"
    @pointerleave="handlePointerLeave"
  >
    <!-- Layer 0: Procedural Skybox -->
    <div class="scene-layer" :style="{ zIndex: 0, ...layerTransformStyle(0.04) }">
      <svg class="stage-svg" :viewBox="effectiveViewBox" :preserveAspectRatio="effectivePreserveAspectRatio" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="st-skyGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1080">
            <stop offset="0%" :stop-color="lighting?.skyStops[0] ?? '#2B425E'" />
            <stop offset="46%" :stop-color="lighting?.skyStops[1] ?? '#8B7D6B'" />
            <stop offset="74%" :stop-color="lighting?.skyStops[2] ?? '#F6B966'" />
            <stop offset="100%" :stop-color="lighting?.skyStops[3] ?? '#FDE09E'" />
          </linearGradient>
          <radialGradient id="st-sunHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" :stop-color="lighting?.sunColor ?? '#FFF7CE'" stop-opacity="1" />
            <stop offset="22%" :stop-color="lighting?.sunMid ?? '#FFE69A'" stop-opacity="0.72" />
            <stop offset="56%" :stop-color="lighting?.sunFade ?? '#F9BC68'" stop-opacity="0.28" />
            <stop offset="100%" :stop-color="lighting?.skyStops[2] ?? '#F7BA63'" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="st-cloudGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="lighting?.cloudStops[0] ?? '#FFF0C4'" />
            <stop offset="100%" :stop-color="lighting?.cloudStops[1] ?? '#E7B374'" />
          </linearGradient>
          <filter id="st-celestialBloom" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="b1" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="11" result="b2" />
            <feMerge><feMergeNode in="b2" /><feMergeNode in="b1" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="st-paperGrain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="2" seed="7" result="noise" />
            <feColorMatrix type="saturate" values="0" in="noise" result="mono" />
          </filter>
          <clipPath v-if="windowCutoutPoints" id="st-windowClip">
            <polygon :points="windowCutoutPoints" />
          </clipPath>
          <mask id="st-moonMask" maskUnits="userSpaceOnUse" x="-90" y="-90" width="180" height="180">
            <rect x="-90" y="-90" width="180" height="180" fill="#ffffff" />
            <circle :cx="moonShadowOffsetX" cy="-16" r="56" fill="#000000" />
          </mask>
        </defs>

        <rect width="1920" height="1080" fill="url(#st-skyGrad)" />

        <g :opacity="lighting?.starsOpacity ?? 0" fill="#FFF9E6" style="transition: opacity 0.45s ease;">
          <circle cx="240" cy="145" r="2.2" />
          <circle cx="420" cy="195" r="1.8" />
          <circle cx="620" cy="128" r="2.4" />
          <circle cx="820" cy="182" r="1.7" />
          <circle cx="1040" cy="175" r="2.2" />
          <circle cx="1145" cy="136" r="1.7" />
          <circle cx="1230" cy="192" r="2.6" />
          <circle cx="1340" cy="128" r="1.8" />
          <circle cx="1445" cy="158" r="2.4" />
          <circle cx="1555" cy="118" r="2.8" />
          <circle cx="1648" cy="172" r="1.7" />
          <circle cx="1692" cy="132" r="2.2" />
          <circle cx="1498" cy="222" r="1.5" />
          <circle cx="1192" cy="240" r="1.4" />
          <circle cx="1062" cy="260" r="1.6" />
          <circle cx="1790" cy="160" r="2.0" />
        </g>

        <g v-if="(lighting?.starsOpacity ?? 0) > 0.01" fill="url(#st-skyGrad)">
          <g class="cloud-drift-slow">
            <path d="M 180 240 Q 240 190 320 212 Q 390 164 472 198 Q 530 182 560 240 Z" />
            <path d="M 960 250 Q 1005 202 1085 218 Q 1140 168 1228 198 Q 1295 178 1345 218 Q 1390 215 1412 250 Z" />
          </g>
          <g class="cloud-drift-med">
            <path d="M 590 210 Q 650 155 735 174 Q 805 130 885 168 Q 925 166 955 210 Z" />
            <path d="M 1310 198 Q 1368 138 1455 158 Q 1525 98 1622 134 Q 1692 106 1756 158 Q 1800 156 1824 198 Z" />
          </g>
          <g class="cloud-drift-slow">
            <path d="M 1030 338 Q 1078 308 1138 318 Q 1178 292 1228 316 Q 1265 314 1292 338 Z" />
          </g>
        </g>

        <g
          :transform="`translate(${(lighting?.celestialX ?? 1418).toFixed(1)}, ${(lighting?.celestialY ?? 424).toFixed(1)})`"
          :opacity="lighting?.celestialOpacity ?? 1"
          style="transition: opacity 0.45s ease;"
        >
          <circle cx="0" cy="0" r="260" fill="url(#st-sunHalo)" :opacity="lighting?.isNight ? 0.36 : 1" />
          <g filter="url(#st-celestialBloom)">
            <circle
              cx="0"
              cy="0"
              r="68"
              :fill="lighting?.sunColor ?? '#FFF7CE'"
              :mask="lighting?.isNight ? 'url(#st-moonMask)' : undefined"
            />
          </g>
        </g>

        <g :opacity="lighting?.cloudOpacity ?? 0.85" style="transition: opacity 0.4s ease;">
          <g class="cloud-drift-slow">
            <path d="M 180 240 Q 240 190 320 212 Q 390 164 472 198 Q 530 182 560 240 Z" fill="url(#st-cloudGrad)" opacity="0.72" />
            <path d="M 960 250 Q 1005 202 1085 218 Q 1140 168 1228 198 Q 1295 178 1345 218 Q 1390 215 1412 250 Z" fill="url(#st-cloudGrad)" opacity="0.85" />
          </g>
          <g class="cloud-drift-med">
            <path d="M 590 210 Q 650 155 735 174 Q 805 130 885 168 Q 925 166 955 210 Z" fill="url(#st-cloudGrad)" opacity="0.65" />
            <path d="M 1310 198 Q 1368 138 1455 158 Q 1525 98 1622 134 Q 1692 106 1756 158 Q 1800 156 1824 198 Z" fill="url(#st-cloudGrad)" opacity="0.92" />
          </g>
          <g class="cloud-drift-slow">
            <path d="M 1030 338 Q 1078 308 1138 318 Q 1178 292 1228 316 Q 1265 314 1292 338 Z" fill="url(#st-cloudGrad)" opacity="0.62" />
          </g>
        </g>
      </svg>
    </div>

    <!-- Background Layers (zIndex < 25) -->
    <div
      v-for="layer in backgroundLayers"
      :key="`${backdrop?.id}-${layer.id}`"
      class="scene-layer injected-layer-svg"
      :style="{ zIndex: layer.zIndex, ...layerTransformStyle(layer.parallaxDepth) }"
      v-html="layer.svg"
    />

    <!-- Weather Particle Engine (clipped to window-cutout via SVG viewBox for exact aspect-ratio alignment!) -->
    <div
      class="scene-layer"
      :style="{
        zIndex: 25,
        ...layerTransformStyle(isInterior ? 0.44 : 0.42)
      }"
    >
      <svg
        class="stage-svg"
        :viewBox="effectiveViewBox"
        :preserveAspectRatio="effectivePreserveAspectRatio"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs v-if="windowCutoutPoints">
          <clipPath id="st-canvasWindowClip">
            <polygon :points="windowCutoutPoints" />
          </clipPath>
        </defs>
        <g :clip-path="windowCutoutPoints ? 'url(#st-canvasWindowClip)' : undefined">
          <foreignObject x="0" y="0" width="1920" height="1080">
            <canvas
              ref="weatherCanvasRef"
              width="1920"
              height="1080"
              class="weather-canvas"
            />
          </foreignObject>
        </g>
      </svg>
    </div>

    <!-- Focus Layers (25 <= zIndex < 40) -->
    <div
      v-for="layer in midForegroundLayers"
      :key="`${activity?.id ?? backdrop?.id}-${layer.id}`"
      class="scene-layer injected-layer-svg"
      :style="{ zIndex: layer.zIndex, ...layerTransformStyle(layer.parallaxDepth) }"
      v-html="layer.svg"
    />

    <!-- Indoor Sunlit Dust Motes (glass window scenes only) -->
    <div v-if="hasWindowGlass" class="scene-layer" :style="{ zIndex: 36, ...layerTransformStyle(0.74) }">
      <canvas ref="motesCanvasRef" width="960" height="540" class="motes-canvas" />
    </div>

    <!-- Foreground Weather & Campfire Ember Engine (zIndex 40, in front of Byte & behind foreground frame) -->
    <div
      class="scene-layer"
      :style="{
        zIndex: 40,
        ...layerTransformStyle(isInterior ? 0.44 : 0.45)
      }"
    >
      <svg
        class="stage-svg"
        :viewBox="effectiveViewBox"
        :preserveAspectRatio="effectivePreserveAspectRatio"
        xmlns="http://www.w3.org/2000/svg"
      >
        <foreignObject x="0" y="0" width="1920" height="1080">
          <canvas
            ref="frontWeatherCanvasRef"
            width="1920"
            height="1080"
            class="weather-canvas"
          />
        </foreignObject>
      </svg>
    </div>

    <!-- Foreground Frame Layers (zIndex >= 40) -->
    <div
      v-for="layer in topForegroundLayers"
      :key="`${activity?.id ?? backdrop?.id}-${layer.id}`"
      class="scene-layer injected-layer-svg"
      :style="{ zIndex: layer.zIndex, ...layerTransformStyle(layer.parallaxDepth) }"
      v-html="layer.svg"
    />

    <!-- Subtle Lo-Fi Paper Grain -->
    <div class="grain-overlay" aria-hidden="true">
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" filter="url(#st-paperGrain)" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.scene-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #1B2736;
  user-select: none;
}

.scene-stage.is-mobile-portrait {
  background: linear-gradient(
    180deg,
    var(--sky-top, #1B2736) 0%,
    var(--shadow, #1B2736) 52%,
    var(--outline-color, #111A28) 100%
  );
}

.scene-layer {
  position: absolute;
  inset: -2.2%;
  width: 104.4%;
  height: 104.4%;
  pointer-events: none;
  will-change: transform;
  transition: transform 0.12s ease-out;
}

.scene-layer :deep(svg),
.stage-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.weather-canvas,
.motes-canvas {
  width: 100%;
  height: 100%;
  display: block;
}

.grain-overlay {
  position: absolute;
  inset: 0;
  z-index: 55;
  pointer-events: none;
  opacity: 0.08;
  mix-blend-mode: soft-light;
}

/* Global keyframes for scene SVG groups */
:deep(.cloud-drift-slow) {
  animation: cloudDrift 52s ease-in-out infinite;
}
:deep(.cloud-drift-med) {
  animation: cloudDrift 36s ease-in-out reverse infinite;
}
:deep(.steam-1) { animation: steamFloat 3.6s ease-in-out infinite; }
:deep(.steam-2) { animation: steamFloat 3.6s ease-in-out 1.2s infinite; }
:deep(.steam-3) { animation: steamFloat 3.6s ease-in-out 2.4s infinite; }
:deep(.smoke-1) { animation: smokeCurl 6.8s ease-out infinite; transform-box: fill-box; transform-origin: center; }
:deep(.smoke-2) { animation: smokeCurl 6.8s ease-out 2.2s infinite; transform-box: fill-box; transform-origin: center; }
:deep(.smoke-3) { animation: smokeCurl 6.8s ease-out 4.4s infinite; transform-box: fill-box; transform-origin: center; }
:deep(.sway-bottom) { transform-box: fill-box; transform-origin: bottom center; animation: swayGentle var(--sway-dur, 5s) ease-in-out infinite; }
:deep(.sway-top) { transform-box: fill-box; transform-origin: top center; animation: swayGentle var(--sway-dur, 6.2s) ease-in-out infinite; }
:deep(#byte-breathe),
:deep(#byte-open-breathe),
:deep(#byte-shelter-breathe) {
  transform-box: fill-box;
  transform-origin: center center;
  animation: byteBreathe 4.2s ease-in-out infinite;
}
:deep(.flame-a) { transform-box: fill-box; transform-origin: bottom center; animation: flameFlickerA 0.72s ease-in-out infinite; }
:deep(.flame-b) { transform-box: fill-box; transform-origin: bottom center; animation: flameFlickerB 0.54s ease-in-out infinite; }
:deep(.fire-glow-pulse) { transform-box: fill-box; transform-origin: center; animation: fireGlowPulse 1.6s ease-in-out infinite; }
:deep(.drip-1) { animation: dripFall 1.45s cubic-bezier(0.4, 0, 1, 1) infinite; }
:deep(.drip-2) { animation: dripFall 1.7s cubic-bezier(0.4, 0, 1, 1) 0.45s infinite; }
:deep(.drip-3) { animation: dripFall 1.3s cubic-bezier(0.4, 0, 1, 1) 0.85s infinite; }
:deep(.drip-4) { animation: dripFall 1.6s cubic-bezier(0.4, 0, 1, 1) 0.2s infinite; }
:deep(.drip-5) { animation: dripFall 1.5s cubic-bezier(0.4, 0, 1, 1) 1.05s infinite; }
:deep(#hanging-lantern) { transform-origin: 734px 274px; animation: lanternSway 4.8s ease-in-out infinite; }
:deep(.shimmer-1) { animation: waterShimmer 4.5s ease-in-out infinite; }
:deep(.shimmer-2) { animation: waterShimmer 5.6s ease-in-out 1.4s infinite; }

.reduced-motion :deep(.cloud-drift-slow),
.reduced-motion :deep(.cloud-drift-med),
.reduced-motion :deep(.steam-1),
.reduced-motion :deep(.steam-2),
.reduced-motion :deep(.steam-3),
.reduced-motion :deep(.smoke-1),
.reduced-motion :deep(.smoke-2),
.reduced-motion :deep(.smoke-3),
.reduced-motion :deep(.sway-bottom),
.reduced-motion :deep(.sway-top),
.reduced-motion :deep(#byte-breathe),
.reduced-motion :deep(#byte-open-breathe),
.reduced-motion :deep(#byte-shelter-breathe),
.reduced-motion :deep(.flame-a),
.reduced-motion :deep(.flame-b),
.reduced-motion :deep(.fire-glow-pulse),
.reduced-motion :deep(.drip-1),
.reduced-motion :deep(.drip-2),
.reduced-motion :deep(.drip-3),
.reduced-motion :deep(.drip-4),
.reduced-motion :deep(.drip-5),
.reduced-motion :deep(#hanging-lantern),
.reduced-motion :deep(.shimmer-1),
.reduced-motion :deep(.shimmer-2) {
  animation: none !important;
}

@media (max-aspect-ratio: 10/11) {
  .scene-layer {
    inset: 0;
    width: 100%;
    height: 100%;
  }
}

@keyframes cloudDrift {
  0%, 100% { transform: translateX(-46px); }
  50% { transform: translateX(46px); }
}

@keyframes steamFloat {
  0% { transform: translateY(2px) translateX(0px); opacity: 0; }
  22% { opacity: 0.62; }
  72% { opacity: 0.32; }
  100% { transform: translateY(-44px) translateX(calc(8px + var(--wind-tilt, 0px))); opacity: 0; }
}

@keyframes smokeCurl {
  0% { transform: translate(0, 0) scale(0.65); opacity: 0; }
  18% { opacity: 0.44; }
  70% { opacity: 0.22; }
  100% { transform: translate(calc(-26px - var(--wind-tilt, 0px) * 2.4), -98px) scale(1.85); opacity: 0; }
}

@keyframes swayGentle {
  0%, 100% { transform: rotate(calc(var(--sway-deg, 1.3deg) * -1)); }
  50% { transform: rotate(var(--sway-deg, 1.3deg)); }
}

@keyframes byteBreathe {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-2.6px); }
}

@keyframes flameFlickerA {
  0%, 100% { transform: scaleY(1) skewX(0deg); }
  28% { transform: scaleY(1.08) skewX(-2.6deg); }
  62% { transform: scaleY(0.94) skewX(2.4deg); }
}

@keyframes flameFlickerB {
  0%, 100% { transform: scaleY(1) skewX(0deg); }
  35% { transform: scaleY(0.92) skewX(3.2deg); }
  72% { transform: scaleY(1.11) skewX(-2.8deg); }
}

@keyframes fireGlowPulse {
  0%, 100% { opacity: 0.88; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.05); }
}

@keyframes dripFall {
  0% { transform: translateY(0); opacity: 0; }
  14% { opacity: 0.92; }
  82% { opacity: 0.7; }
  100% { transform: translateY(155px); opacity: 0; }
}

@keyframes lanternSway {
  0%, 100% { transform: rotate(-2.2deg); }
  50% { transform: rotate(2.2deg); }
}

@keyframes waterShimmer {
  0%, 100% { opacity: 0.32; transform: translateX(0px); }
  50% { opacity: 0.62; transform: translateX(10px); }
}
</style>
