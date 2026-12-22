// Time to Refokus — Atmospheric 3D Ribbon / Möbius Intro Experience
// Built with Three.js + Custom GLSL Shaders + GSAP 5-Phase Choreography
// Real loading progress (fonts + image assets), pointer tilt, smooth camera dolly exit,
// full WebGL resource cleanup, mobile optimization, and reduced-motion fallback.

import * as THREE from 'three';
import gsap from 'gsap';

let soundEnabled = true;
let audioCtx = null;

export function isSoundEnabled() {
  return soundEnabled;
}

export function toggleSound() {
  soundEnabled = !soundEnabled;
  document.querySelectorAll('[data-sound-label]').forEach((el) => {
    el.textContent = soundEnabled ? 'Sound On' : 'Sound Off';
  });
  return soundEnabled;
}

export function playChime(type = 'start') {
  if (!soundEnabled) return;
  try {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return;
    if (!audioCtx) audioCtx = new AudioContextCtor();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const playTone = (freq, start, dur, gainVal) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    if (type === 'start') {
      playTone(261.63, now, 0.45, 0.045);
      playTone(392.0, now + 0.08, 0.55, 0.05);
      playTone(523.25, now + 0.16, 0.65, 0.04);
    } else {
      playTone(480, now, 0.07, 0.025);
    }
  } catch {
    // optional audio
  }
}

// Procedural high-contrast editorial typography canvas texture mapped onto the 3D ribbon
function createRibbonTypographyTexture(text = 'TECH SAMPRATHI 2K27  ·  NNRG CSE  ·  ') {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Deep obsidian silk base
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#121419');
  grad.addColorStop(0.5, '#0b0c10');
  grad.addColorStop(1, '#121419');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2048, 512);

  // Subtle architectural edge hairlines
  ctx.fillStyle = 'rgba(244, 241, 234, 0.28)';
  ctx.fillRect(0, 28, 2048, 2);
  ctx.fillRect(0, 482, 2048, 2);

  // Subtle vertical woven micro-lines for liquid silk sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.022)';
  for (let x = 0; x < 2048; x += 8) {
    ctx.fillRect(x, 0, 1, 512);
  }

  // Flowing editorial wordmark along ribbon
  ctx.fillStyle = '#f2efe8';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = '500 92px "Space Grotesk", "DM Sans", sans-serif';
  ctx.fillText(`${text}${text}`.slice(0, 52), 1024, 256);

  // Fine italic secondary caption along inner edge
  ctx.fillStyle = 'rgba(212, 178, 106, 0.78)';
  ctx.font = 'italic 40px Georgia, "Times New Roman", serif';
  ctx.fillText('29 & 30 January 2027   —   National Level Technical Symposium   —   29 & 30 January 2027', 1024, 386);
  ctx.fillText('29 & 30 January 2027   —   Department of Computer Science & Engineering   —   29 & 30 January 2027', 1024, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Builds a high-resolution twisted 3D Möbius-like ribbon BufferGeometry
function createMobiusRibbonGeometry({
  radius = 2.15,
  width = 0.92,
  uSegs = 192,
  vSegs = 24,
  twists = 1.5,
} = {}) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= uSegs; i++) {
    const u = (i / uSegs) * Math.PI * 2;
    const halfTwist = u * twists;
    const cosU = Math.cos(u);
    const sinU = Math.sin(u);
    const cosT = Math.cos(halfTwist);
    const sinT = Math.sin(halfTwist);

    for (let j = 0; j <= vSegs; j++) {
      const vNorm = j / vSegs;
      const v = (vNorm - 0.5) * width;

      // Subtle vertical undulation giving the ribbon organic sculptural presence
      const waveY = Math.sin(u * 2.0) * 0.24;
      const r = radius + v * cosT;
      const x = r * cosU;
      const y = v * sinT + waveY;
      const z = r * sinU;

      positions.push(x, y, z);

      // Approximate smooth outward normal
      const nx = cosU * sinT;
      const ny = -cosT;
      const nz = sinU * sinT;
      const len = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / len, ny / len, nz / len);

      uvs.push((i / uSegs) * 2.0, vNorm);
    }
  }

  const row = vSegs + 1;
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const RIBBON_VERT = `
  uniform float uTime;
  uniform float uProgress;
  uniform vec2 uPointer;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Gentle organic harmonic breathing wave along the Möbius ribbon
    float w1 = sin(uv.x * 6.28318 + uTime * 0.65) * 0.085;
    float w2 = cos(uv.x * 12.56636 - uTime * 0.42 + uv.y * 2.4) * 0.032;
    float breath = (w1 + w2) * (0.45 + 0.55 * uProgress);
    vWave = w1 + w2;

    pos += normal * breath;
    pos.y += sin(uv.x * 3.14159 + uTime * 0.35) * uPointer.y * 0.06;

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const RIBBON_FRAG = `
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uShift;
  uniform vec3 uRimCool;
  uniform vec3 uRimWarm;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vWave;

  void main() {
    vec2 flowUv = vec2(vUv.x - uTime * 0.055 + uShift, vUv.y);
    vec4 tex = texture2D(uTexture, flowUv);

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 N = normalize(gl_FrontFacing ? vNormal : -vNormal);

    // Three-point atmospheric studio reflections (no neon clichés)
    vec3 keyDir = normalize(vec3(2.8, 3.2, 4.0));
    vec3 fillDir = normalize(vec3(-3.2, -1.0, 2.2));
    vec3 backDir = normalize(vec3(0.0, 2.5, -3.5));

    float diffKey = max(dot(N, keyDir), 0.0);
    float diffFill = max(dot(N, fillDir), 0.0);
    float diffBack = max(dot(N, backDir), 0.0);

    vec3 halfKey = normalize(keyDir + viewDir);
    float specKey = pow(max(dot(N, halfKey), 0.0), 48.0);
    vec3 halfBack = normalize(backDir + viewDir);
    float specBack = pow(max(dot(N, halfBack), 0.0), 28.0);

    float fresnel = pow(1.0 - max(dot(viewDir, N), 0.0), 2.6);
    float edgeFade = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);

    // Subtle silk-metal base + mapped editorial typography
    vec3 baseColor = tex.rgb * (0.48 + diffKey * 0.82 + diffFill * 0.28 + diffBack * 0.35);

    // Architectural rim reflection blending cool ivory-cyan and warm champagne gold
    float rimMix = smoothstep(-0.8, 0.8, sin(vWorldPos.x * 0.9 + uTime * 0.25) + vWave * 4.0);
    vec3 rimCol = mix(uRimCool, uRimWarm, rimMix);

    vec3 finalCol = baseColor;
    finalCol += rimCol * fresnel * 0.72;
    finalCol += vec3(0.96, 0.95, 0.92) * specKey * 0.62;
    finalCol += uRimWarm * specBack * 0.32;

    // Gentle distance fog blending into deep obsidian atmosphere (#07080a)
    float dist = length(cameraPosition - vWorldPos);
    float fog = smoothstep(4.2, 11.5, dist);
    finalCol = mix(finalCol, vec3(0.028, 0.032, 0.042), fog * 0.72);

    // Luminous edge crispness
    finalCol += rimCol * (1.0 - edgeFade) * 0.24;

    gl_FragColor = vec4(finalCol, uOpacity);
  }
`;

// Real asset progress tracker (fonts + images + smooth minimum presentation window)
function trackRealAssets(onProgress, minDurationMs = 1900) {
  let targetProgress = 0;
  let totalSteps = 2; // fonts + initial DOM images
  let doneSteps = 0;
  const start = performance.now();

  const bump = () => {
    doneSteps += 1;
    targetProgress = Math.min(1, doneSteps / Math.max(totalSteps, 1));
  };

  if (document.fonts?.ready) {
    document.fonts.ready.then(bump).catch(bump);
  } else {
    bump();
  }

  const imgs = Array.from(document.querySelectorAll('img')).filter((img) => !img.complete);
  if (imgs.length === 0) {
    bump();
  } else {
    totalSteps += imgs.length - 1;
    imgs.forEach((img) => {
      img.addEventListener('load', bump, { once: true });
      img.addEventListener('error', bump, { once: true });
    });
  }

  let visual = 0;
  let rafId = null;
  let finished = false;

  return new Promise((resolve) => {
    const loop = (now) => {
      const elapsedRatio = Math.min(1, (now - start) / minDurationMs);
      const goal = Math.min(targetProgress > 0.99 ? 1 : targetProgress, elapsedRatio);
      visual += (goal - visual) * 0.085;
      if (goal >= 1 && visual > 0.992) visual = 1;

      onProgress(visual);

      if (visual >= 1 && targetProgress >= 0.99 && elapsedRatio >= 1 && !finished) {
        finished = true;
        resolve();
        return;
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
  });
}

export function mountLoadingGate({
  onEnter,
  ribbonText = 'TECH SAMPRATHI 2K27  ·  NNRG CSE  ·  ',
  subtitle = '2-Day National Level Technical Symposium',
  edition = '29 & 30 January 2027 · Hyderabad',
} = {}) {
  const existing = document.getElementById('loaderGate');
  if (existing) existing.remove();

  const params = new URLSearchParams(window.location.search);
  const skipIntro = params.get('skipIntro') === '1' || location.hash === '#admin';
  if (skipIntro) {
    document.body.classList.remove('is-locked');
    if (onEnter) onEnter();
    return;
  }

  document.body.classList.add('is-locked');

  const gate = document.createElement('div');
  gate.id = 'loaderGate';
  gate.className = 'ttr-loader';
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.setAttribute('aria-label', 'TECH SAMPRATHI 2K27 3D Intro Experience');

  gate.innerHTML = `
    <div class="ttr-loader__webgl" id="ttrWebgl" aria-hidden="true"></div>
    <div class="ttr-loader__vignette" aria-hidden="true"></div>

    <div class="ttr-loader__chrome">
      <header class="ttr-loader__row">
        <span class="ttr-loader__meta">NNRG · Dept. of CSE</span>
        <span class="ttr-loader__meta">${edition}</span>
      </header>

      <div class="ttr-loader__center">
        <p class="ttr-loader__subtitle" id="ttrSubtitle">${subtitle}</p>
        <button type="button" class="ttr-loader__enter" id="loaderStartBtn" aria-label="Enter experience">
          <span>Enter Experience</span>
          <span aria-hidden="true">↗</span>
        </button>
      </div>

      <footer class="ttr-loader__row ttr-loader__row--bottom">
        <span class="ttr-loader__meta"></span>

        <button type="button" class="ttr-loader__sound" id="loaderSoundBtn" data-sound-label>
          ${soundEnabled ? 'Sound On' : 'Sound Off'}
        </button>
      </footer>
    </div>
  `;

  document.body.prepend(gate);

  const webglHost = gate.querySelector('#ttrWebgl');
  const startBtn = gate.querySelector('#loaderStartBtn');
  const subtitleEl = gate.querySelector('#ttrSubtitle');
  const soundBtn = gate.querySelector('#loaderSoundBtn');

  soundBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSound();
    playChime('click');
  });

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  // =====================================================================
  // THREE.JS — FLOWING 3D MÖBIUS RIBBON + ATMOSPHERIC DEPTH
  // =====================================================================
  let renderer = null;
  let rafId = null;
  let disposed = false;

  let ribbonMesh = null;
  let secondaryRibbon = null;
  let ribbonGeo = null;
  let ribbonMat = null;
  let secMat = null;
  let ribbonTex = null;
  let dustGeo = null;
  let dustMat = null;
  let camera = null;
  let scene = null;
  let group = null;

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x07080a, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    webglHost.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07080a, 0.085);

    camera = new THREE.PerspectiveCamera(40, window.innerWidth / Math.max(window.innerHeight, 1), 0.1, 100);
    camera.position.set(0, 0.25, isMobile ? 9.8 : 7.6);

    group = new THREE.Group();
    group.rotation.set(0.32, -0.25, -0.18);
    scene.add(group);

    ribbonTex = createRibbonTypographyTexture(ribbonText);
    ribbonGeo = createMobiusRibbonGeometry({
      radius: 2.15,
      width: 0.94,
      uSegs: isMobile ? 128 : 200,
      vSegs: isMobile ? 16 : 24,
      twists: 1.5,
    });

    ribbonMat = new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERT,
      fragmentShader: RIBBON_FRAG,
      side: THREE.DoubleSide,
      transparent: true,
      uniforms: {
        uTexture: { value: ribbonTex },
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uOpacity: { value: 0 },
        uShift: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uRimCool: { value: new THREE.Color('#b8d9db') },
        uRimWarm: { value: new THREE.Color('#d4b26a') },
      },
    });
    ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    group.add(ribbonMesh);

    // Subtle recessed echo ribbon for architectural depth & parallax layering
    secMat = new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERT,
      fragmentShader: RIBBON_FRAG,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTexture: { value: ribbonTex },
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uOpacity: { value: 0 },
        uShift: { value: 0.45 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uRimCool: { value: new THREE.Color('#6eaab2') },
        uRimWarm: { value: new THREE.Color('#9f8752') },
      },
    });
    secondaryRibbon = new THREE.Mesh(ribbonGeo, secMat);
    secondaryRibbon.scale.set(1.24, 1.24, 1.24);
    secondaryRibbon.rotation.set(-0.55, 0.9, 0.45);
    group.add(secondaryRibbon);

    // Ultra-subtle atmospheric dust specks (restrained, editorial)
    const count = isMobile ? 60 : 120;
    const pts = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pts[i * 3] = (Math.random() - 0.5) * 14;
      pts[i * 3 + 1] = (Math.random() - 0.5) * 8;
      pts[i * 3 + 2] = -1.5 - Math.random() * 6;
    }
    dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    dustMat = new THREE.PointsMaterial({
      color: 0xf4f1ea,
      size: 0.022,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    scene.add(new THREE.Points(dustGeo, dustMat));
  } catch {
    webglHost.classList.add('ttr-loader__webgl--fallback');
  }

  // Smooth pointer tilt
  const targetPtr = { x: 0, y: 0 };
  const smoothPtr = { x: 0, y: 0 };
  const onPointerMove = (e) => {
    targetPtr.x = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
    targetPtr.y = -((e.clientY / (window.innerHeight || 1)) * 2 - 1);
  };
  const onResize = () => {
    if (!renderer || !camera || disposed) return;
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });

  // Animation loop
  const startTime = performance.now();
  const renderLoop = (now) => {
    if (disposed || !renderer || !scene || !camera) return;
    rafId = window.requestAnimationFrame(renderLoop);
    const t = reducedMotion ? 0 : (now - startTime) * 0.001;

    smoothPtr.x += (targetPtr.x - smoothPtr.x) * 0.05;
    smoothPtr.y += (targetPtr.y - smoothPtr.y) * 0.05;

    if (ribbonMat && secMat && group) {
      ribbonMat.uniforms.uTime.value = t * 0.28;
      ribbonMat.uniforms.uPointer.value.set(smoothPtr.x, smoothPtr.y);
      secMat.uniforms.uTime.value = t * 0.2;
      secMat.uniforms.uPointer.value.set(smoothPtr.x, smoothPtr.y);

      group.rotation.y = -0.25 + t * 0.045 + smoothPtr.x * 0.22;
      group.rotation.x = 0.32 + Math.sin(t * 0.14) * 0.06 - smoothPtr.y * 0.14;
      group.rotation.z = -0.18 + Math.cos(t * 0.11) * 0.035;
    }

    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };
  if (renderer) rafId = window.requestAnimationFrame(renderLoop);

  // PHASE 01 & 02 — Slow, serene atmospheric emergence & 3D ribbon intro via GSAP
  if (ribbonMat && secMat && group) {
    gsap.to(ribbonMat.uniforms.uOpacity, { value: 1, duration: 2.6, ease: 'power2.out' });
    gsap.to(secMat.uniforms.uOpacity, { value: 0.26, duration: 3.2, ease: 'power2.out', delay: 0.45 });
    gsap.fromTo(group.scale, { x: 0.82, y: 0.82, z: 0.82 }, { x: 1, y: 1, z: 1, duration: 4.0, ease: 'power2.out' });
  }
  gsap.fromTo(subtitleEl, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 2.1, ease: 'power2.out', delay: 0.7 });

  // PHASE 03 — Wait for intro animation + real assets, then reveal Enter button (no side bar)
  let ready = false;
  trackRealAssets(
    (p) => {
      if (ribbonMat) ribbonMat.uniforms.uProgress.value = p;
      if (secMat) secMat.uniforms.uProgress.value = p;
    },
    reducedMotion ? 200 : 4400
  ).then(() => {
    ready = true;
    gate.classList.add('is-ready');
  });

  // Cleanup WebGL resources safely
  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onKey);
    ribbonGeo?.dispose();
    ribbonMat?.dispose();
    secMat?.dispose();
    ribbonTex?.dispose();
    dustGeo?.dispose();
    dustMat?.dispose();
    renderer?.dispose();
    gate.classList.add('is-done');
  };

  // PHASE 04 & 05 — Cinematic Camera Dolly-Zoom Transition into Homepage
  const dismiss = () => {
    if (!ready) return;
    ready = false;
    playChime('start');
    gate.classList.add('is-leaving');
    document.body.classList.remove('is-locked');
    if (onEnter) onEnter();

    const tl = gsap.timeline({ onComplete: cleanup });
    if (camera && group && ribbonMat && secMat && !reducedMotion) {
      tl.to(camera.position, { z: 2.35, duration: 1.05, ease: 'power3.inOut' }, 0)
        .to(group.rotation, { y: group.rotation.y + 0.9, duration: 1.05, ease: 'power3.inOut' }, 0)
        .to(ribbonMat.uniforms.uOpacity, { value: 0, duration: 0.72, ease: 'power2.in' }, 0.3)
        .to(secMat.uniforms.uOpacity, { value: 0, duration: 0.65, ease: 'power2.in' }, 0.25)
        .to(gate, { opacity: 0, duration: 0.7, ease: 'power2.inOut' }, 0.38);
    } else {
      tl.to(gate, { opacity: 0, duration: 0.45, ease: 'power2.out' });
    }
  };

  const onKey = (ev) => {
    if ((ev.key === 'Enter' || ev.key === ' ') && ready) {
      ev.preventDefault();
      dismiss();
    }
  };

  startBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    dismiss();
  });
  gate.addEventListener('click', () => {
    if (ready) dismiss();
  });
  window.addEventListener('keydown', onKey);
}
