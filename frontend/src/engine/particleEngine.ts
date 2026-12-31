import type { WeatherCondition } from '../types';

interface Drop {
  x: number;
  y: number;
  len: number;
  r: number;
  speed: number;
  wobble: number;
}

interface GlassBead {
  x: number;
  y: number;
  r: number;
  slideSpeed: number;
  paused: number;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
}

interface Ember {
  x: number;
  y: number;
  vy: number;
  r: number;
  phase: number;
  life: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  speed: number;
}

export type CutoutKind = 'window' | 'shelter' | null;

export interface ParticleState {
  condition: WeatherCondition;
  intensity: number;
  windSpeedMs: number;
  windDirection: number;
  sunbeamOpacity: number;
  reducedMotion: boolean;
  isInterior: boolean;
  cutoutKind?: CutoutKind;
  hasCampfire?: boolean;
  hasLakeWater?: boolean;
}

export function createParticleController(
  weatherCanvas: HTMLCanvasElement,
  motesCanvas: HTMLCanvasElement | null,
  frontWeatherCanvas: HTMLCanvasElement | null = null
) {
  const wCtx = weatherCanvas.getContext('2d');
  const mCtx = motesCanvas?.getContext('2d') ?? null;
  const fCtx = frontWeatherCanvas?.getContext('2d') ?? null;

  const drops: Drop[] = Array.from({ length: 180 }, () => ({
    x: Math.random() * weatherCanvas.width,
    y: Math.random() * weatherCanvas.height,
    len: 12 + Math.random() * 14,
    r: 1.4 + Math.random() * 3.0,
    speed: 0.65 + Math.random() * 1.0,
    wobble: Math.random() * Math.PI * 2
  }));

  const glassBeads: GlassBead[] = Array.from({ length: 42 }, () => ({
    x: Math.random() * weatherCanvas.width,
    y: Math.random() * weatherCanvas.height,
    r: 1.8 + Math.random() * 3.2,
    slideSpeed: 0.1 + Math.random() * 0.65,
    paused: Math.random() * 120
  }));

  const motes: Mote[] = Array.from({ length: 38 }, () => ({
    x: (motesCanvas?.width ?? 960) * (0.35 + Math.random() * 0.56),
    y: (motesCanvas?.height ?? 540) * (0.08 + Math.random() * 0.8),
    r: 1.0 + Math.random() * 1.8,
    vx: -0.15 + Math.random() * 0.3,
    vy: -0.12 - Math.random() * 0.22,
    phase: Math.random() * Math.PI * 2
  }));

  const frontFlakes: Drop[] = Array.from({ length: 72 }, () => ({
    x: Math.random() * (frontWeatherCanvas?.width ?? 1920),
    y: Math.random() * (frontWeatherCanvas?.height ?? 1080),
    len: 0,
    r: 3.4 + Math.random() * 4.6,
    speed: 1.1 + Math.random() * 2.0,
    wobble: Math.random() * Math.PI * 2
  }));

  const sunlitMotes = Array.from({ length: 20 }, () => ({
    x: 80 + Math.random() * 1760,
    y: 580 + Math.random() * 440,
    r: 1.8 + Math.random() * 0.8,
    wobble: Math.random() * Math.PI * 2
  }));

  const embers: Ember[] = Array.from({ length: 28 }, () => ({
    x: 1068 + Math.random() * 88,
    y: 760 + Math.random() * 85,
    vy: 0.9 + Math.random() * 1.6,
    r: 2.0 + Math.random() * 2.8,
    phase: Math.random() * Math.PI * 2,
    life: Math.random()
  }));

  const ripples: Ripple[] = Array.from({ length: 26 }, () => ({
    x: 380 + Math.random() * 1180,
    y: 545 + Math.random() * 215,
    r: Math.random() * 20,
    maxR: 16 + Math.random() * 22,
    speed: 0.32 + Math.random() * 0.35
  }));

  let rafId = 0;
  let flashTimer = 180 + Math.random() * 320;
  let flashAlpha = 0;
  let tick = 0;

  let currentState: ParticleState = {
    condition: 'clear',
    intensity: 0,
    windSpeedMs: 0,
    windDirection: 1,
    sunbeamOpacity: 0.5,
    reducedMotion: false,
    isInterior: true,
    cutoutKind: 'window',
    hasCampfire: false,
    hasLakeWater: false
  };

  function step() {
    tick += 0.025;
    const {
      condition,
      intensity,
      windSpeedMs,
      windDirection,
      reducedMotion,
      isInterior,
      cutoutKind = isInterior ? 'window' : null,
      hasCampfire = false,
      hasLakeWater = false
    } = currentState;
    const isWindowGlass = cutoutKind === 'window';
    const isRainLike = condition === 'rain' || condition === 'storm';
    const isSnow = condition === 'snow';
    const isFog = condition === 'fog';
    const activeIntensity =
      intensity > 0
        ? intensity
        : isRainLike || isSnow
          ? 0.6
          : isFog
            ? 0.5
            : 0;

    if (wCtx) {
      wCtx.clearRect(0, 0, weatherCanvas.width, weatherCanvas.height);

      if (isFog && activeIntensity > 0) {
        const grad = wCtx.createLinearGradient(0, weatherCanvas.height * 0.35, 0, weatherCanvas.height);
        grad.addColorStop(0, 'rgba(206, 218, 228, 0)');
        grad.addColorStop(1, `rgba(206, 218, 228, ${(0.34 * activeIntensity).toFixed(2)})`);
        wCtx.fillStyle = grad;
        wCtx.fillRect(0, 0, weatherCanvas.width, weatherCanvas.height);
      }

      if ((isRainLike || isSnow) && activeIntensity > 0) {
        const count = Math.floor(drops.length * Math.min(1, activeIntensity));
        const slantX = windSpeedMs * windDirection * 0.9;

        if (isRainLike) {
          wCtx.strokeStyle = 'rgba(220, 236, 250, 0.56)';
          wCtx.lineWidth = 2.0;
          wCtx.lineCap = 'round';
          for (let i = 0; i < count; i++) {
            const p = drops[i];
            const vy = 10 + p.speed * 10;
            wCtx.beginPath();
            wCtx.moveTo(p.x, p.y);
            wCtx.lineTo(p.x + slantX * 1.4, p.y + p.len);
            wCtx.stroke();
            if (!reducedMotion) {
              p.x += slantX;
              p.y += vy;
              if (p.y > weatherCanvas.height + 20) {
                p.y = -20;
                p.x = Math.random() * (weatherCanvas.width + 160) - 80;
              }
              if (p.x < -30) p.x = weatherCanvas.width + 20;
              if (p.x > weatherCanvas.width + 30) p.x = -20;
            }
          }

          if (hasLakeWater) {
            wCtx.lineWidth = 1.8;
            const rCount = Math.floor(ripples.length * Math.min(1, activeIntensity));
            for (let i = 0; i < rCount; i++) {
              const rp = ripples[i];
              const alpha = Math.max(0, 1 - rp.r / rp.maxR) * 0.52;
              wCtx.strokeStyle = `rgba(222, 238, 252, ${alpha.toFixed(2)})`;
              wCtx.beginPath();
              wCtx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.24, 0, 0, Math.PI * 2);
              wCtx.stroke();
              if (!reducedMotion) {
                rp.r += rp.speed;
                if (rp.r > rp.maxR) {
                  rp.r = 1;
                  rp.x = 380 + Math.random() * 1180;
                  rp.y = 545 + Math.random() * 215;
                }
              }
            }
          }

          if (isWindowGlass) {
            const beadCount = Math.floor(glassBeads.length * Math.min(1, activeIntensity * 1.15));
            for (let i = 0; i < beadCount; i++) {
              const b = glassBeads[i];
              wCtx.fillStyle = 'rgba(235, 246, 255, 0.34)';
              wCtx.beginPath();
              wCtx.ellipse(b.x, b.y, b.r * 0.72, b.r * 1.15, 0, 0, Math.PI * 2);
              wCtx.fill();
              wCtx.fillStyle = 'rgba(255, 255, 255, 0.65)';
              wCtx.beginPath();
              wCtx.arc(b.x - b.r * 0.22, b.y - b.r * 0.35, b.r * 0.24, 0, Math.PI * 2);
              wCtx.fill();
              if (!reducedMotion) {
                if (b.paused > 0) b.paused--;
                else {
                  b.y += b.slideSpeed;
                  if (Math.random() < 0.015) b.paused = 40 + Math.random() * 140;
                }
                if (b.y > weatherCanvas.height + 10) {
                  b.y = -10;
                  b.x = Math.random() * weatherCanvas.width;
                }
              }
            }
          }

          if (condition === 'storm' && !reducedMotion) {
            flashTimer--;
            if (flashTimer <= 0) {
              flashAlpha = 0.42;
              flashTimer = 210 + Math.random() * 340;
            }
            if (flashAlpha > 0.01) {
              wCtx.fillStyle = `rgba(244, 248, 255, ${flashAlpha.toFixed(2)})`;
              wCtx.fillRect(0, 0, weatherCanvas.width, weatherCanvas.height);
              flashAlpha *= 0.84;
            }
          }
        } else {
          for (let i = 0; i < count; i++) {
            const p = drops[i];
            const depthAlpha = 0.42 + (p.r / 4.4) * 0.5;
            wCtx.fillStyle = `rgba(244, 249, 255, ${depthAlpha.toFixed(2)})`;
            wCtx.beginPath();
            wCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            wCtx.fill();
            if (!reducedMotion) {
              p.wobble += 0.025;
              p.x += slantX * 0.3 + Math.sin(p.wobble) * 0.7;
              p.y += 0.8 + p.speed * 1.35;
              if (p.y > weatherCanvas.height + 12) {
                p.y = -12;
                p.x = Math.random() * weatherCanvas.width;
              }
              if (p.x < -12) p.x = weatherCanvas.width + 12;
              if (p.x > weatherCanvas.width + 12) p.x = -12;
            }
          }
        }
      }
    }

    if (mCtx && motesCanvas) {
      mCtx.clearRect(0, 0, motesCanvas.width, motesCanvas.height);
      const { sunbeamOpacity } = currentState;
      if (isWindowGlass && sunbeamOpacity > 0.2) {
        for (const m of motes) {
          if (!reducedMotion) {
            m.phase += 0.02;
            m.x += m.vx + Math.sin(m.phase) * 0.14;
            m.y += m.vy;
            if (m.y < 30) {
              m.y = motesCanvas.height * 0.9;
              m.x = motesCanvas.width * (0.35 + Math.random() * 0.56);
            }
            if (m.x < motesCanvas.width * 0.28) m.x = motesCanvas.width * 0.92;
            if (m.x > motesCanvas.width * 0.94) m.x = motesCanvas.width * 0.3;
          }
          const twinkle = 0.35 + 0.65 * Math.sin(m.phase * 1.6);
          mCtx.fillStyle = `rgba(255, 244, 198, ${(twinkle * sunbeamOpacity * 0.65).toFixed(2)})`;
          mCtx.beginPath();
          mCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          mCtx.fill();
        }
      }
    }

    if (fCtx && frontWeatherCanvas) {
      fCtx.clearRect(0, 0, frontWeatherCanvas.width, frontWeatherCanvas.height);
      if (cutoutKind === null) {
        const slantX = windSpeedMs * windDirection * 0.45;
        if (isSnow && activeIntensity > 0) {
          const fCount = Math.floor(frontFlakes.length * Math.min(1, activeIntensity * 0.9));
          for (let i = 0; i < fCount; i++) {
            const p = frontFlakes[i];
            fCtx.fillStyle = 'rgba(255, 255, 255, 0.88)';
            fCtx.beginPath();
            fCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            fCtx.fill();
            if (!reducedMotion) {
              p.wobble += 0.028;
              p.x += slantX + Math.sin(p.wobble) * 1.1;
              p.y += 1.5 + p.speed * 1.45;
              if (p.y > frontWeatherCanvas.height + 16) {
                p.y = -16;
                p.x = Math.random() * frontWeatherCanvas.width;
              }
              if (p.x > frontWeatherCanvas.width + 16) p.x = -16;
              if (p.x < -16) p.x = frontWeatherCanvas.width + 16;
            }
          }
        }

        if (hasCampfire) {
          for (let i = 0; i < embers.length; i++) {
            const e = embers[i];
            const alpha = Math.max(0, Math.sin(e.life * Math.PI)) * 0.92;
            fCtx.fillStyle = `rgba(255, 214, 112, ${alpha.toFixed(2)})`;
            fCtx.beginPath();
            fCtx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
            fCtx.fill();
            if (!reducedMotion) {
              e.y -= e.vy;
              e.x += Math.sin(tick * 2 + e.phase) * 0.9 + windSpeedMs * windDirection * 0.16;
              e.life += 0.012;
              if (e.life >= 1 || e.y < 480) {
                e.life = 0;
                e.x = 1068 + Math.random() * 88;
                e.y = 815 + Math.random() * 35;
              }
            }
          }
        }

        if (hasLakeWater && condition === 'clear' && currentState.sunbeamOpacity > 0.25) {
          for (let i = 0; i < sunlitMotes.length; i++) {
            const m = sunlitMotes[i];
            const edgeFade = Math.max(0, Math.min(1, (m.y - 560) / 70, (1030 - m.y) / 60));
            const a = (0.16 + 0.18 * Math.sin(tick + m.wobble)) * edgeFade;
            fCtx.fillStyle = `rgba(255, 245, 200, ${a.toFixed(2)})`;
            fCtx.beginPath();
            fCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            fCtx.fill();
            if (!reducedMotion) {
              m.x += Math.sin(tick * 0.6 + m.wobble) * 0.35;
              m.y -= 0.22;
              if (m.y < 560) {
                m.y = 1020;
                m.x = 80 + Math.random() * 1760;
              }
            }
          }
        }
      }
    }

    rafId = requestAnimationFrame(step);
  }

  return {
    start() {
      if (!rafId) rafId = requestAnimationFrame(step);
    },
    update(next: ParticleState) {
      currentState = next;
    },
    destroy() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }
  };
}
