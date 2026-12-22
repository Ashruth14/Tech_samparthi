// Three.js Studio 3D Hero Scene (Paper Presentation): Sculpted Laptop + Wireless Mouse
// No globe, no separate keyboard. Auto-pauses off-screen, DPR-capped, reduced-motion safe.

import * as THREE from 'three';

function createScreenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 1024, 640);
  bg.addColorStop(0, '#070b14');
  bg.addColorStop(0.55, '#0f1628');
  bg.addColorStop(1, '#09111f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 640);

  const glow = ctx.createRadialGradient(780, 180, 30, 780, 180, 420);
  glow.addColorStop(0, 'rgba(232,197,107,0.28)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 640);

  ctx.strokeStyle = 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 640);
    ctx.stroke();
  }
  for (let y = 0; y <= 640; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, 0, 1024, 48);
  ['#ff6b6b', '#e8c56b', '#3df5e1'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(36 + i * 24, 24, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = 'rgba(242,239,232,0.58)';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('NNRG // PAPER PRESENTATION MONOGRAPH', 120, 30);

  ctx.fillStyle = '#e8c56b';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('29 JAN 2027 · SEMINAR HALL', 68, 152);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 72px "Space Grotesk", sans-serif';
  ctx.fillText('PAPER', 68, 242);
  ctx.fillStyle = '#3df5e1';
  ctx.font = 'italic 84px Georgia, serif';
  ctx.fillText('Presentation', 68, 326);

  ctx.fillStyle = 'rgba(242,239,232,0.72)';
  ctx.font = '500 22px "DM Sans", sans-serif';
  ctx.fillText('IEEE Format (.docx)  ·  8 min + 2 min Q&A  ·  Team of 2', 68, 396);

  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(68, 446, 888, 126);
  ctx.strokeStyle = 'rgba(232,197,107,0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(68, 446, 888, 126);

  ctx.fillStyle = '#e8c56b';
  ctx.font = '600 19px "JetBrains Mono", monospace';
  ctx.fillText('FACULTY COORDINATORS · DEPT. OF CSE', 96, 488);
  ctx.fillStyle = '#3df5e1';
  ctx.fillText('01  Mr. M Vijayakanth  —  9502426985', 96, 522);
  ctx.fillStyle = '#f2efe8';
  ctx.fillText('02  Mrs. V Mounica     —  9989717662', 96, 554);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function mountHeroScene(container) {
  if (!container) return () => {};
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    container.classList.add('hero-webgl--fallback');
    return () => {};
  }

  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    36,
    (container.clientWidth || window.innerWidth) / Math.max(container.clientHeight || window.innerHeight, 1),
    0.1,
    100
  );
  camera.position.set(0, 1.35, isMobile ? 9.2 : 7.6);

  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0b1120, 0.9));

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(4.5, 6.5, 5.2);
  scene.add(keyLight);

  const rimGold = new THREE.DirectionalLight(0xe8c56b, 1.65);
  rimGold.position.set(-5.0, 2.8, -3.5);
  scene.add(rimGold);

  const rimCyan = new THREE.DirectionalLight(0x3df5e1, 1.15);
  rimCyan.position.set(4.8, 1.6, -2.5);
  scene.add(rimCyan);

  const desk = new THREE.Group();
  desk.position.set(isMobile ? 0 : 1.78, -0.35, 0);
  desk.rotation.y = isMobile ? -0.22 : -0.44;
  desk.rotation.x = 0.08;
  scene.add(desk);

  const aluMat = new THREE.MeshStandardMaterial({ color: 0x202736, metalness: 0.86, roughness: 0.26 });
  const aluTrimMat = new THREE.MeshStandardMaterial({ color: 0x3b465c, metalness: 0.9, roughness: 0.2 });
  const trackpadMat = new THREE.MeshStandardMaterial({ color: 0x161b26, metalness: 0.65, roughness: 0.34 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x090c12, metalness: 0.4, roughness: 0.18 });
  const mouseShellMat = new THREE.MeshStandardMaterial({ color: 0x1b2231, metalness: 0.55, roughness: 0.24 });
  const accentGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe8c56b,
    emissive: 0xe8c56b,
    emissiveIntensity: 1.4,
    metalness: 0.3,
    roughness: 0.2,
  });

  // 1. SLEEK 3D LAPTOP (No separate keyboard)
  const laptop = new THREE.Group();
  desk.add(laptop);

  const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.11, 2.32), aluMat);
  baseMesh.position.y = 0.055;
  laptop.add(baseMesh);

  const lipMesh = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.025, 2.35), aluTrimMat);
  lipMesh.position.y = 0.015;
  laptop.add(lipMesh);

  const padMesh = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.012, 0.72), trackpadMat);
  padMesh.position.set(0, 0.112, 0.62);
  laptop.add(padMesh);

  const stripMesh = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.01, 0.032), accentGlowMat);
  stripMesh.position.set(0, 0.114, -0.82);
  laptop.add(stripMesh);

  const hingeGeo = new THREE.CylinderGeometry(0.068, 0.068, 2.9, 24);
  hingeGeo.rotateZ(Math.PI / 2);
  const hingeMesh = new THREE.Mesh(hingeGeo, aluTrimMat);
  hingeMesh.position.set(0, 0.13, -1.12);
  laptop.add(hingeMesh);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.13, -1.12);
  lidPivot.rotation.x = -0.34;
  laptop.add(lidPivot);

  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(3.45, 2.22, 0.085), aluMat);
  lidMesh.position.set(0, 1.11, -0.02);
  lidPivot.add(lidMesh);

  const bezelMesh = new THREE.Mesh(new THREE.BoxGeometry(3.32, 2.09, 0.02), bezelMat);
  bezelMesh.position.set(0, 1.11, 0.025);
  lidPivot.add(bezelMesh);

  const screenTex = createScreenTexture();
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.16, 1.94),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screenMesh.position.set(0, 1.12, 0.038);
  lidPivot.add(screenMesh);

  const camMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xe8c56b })
  );
  camMesh.position.set(0, 2.13, 0.04);
  lidPivot.add(camMesh);

  // 2. SCULPTED 3D WIRELESS MOUSE
  const mouse = new THREE.Group();
  mouse.position.set(2.38, 0.0, 0.36);
  mouse.rotation.y = 0.24;
  desk.add(mouse);

  const shellMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.56),
    mouseShellMat
  );
  shellMesh.scale.set(0.84, 0.62, 1.38);
  shellMesh.position.y = 0.04;
  mouse.add(shellMesh);

  const mBaseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.36, 0.045, 32), aluTrimMat);
  mBaseMesh.scale.set(0.95, 1, 1.56);
  mBaseMesh.position.y = 0.022;
  mouse.add(mBaseMesh);

  const mGlowGeo = new THREE.TorusGeometry(0.37, 0.012, 12, 48);
  mGlowGeo.rotateX(Math.PI / 2);
  const mGlow = new THREE.Mesh(mGlowGeo, accentGlowMat);
  mGlow.scale.set(0.95, 1, 1.56);
  mGlow.position.y = 0.05;
  mouse.add(mGlow);

  const wheelGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.045, 24);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMesh = new THREE.Mesh(wheelGeo, accentGlowMat);
  wheelMesh.position.set(0, 0.255, -0.26);
  mouse.add(wheelMesh);

  const seamMesh = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.08, 0.42), bezelMat);
  seamMesh.position.set(0, 0.24, -0.26);
  mouse.add(seamMesh);

  const plateGeo = new THREE.PlaneGeometry(7.2, 4.2);
  plateGeo.rotateX(-Math.PI / 2);
  const plateMesh = new THREE.Mesh(
    plateGeo,
    new THREE.MeshBasicMaterial({ color: 0x0b1322, transparent: true, opacity: 0.28 })
  );
  plateMesh.position.set(0.55, -0.02, 0.1);
  desk.add(plateMesh);

  const count = isMobile ? 110 : 220;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 1] = (Math.random() - 0.3) * 7;
    positions[i * 3 + 2] = -2 - Math.random() * 6;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xe8c56b, size: 0.032, transparent: true, opacity: 0.34, depthWrite: false })
  );
  scene.add(dust);

  const targetPtr = { x: 0, y: 0 };
  const smoothPtr = { x: 0, y: 0 };
  let scrollRatio = 0;
  let visible = true;
  let rafId = null;
  const startTime = performance.now();

  const onPointerMove = (e) => {
    targetPtr.x = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
    targetPtr.y = -((e.clientY / (window.innerHeight || 1)) * 2 - 1);
  };

  const onScroll = () => {
    const heroH = Math.max(container.clientHeight || window.innerHeight, 1);
    scrollRatio = Math.min(1.4, Math.max(0, window.scrollY / heroH));
  };

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = Math.max(container.clientHeight || window.innerHeight, 1);
    camera.aspect = w / h;
    const mobileNow = window.innerWidth < 768;
    camera.position.z = mobileNow ? 9.2 : 7.6;
    desk.position.x = mobileNow ? 0 : 1.78;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  const visObs =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            visible = entries[0]?.isIntersecting ?? true;
          },
          { threshold: 0.01 }
        )
      : null;
  if (visObs) visObs.observe(container);

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });

  const renderFrame = (now) => {
    rafId = window.requestAnimationFrame(renderFrame);
    if (!visible || document.hidden) return;

    const t = reducedMotion ? 0 : (now - startTime) * 0.001;
    smoothPtr.x += (targetPtr.x - smoothPtr.x) * 0.055;
    smoothPtr.y += (targetPtr.y - smoothPtr.y) * 0.055;

    const baseRotY = isMobile ? -0.22 : -0.44;
    desk.rotation.y = baseRotY + smoothPtr.x * 0.24 + scrollRatio * 0.55;
    desk.rotation.x = 0.08 - smoothPtr.y * 0.12 + scrollRatio * 0.18;
    desk.position.y = -0.35 + Math.sin(t * 1.1) * 0.085 - scrollRatio * 0.6;

    mouse.rotation.y = 0.24 + Math.sin(t * 0.85) * 0.06 + smoothPtr.x * 0.18;
    mouse.position.y = Math.sin(t * 1.4 + 0.8) * 0.03;

    lidPivot.rotation.x = -0.34 - Math.min(scrollRatio * 0.25, 0.28);
    dust.rotation.y = t * 0.02 + smoothPtr.x * 0.04;
    camera.lookAt(isMobile ? 0 : 0.72, 0.35, 0);

    renderer.render(scene, camera);
  };

  onScroll();
  if (reducedMotion) {
    renderFrame(startTime);
    window.cancelAnimationFrame(rafId);
  } else {
    rafId = window.requestAnimationFrame(renderFrame);
  }

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    if (visObs) visObs.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    screenTex.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };
}
