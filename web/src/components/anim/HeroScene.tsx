/**
 * Lazy three.js hero scene (particle network).
 * Scope: Pauses offscreen, disposes GPU resources on unmount, static frame under reduced motion.
 */
"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { isLowPower, prefersReducedMotion } from "@/lib/gsap";

/** Interactive particle network. Lazy-loaded, client-only, decorative (aria-hidden). Pauses when offscreen or
 *  the tab is hidden, renders one static frame for reduced motion, uses fewer nodes on weak devices,
 *  and disposes every GPU resource on unmount. */
export default function HeroScene() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current; if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" }); }
    catch { return; } // no WebGL: the CSS gradient background remains
    const low = isLowPower(), reduce = prefersReducedMotion();
    const N = low ? 45 : 110, LINK = low ? 2.1 : 1.9;
    renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 1.5));
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100); camera.position.z = 9;
    const group = new THREE.Group(); scene.add(group);

    const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
    for (let i = 0; i < N * 3; i++) { pos[i] = (Math.random() - 0.5) * (i % 3 === 0 ? 16 : i % 3 === 1 ? 9 : 6); vel[i] = (Math.random() - 0.5) * 0.004; }
    const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({ size: 0.09, transparent: true, opacity: 0.95, depthWrite: false });
    group.add(new THREE.Points(pGeo, pMat));

    const maxSeg = N * 6, lPos = new Float32Array(maxSeg * 6);
    const lGeo = new THREE.BufferGeometry(); const lAttr = new THREE.BufferAttribute(lPos, 3); lAttr.setUsage(THREE.DynamicDrawUsage);
    lGeo.setAttribute("position", lAttr);
    const lMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.28, depthWrite: false });
    group.add(new THREE.LineSegments(lGeo, lMat));

    // floating wireframe icosahedron as a focal object
    const iGeo = new THREE.IcosahedronGeometry(1.5, 1), iMat = new THREE.MeshBasicMaterial({ wireframe: true, transparent: true, opacity: 0.35 });
    const ico = new THREE.Mesh(iGeo, iMat); ico.position.set(low ? 0 : 3.6, 0.3, -1); scene.add(ico);

    let running = false, raf = 0, visible = true;
    const draw = () => renderer.render(scene, camera);

    const colors = () => {
      const cs = getComputedStyle(document.documentElement);
      const a = cs.getPropertyValue("--accent").trim() || "#2dd4bf", b = cs.getPropertyValue("--accent-3").trim() || "#8b5cf6";
      pMat.color.set(a); lMat.color.set(a); iMat.color.set(b);
      const light = document.documentElement.dataset.theme === "light";
      pMat.opacity = light ? 0.8 : 0.95; lMat.opacity = light ? 0.35 : 0.28;
    };
    colors();
    const mo = new MutationObserver(() => { colors(); if (!running) draw(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(() => { resize(); if (!running) draw(); }); ro.observe(el); resize();

    const mouse = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; };
    if (!low && !reduce) window.addEventListener("pointermove", onMove, { passive: true });

    function step() {
      for (let i = 0; i < N * 3; i++) {
        pos[i] += vel[i];
        const lim = i % 3 === 0 ? 8 : i % 3 === 1 ? 4.5 : 3;
        if (Math.abs(pos[i]) > lim) vel[i] *= -1;
      }
      (pGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      let s = 0;
      for (let i = 0; i < N && s < maxSeg; i++) for (let j = i + 1; j < N && s < maxSeg; j++) {
        const dx = pos[i * 3] - pos[j * 3], dy = pos[i * 3 + 1] - pos[j * 3 + 1], dz = pos[i * 3 + 2] - pos[j * 3 + 2];
        if (dx * dx + dy * dy + dz * dz < LINK * LINK) {
          lPos.set([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]], s * 6); s++;
        }
      }
      lGeo.setDrawRange(0, s * 2); lAttr.needsUpdate = true;
      group.rotation.y += (mouse.x * 0.6 - group.rotation.y) * 0.03;
      group.rotation.x += (mouse.y * 0.3 - group.rotation.x) * 0.03;
      ico.rotation.x += 0.0035; ico.rotation.y += 0.005;
    }

    const loop = () => { step(); draw(); raf = requestAnimationFrame(loop); };
    const sync = () => {
      const should = visible && !document.hidden && !reduce;
      if (should && !running) { running = true; raf = requestAnimationFrame(loop); }
      else if (!should && running) { running = false; cancelAnimationFrame(raf); }
    };
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; sync(); }); io.observe(el);
    document.addEventListener("visibilitychange", sync);
    step(); draw(); sync(); // reduced motion: a single static frame

    return () => {
      running = false; cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect(); mo.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onMove);
      pGeo.dispose(); pMat.dispose(); lGeo.dispose(); lMat.dispose(); iGeo.dispose(); iMat.dispose();
      renderer.dispose(); renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);
  return <div ref={host} aria-hidden className="absolute inset-0" />;
}
