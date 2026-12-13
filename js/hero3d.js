/* Suzy Q's Navi Glow Salon and Spa — gold sculpture hero (Three.js)
   A single sculptural metal form, lit with a procedural studio environment.
   Degrades to a CSS gold orb when WebGL is unavailable. */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('glow-canvas');
const stage = canvas ? canvas.parentElement : null;

if (canvas && stage) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (error) {
    renderer = null;
  }

  if (renderer) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, 6.6);

    // Procedural studio environment for believable chrome reflections.
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;

    const group = new THREE.Group();
    scene.add(group);

    // Main sculptural knot
    const knotGeo = new THREE.TorusKnotGeometry(1.16, 0.34, 320, 44, 2, 3);
    const gold = new THREE.MeshPhysicalMaterial({
      color: 0xf3c877,
      metalness: 1,
      roughness: 0.17,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.4
    });
    const knot = new THREE.Mesh(knotGeo, gold);
    group.add(knot);

    // Framing radius: the furthest point of the sculpture from its centre.
    knotGeo.computeBoundingSphere();
    const FRAME_RADIUS = Math.max(knotGeo.boundingSphere.radius, 2.05) + 0.05;

    // Fine orbital ring
    const ringGeo = new THREE.TorusGeometry(2.05, 0.008, 8, 220);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe4c079,
      transparent: true,
      opacity: 0.5
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.set(Math.PI / 2.55, 0.18, 0);
    group.add(ring);

    const ring2 = ring.clone();
    ring2.scale.setScalar(0.72);
    ring2.material = ringMat.clone();
    ring2.material.opacity = 0.28;
    ring2.rotation.set(Math.PI / 1.7, -0.4, 0.4);
    group.add(ring2);

    // Lights (environment carries most of the reflection work)
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(4, 5, 6);
    scene.add(key);

    const rim = new THREE.PointLight(0xffd7a0, 22, 14, 2);
    rim.position.set(-4, -2.5, 3);
    scene.add(rim);

    const fill = new THREE.PointLight(0xffffff, 12, 12, 2);
    fill.position.set(2.5, -3.5, -2);
    scene.add(fill);

    // Pointer parallax
    const pointer = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };

    function onPointerMove(event) {
      const rect = stage.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      target.x = Math.max(-0.5, Math.min(0.5, px));
      target.y = Math.max(-0.5, Math.min(0.5, py));
    }

    if (window.matchMedia('(hover: hover)').matches && !prefersReduced) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      stage.addEventListener('pointerleave', () => {
        target.x = 0;
        target.y = 0;
      });
    }

    // Sizing
    function resize() {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;

      // Fit the whole sculpture inside the frame, on any aspect ratio.
      const halfV = THREE.MathUtils.degToRad(camera.fov / 2);
      const halfH = Math.atan(Math.tan(halfV) * camera.aspect);
      const halfFov = Math.min(halfV, halfH);
      camera.position.z = (FRAME_RADIUS / Math.sin(halfFov)) * 1.18;
      camera.updateProjectionMatrix();
    }

    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    resize();

    // Animation loop, paused when off-screen or tab hidden
    let visible = true;
    let rafId = 0;
    const clock = new THREE.Clock();

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visible = entry.isIntersecting;
          if (visible && !prefersReduced) start();
        });
      },
      { threshold: 0.02 }
    );
    io.observe(stage);

    function renderFrame(elapsed) {
      const t = elapsed * 0.001;

      pointer.x += (target.x - pointer.x) * 0.045;
      pointer.y += (target.y - pointer.y) * 0.045;

      knot.rotation.y = t * 0.16 + pointer.x * 0.55;
      knot.rotation.x = Math.sin(t * 0.28) * 0.16 + pointer.y * 0.35;
      knot.rotation.z = Math.sin(t * 0.19) * 0.1;

      group.position.y = Math.sin(t * 0.45) * 0.04;
      group.rotation.z = Math.sin(t * 0.22) * 0.03;

      ring.rotation.z = t * 0.035;
      ring2.rotation.z = -t * 0.05;

      renderer.render(scene, camera);
    }

    function loop() {
      if (!visible || !document.body.contains(stage)) return;
      renderFrame(clock.getElapsedTime());
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      if (rafId) return;
      rafId = requestAnimationFrame(loop);
    }

    renderFrame(0.001);
    document.body.classList.add('has-3d');

    if (prefersReduced) {
      renderFrame(2.4);
      renderer.render(scene, camera);
    } else {
      start();
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (visible) {
        start();
      }
    });

    // Re-render once fonts/layout settle without restarting the loop
    window.addEventListener('load', resize);
  }
}
