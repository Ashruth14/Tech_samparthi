// ==========================================================================
// TECH SAMPRATHI 2K27 — ANAMORPHIC MOLTEN GLASS WEBGL STAGE
// Pure GLSL shader: deep smoked carbon glass carved by molten vermilion &
// champagne light ridges, with real-time pointer velocity wake, subtle
// chromatic optical edge dispersion, and scroll-reactive anamorphic drift.
// ZERO dots. ZERO spiderwebs. ZERO spinning rings. ZERO AI clichés.
// ==========================================================================
import * as THREE from 'three';

const VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAG = `
  precision highp float;

  uniform float uTime;
  uniform float uScroll;
  uniform float uLight;
  uniform vec2 uRes;
  uniform vec2 uPointer;
  uniform vec2 uVel;
  uniform float uEnergy;
  uniform vec3 uAccentA;
  uniform vec3 uAccentB;

  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(1.9, 7.3);
      a *= 0.5;
    }
    return v;
  }

  vec3 surfaceDetail(vec2 p, float t) {
    vec2 q = vec2(
      fbm(p + vec2(0.0, 0.0) + t * 0.65),
      fbm(p + vec2(4.2, 2.7) - t * 0.45)
    );
    vec2 r = vec2(
      fbm(p + 1.85 * q + vec2(1.7, 9.2) + t * 0.38),
      fbm(p + 1.85 * q + vec2(8.3, 2.8) - t * 0.30)
    );
    return vec3(fbm(p + 2.05 * r), q.x, r.y);
  }

  float surface(vec2 p, float t) {
    return surfaceDetail(p, t).x;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uRes.x / max(1.0, uRes.y);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 m = (uPointer - 0.5) * vec2(aspect, 1.0);

    // Optical pointer wake: drags molten glass folds along actual cursor velocity
    vec2 toPtr = p - m;
    float d = length(toPtr);
    float falloff = exp(-d * d * 4.2);
    float wake = falloff * (0.28 + uEnergy * 0.95);
    vec2 swirl = vec2(-toPtr.y, toPtr.x) * wake * 0.32;
    vec2 drag = -uVel * falloff * uEnergy * 1.45;
    vec2 ripple = normalize(toPtr + 1e-4) * sin(d * 20.0 - uTime * 4.0) * wake * 0.018;

    float scrollShift = uScroll * 1.35;
    vec2 qPos = p * vec2(1.22, 1.48) + drag + swirl + ripple + vec2(scrollShift * 0.25, scrollShift * 0.7);
    float t = uTime * 0.11;

    // Slight RGB optical dispersion along cursor wake (like cinema anamorphic glass)
    float disp = 0.012 * wake;
    vec3 surfC = surfaceDetail(qPos, t);
    float hC = surfC.x;
    float hR = surface(qPos + vec2(disp, 0.0), t);
    float hB = surface(qPos - vec2(disp, 0.0), t);

    // Compute sculptural surface normal for razor satin reflections
    float eps = 0.018;
    float hx = surface(qPos + vec2(eps, 0.0), t);
    float hy = surface(qPos + vec2(0.0, eps), t);
    vec3 N = normalize(vec3((hC - hx) * 18.0, (hC - hy) * 18.0, 1.0));
    vec3 L = normalize(vec3(0.42 + (m.x * 0.35), 0.58 + (m.y * 0.25), 0.78));
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 H = normalize(L + V);

    float diff = clamp(dot(N, L), 0.0, 1.0);
    float spec = pow(max(dot(N, H), 0.0), 42.0);
    float rim = pow(1.0 - max(dot(N, V), 0.0), 2.2);

    // Narrow glowing ridge veins (A24 / Leica / cinema lighting drama)
    float ridge = pow(smoothstep(0.50, 0.76, hC), 2.4);
    float ridgeR = pow(smoothstep(0.50, 0.76, hR), 2.4);
    float ridgeB = pow(smoothstep(0.50, 0.76, hB), 2.4);
    float anamorphicBeam = exp(-pow((p.y - m.y * 0.42 + sin(p.x * 2.0 + t) * 0.08) * 3.8, 2.0)) * (0.28 + 0.35 * (1.0 - smoothstep(0.0, 0.85, uScroll)));

    // -------- DARK CINEMA PALETTE (Rich, luminous floating molten glass!) --------
    vec3 cVoid = vec3(0.048, 0.048, 0.062);     // #0C0C10 smoked cinema carbon
    vec3 cSlate = vec3(0.145, 0.140, 0.168);    // #25242B sculpted slate folds
    vec3 dCol = mix(cVoid, cSlate, smoothstep(0.16, 0.80, hC) * 0.88 + diff * 0.34);

    // Broad glowing silky clouds/veins clearly visible in Dark Mode (never hidden!)
    float broadGlowA = smoothstep(0.32, 0.88, surfC.y);
    float broadGlowB = smoothstep(0.36, 0.90, surfC.z);
    vec3 ridgeCol = vec3(
      dot(uAccentA, vec3(ridgeR, ridge * 0.14, ridgeB * 0.06)),
      uAccentA.g * ridge * 0.85 + uAccentB.g * ridge * 0.48,
      uAccentB.b * ridgeB * 0.92
    );
    dCol += uAccentA * broadGlowA * 0.22;
    dCol += uAccentB * broadGlowB * 0.18;
    dCol += ridgeCol * (0.95 + wake * 0.55);
    dCol += uAccentA * anamorphicBeam * 0.34;
    dCol += uAccentB * rim * 0.36;
    dCol += mix(uAccentB, vec3(1.0, 0.96, 0.90), 0.55) * spec * 0.58;
    dCol += mix(uAccentA, uAccentB, 0.5) * wake * 0.24;

    // Gentle vignette keeping floating molten folds alive edge-to-edge
    float vig = 1.0 - smoothstep(0.45, 1.48, length(p * vec2(0.85, 1.0)));
    dCol *= mix(0.80, 1.08, vig);

    // Keep rich atmospheric motion visible behind ALL lower sections too
    float readFade = mix(1.0, 0.84, smoothstep(0.18, 0.72, uScroll));
    dCol *= readFade;

    // -------- ARCHIVAL LIGHT PALETTE (Optional Toggle) --------
    vec3 lVoid = vec3(0.945, 0.933, 0.906);     // #F1EEE7 warm archival paper
    vec3 lFold = vec3(0.865, 0.852, 0.824);
    vec3 lCol = mix(lFold, lVoid, smoothstep(0.20, 0.80, hC) * 0.75 + diff * 0.28);
    lCol = mix(lCol, uAccentA, ridge * 0.14);
    lCol = mix(lCol, uAccentB, anamorphicBeam * 0.12);
    lCol += vec3(1.0) * spec * 0.24;

    vec3 color = mix(dCol, lCol, uLight);

    // Fine 35mm analog film grain eliminating banding
    float grain = (hash(uv * uRes + fract(uTime) * 43.1) - 0.5) * (uLight > 0.5 ? 0.022 : 0.032);
    color += grain;

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

export function mountCinematicStage() {
  document.getElementById('cinematicStageCanvas')?.remove();
  document.getElementById('fluidSilkCanvas')?.remove();
  document.getElementById('particleWorldCanvas')?.remove();
  document.getElementById('spatialWorldCanvas')?.remove();

  const canvas = document.createElement('canvas');
  canvas.id = 'cinematicStageCanvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block;';
  document.body.prepend(canvas);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    canvas.remove();
    return { setAccentMood: () => {}, destroy: () => {} };
  }

  const resScale = isMobile ? 0.52 : 0.76;
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uLight: { value: document.documentElement.dataset.theme === 'light' ? 1 : 0 },
      uRes: { value: new THREE.Vector2(window.innerWidth * resScale, window.innerHeight * resScale) },
      uPointer: { value: new THREE.Vector2(0.62, 0.48) },
      uVel: { value: new THREE.Vector2(0, 0) },
      uEnergy: { value: 0 },
      uAccentA: { value: new THREE.Color('#ff3e1d') }, // Signal vermilion
      uAccentB: { value: new THREE.Color('#e5c27a') }, // Liquid champagne
    },
  });

  const setSize = () => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    renderer.setPixelRatio(1);
    renderer.setSize(Math.floor(w * resScale), Math.floor(h * resScale), false);
    mat.uniforms.uRes.value.set(w * resScale, h * resScale);
  };

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geo = new THREE.PlaneGeometry(2, 2);
  scene.add(new THREE.Mesh(geo, mat));
  setSize();

  const targetA = new THREE.Color('#ff3e1d');
  const targetB = new THREE.Color('#e5c27a');
  const ptr = { x: 0.62, y: 0.48, tx: 0.62, ty: 0.48, energy: 0 };
  let lightTarget = document.documentElement.dataset.theme === 'light' ? 1 : 0;
  let lightSmooth = lightTarget;
  let scrollSmooth = 0;

  const themeObserver = new MutationObserver(() => {
    lightTarget = document.documentElement.dataset.theme === 'light' ? 1 : 0;
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const updatePtr = (cx, cy) => {
    ptr.tx = cx / Math.max(1, window.innerWidth);
    ptr.ty = 1.0 - cy / Math.max(1, window.innerHeight);
    ptr.energy = Math.min(1, ptr.energy + 0.36);
  };
  const onMove = (e) => updatePtr(e.clientX, e.clientY);
  const onTouch = (e) => {
    if (e.touches?.[0]) updatePtr(e.touches[0].clientX, e.touches[0].clientY);
  };

  window.addEventListener('resize', setSize);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('touchmove', onTouch, { passive: true });

  let rafId = null;
  let lastNow = performance.now();
  let elapsed = 0;

  const tick = (now) => {
    if (document.hidden) {
      lastNow = now;
      rafId = requestAnimationFrame(tick);
      return;
    }

    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    if (!reducedMotion) elapsed += dt;

    const px = ptr.x;
    const py = ptr.y;
    ptr.x += (ptr.tx - ptr.x) * 0.085;
    ptr.y += (ptr.ty - ptr.y) * 0.085;
    const vx = (ptr.x - px) * 8.5;
    const vy = (ptr.y - py) * 8.5;
    ptr.energy *= 0.96;

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const sTarget = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    scrollSmooth += (sTarget - scrollSmooth) * 0.045;
    lightSmooth += (lightTarget - lightSmooth) * 0.07;

    mat.uniforms.uAccentA.value.lerp(targetA, 0.05);
    mat.uniforms.uAccentB.value.lerp(targetB, 0.05);
    mat.uniforms.uTime.value = elapsed;
    mat.uniforms.uScroll.value = scrollSmooth;
    mat.uniforms.uLight.value = lightSmooth;
    mat.uniforms.uPointer.value.set(ptr.x, ptr.y);
    mat.uniforms.uVel.value.set(vx, vy);
    mat.uniforms.uEnergy.value = ptr.energy;

    renderer.render(scene, camera);
    if (!reducedMotion) rafId = requestAnimationFrame(tick);
  };

  tick(performance.now());

  return {
    setAccentMood({ primary, secondary } = {}) {
      if (primary) targetA.set(primary);
      if (secondary) targetB.set(secondary);
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', setSize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('touchmove', onTouch);
      themeObserver.disconnect();
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
