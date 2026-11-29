import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { toXYZ, EARTH_CLASSES as C, ROUTE, CITIES } from './earth';
import { isLand } from './land';

const N = 24000; // surface samples (Fibonacci sphere, so the spacing is even like a resampled scan)
const FOV = 30;
const FILL = 0.72; // share of the frame the globe's diameter takes; arcs and satellite need the rest
const INTRO_S = 3; // scan line sweeping from pole to pole on first view
const TILT = THREE.MathUtils.degToRad(23.4);
const R = Math.random;

// --- the globe as one point cloud: ocean, land, ice, then urban clusters ---------------
const pos = [];
const col = [];
const tint = new THREE.Color();
const add = (xyz, hex, jitter = 0.08) => {
  pos.push(...xyz);
  tint.set(hex).offsetHSL(0, 0, (R() - 0.5) * jitter).toArray(col, col.length);
};
const golden = Math.PI * (3 - Math.sqrt(5));
for (let i = 0; i < N; i++) {
  const y = 1 - (2 * (i + 0.5)) / N;
  const lat = (Math.asin(y) * 180) / Math.PI;
  const lon = ((((i * golden) % (2 * Math.PI)) * 180) / Math.PI) - 180;
  const land = isLand(lat, lon);
  const ice = lat < -62 || lat > 80 || (land && lat > 62 && lon > -75 && lon < -10); // Antarctica, Arctic, Greenland
  if (ice) add(toXYZ(lat, lon), C.ice.color);
  else if (land) add(toXYZ(lat, lon, 1.004), C.land.color, 0.25);
  else if (i % 2) add(toXYZ(lat, lon), C.ocean.color, 0.12); // ocean sampled sparser, like weak water returns
}
for (const { lat, lon } of CITIES) {
  for (let k = 0; k < 70; k++) {
    const g = () => (R() + R() + R() - 1.5) * 1.6; // rough gaussian, ~1.5 degrees across
    add(toXYZ(lat + g(), lon + g() / Math.cos((lat * Math.PI) / 180), 1.008), C.urban.color, 0.15);
  }
}

// --- the message: a dotted great-circle route lifted above the surface -----------------
const arc = [];
const tmp = [new THREE.Vector3(), new THREE.Vector3()];
for (let s = 0; s < ROUTE.length - 1; s++) {
  const a = tmp[0].set(...toXYZ(ROUTE[s].lat, ROUTE[s].lon));
  const b = tmp[1].set(...toXYZ(ROUTE[s + 1].lat, ROUTE[s + 1].lon));
  const angle = a.angleTo(b);
  const steps = Math.round(angle * 90);
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    // slerp a -> b, then lift by a height proportional to the hop length
    const p = a.clone().multiplyScalar(Math.sin((1 - t) * angle)).addScaledVector(b, Math.sin(t * angle)).divideScalar(Math.sin(angle));
    arc.push(p.multiplyScalar(1.01 + Math.sin(Math.PI * t) * angle * 0.14));
  }
}

const EarthScan = ({ onReady }) => {
  const mount = useRef(null);

  useEffect(() => {
    const el = mount.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('reduce-motion');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    } catch {
      return; // no WebGL: the glow and stars stay
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    const axis = new THREE.Group(); // tilted, does not spin: the satellite orbits in here
    axis.rotation.set(0.35, 0, TILT);
    scene.add(axis);
    const globe = new THREE.Group(); // spins about the polar axis
    globe.rotation.y = THREE.MathUtils.degToRad(-77); // start with India facing us
    axis.add(globe);

    // Dark core so the far side of the cloud is hidden, like a real single-sided scan.
    const coreGeo = new THREE.SphereGeometry(0.985, 48, 32);
    const coreMat = new THREE.MeshBasicMaterial({ color: '#030712' });
    globe.add(new THREE.Mesh(coreGeo, coreMat));

    // Surface points with two LiDAR effects added to three's point shader:
    //  - uScan: intro scan line moving pole to pole; points below it are not scanned yet.
    //  - uSat: the satellite's nadir (globe space); returns under it light up as it passes.
    const uniforms = {
      uScan: { value: still ? -2 : 1.1 },
      uSat: { value: new THREE.Vector3() },
      uGlow: { value: new THREE.Color('#e0f2fe') },
    };
    const material = new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, vertexColors: true });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'uniform float uScan; uniform vec3 uSat; uniform vec3 uGlow;\nvoid main() {')
        .replace('#include <fog_vertex>', `#include <fog_vertex>
          vec3 n = normalize(position);
          float behind = n.y - uScan;
          float front = 1.0 - smoothstep(0.0, 0.18, behind);
          float swath = smoothstep(0.985, 0.998, dot(n, uSat));
          float glow = max(front, swath);
          vColor.rgb = mix(vColor.rgb, uGlow, glow);
          gl_PointSize += glow * 1.3;
          if (behind < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`);
    };
    const surfGeo = new THREE.BufferGeometry();
    surfGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    surfGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    globe.add(new THREE.Points(surfGeo, material));

    // The route, recoloured every frame so a bright pulse travels along it.
    const arcGeo = new THREE.BufferGeometry().setFromPoints(arc);
    const arcColors = new Float32Array(arc.length * 3);
    arcGeo.setAttribute('color', new THREE.BufferAttribute(arcColors, 3));
    const arcMat = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    globe.add(new THREE.Points(arcGeo, arcMat));
    const signal = new THREE.Color(C.signal.color);
    const white = new THREE.Color('#ffffff');
    const paintArc = (head) => {
      const c = new THREE.Color();
      for (let i = 0; i < arc.length; i++) {
        const d = (i / arc.length - head) / 0.05;
        const k = d < 0 && d > -6 ? Math.exp(d / 1.5) : Math.exp(-d * d); // comet: soft tail behind the head
        c.copy(signal).multiplyScalar(0.3 + 0.7 * k).lerp(white, k * 0.5).toArray(arcColors, i * 3);
      }
      arcGeo.attributes.color.needsUpdate = true;
    };
    paintArc(still ? 2 : -1);

    // A small LiDAR satellite on an ISS-like orbit (GEDI flies there), with its beam to the ground.
    const sat = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3()]),
      new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, color: '#ffffff' }),
    );
    const beamGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const beam = new THREE.Line(beamGeo, new THREE.LineBasicMaterial({ color: '#67e8f9', transparent: true, opacity: 0.6 }));
    const orbit = new THREE.Group();
    orbit.rotation.x = THREE.MathUtils.degToRad(51.6);
    orbit.add(sat, beam);
    axis.add(orbit);
    if (still) { sat.visible = false; beam.visible = false; }

    const placeSat = (t) => {
      const a = t * 0.5;
      sat.position.set(Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3);
      const b = beamGeo.attributes.position;
      b.setXYZ(0, sat.position.x, 0, sat.position.z);
      b.setXYZ(1, sat.position.x / 1.3, 0, sat.position.z / 1.3);
      b.needsUpdate = true;
      sat.getWorldPosition(uniforms.uSat.value);
      globe.worldToLocal(uniforms.uSat.value).normalize();
    };

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      const dist = 1 / (FILL * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * Math.min(1, camera.aspect));
      camera.position.set(0, 0, dist);
      camera.updateProjectionMatrix();
      if (still) renderer.render(scene, camera);
    };
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(el);
    resize();

    const mouse = { x: 0, y: 0 };
    const onMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    // Phones: a finger moving over the page (including while scrolling) steers the view too.
    const onTouch = (e) => e.touches[0] && onMove(e.touches[0]);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true });

    let visible = false;
    const viewObserver = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    viewObserver.observe(el);

    const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    let raf, start = null, last = null;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      if (!visible) { last = null; return; }
      start ??= now;
      const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - start) / 1000;
      uniforms.uScan.value = 1.1 - ease(t / INTRO_S) * 2.3;
      globe.rotation.y += dt * 0.12;
      placeSat(t);
      paintArc(t > INTRO_S ? (((t - INTRO_S) * 0.22) % 1.3) - 0.05 : -1);
      axis.rotation.x += (0.35 + mouse.y * 0.1 - axis.rotation.x) * 0.04;
      axis.rotation.y += (mouse.x * 0.25 - axis.rotation.y) * 0.04;
      renderer.render(scene, camera);
    };
    placeSat(0);
    renderer.render(scene, camera);
    onReady?.();
    if (!still) raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('touchstart', onTouch);
      viewObserver.disconnect();
      sizeObserver.disconnect();
      [surfGeo, arcGeo, beamGeo, coreGeo, sat.geometry].forEach((g) => g.dispose());
      [material, arcMat, coreMat, sat.material, beam.material].forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onReady]);

  return <div ref={mount} className="absolute inset-0" aria-hidden="true" />;
};

export default EarthScan;
