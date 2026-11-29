import { useEffect, useRef } from "react";
import type { BufferGeometry, Material, Mesh, MeshLambertMaterial } from "three";
import type { Quality } from "@/lib/game/economy";
import type { Species } from "@/lib/game/catalog";

const FUR: Record<Species, number> = { cat: 0xc4a484, dog: 0x8d6249, owl: 0x6d6458 };
const CHEST: Record<Species, number> = { cat: 0xf1e6d4, dog: 0xe7d3b8, owl: 0xe6dcc8 };

export function Hero({
  species,
  quality,
  tapToken,
  cosmetic,
  reduced,
}: {
  species: Species;
  quality: Quality;
  tapToken: number;
  cosmetic: string;
  reduced: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const squash = useRef(0);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => {
    squash.current = reduced ? 0 : 1;
  }, [tapToken, reduced]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    let raf = 0;
    const cleanups: Array<() => void> = [];

    void (async () => {
      const THREE = await import("three");
      if (dead || !host.current) return;
      const renderer = new THREE.WebGLRenderer({
        antialias: quality !== "low",
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: quality === "low" ? "low-power" : "high-performance",
      });
      const dprCap = quality === "low" ? 1 : quality === "medium" ? 1.25 : quality === "high" ? 1.5 : 2;
      renderer.setPixelRatio(Math.min(dprCap, window.devicePixelRatio || 1));
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      el.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40);
      camera.position.set(0.28, 1.22, 3.35);
      camera.lookAt(0, 0.98, 0);

      scene.add(new THREE.AmbientLight(0xfff8ee, 1.35));
      const hemi = new THREE.HemisphereLight(0xfff6ea, 0x6d7a68, 0.9);
      scene.add(hemi);
      const key = new THREE.DirectionalLight(0xfff4e4, 2.1);
      key.position.set(1.8, 3.2, 2.8);
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xe7f0df, 1.1);
      fill.position.set(-2.4, 1.6, 2.2);
      scene.add(fill);
      const rim = new THREE.DirectionalLight(0xf0d2b4, 0.4);
      rim.position.set(-1.2, 2.4, -2.4);
      scene.add(rim);

      const fur = new THREE.MeshLambertMaterial({ color: FUR[species], emissive: FUR[species], emissiveIntensity: 0.22 });
      const chest = new THREE.MeshLambertMaterial({ color: CHEST[species], emissive: CHEST[species], emissiveIntensity: 0.12 });
      const ink = new THREE.MeshLambertMaterial({ color: 0x1a1e1b });
      const clay = new THREE.MeshLambertMaterial({ color: 0xc4a484, emissive: 0xc4a484, emissiveIntensity: 0.15 });
      const paper = new THREE.MeshLambertMaterial({ color: 0xfffaf3, emissive: 0xfffaf3, emissiveIntensity: 0.2 });
      const mats = [fur, chest, ink, clay, paper];
      const geos: BufferGeometry[] = [];
      const mesh = (geo: BufferGeometry, mat: Material) => {
        geos.push(geo);
        const m = new THREE.Mesh(geo, mat);
        return m;
      };

      const root = new THREE.Group();
      scene.add(root);
      const body = mesh(new THREE.SphereGeometry(0.72, quality === "low" ? 16 : 28, quality === "low" ? 12 : 20), fur);
      body.scale.set(species === "dog" ? 1.2 : 1.02, species === "owl" ? 0.92 : 0.84, species === "dog" ? 0.78 : 0.9);
      body.position.y = 0.86;
      root.add(body);
      const belly = mesh(new THREE.SphereGeometry(0.38, 16, 12), chest);
      belly.scale.set(0.85, 1.05, 0.45);
      belly.position.set(0, 0.78, species === "dog" ? 0.42 : 0.48);
      root.add(belly);

      const legGeo = new THREE.CylinderGeometry(0.07, 0.09, 0.34, quality === "low" ? 6 : 10);
      geos.push(legGeo);
      const paw = species === "owl" ? 0.22 : 0.28;
      for (const [x, z] of [[-paw, 0.18], [paw, 0.18], [-paw, -0.16], [paw, -0.16]] as const) {
        const leg = new THREE.Mesh(legGeo, fur);
        leg.position.set(x, 0.2, z);
        root.add(leg);
      }

      const head = new THREE.Group();
      head.position.set(0, species === "dog" ? 1.48 : 1.58, species === "dog" ? 0.28 : 0.08);
      root.add(head);
      const skull = mesh(new THREE.SphereGeometry(species === "owl" ? 0.5 : 0.46, 24, 18), fur);
      if (species === "owl") skull.scale.set(1.05, 1.12, 0.92);
      head.add(skull);

      if (species === "dog") {
        const snout = mesh(new THREE.SphereGeometry(0.22, 16, 12), chest);
        snout.scale.set(1, 0.75, 1.4);
        snout.position.set(0, -0.06, 0.38);
        head.add(snout);
      }
      if (species === "owl") {
        const disc = mesh(new THREE.CircleGeometry(0.28, 20), chest);
        disc.position.set(0, 0.02, 0.42);
        head.add(disc);
        const beak = mesh(new THREE.ConeGeometry(0.07, 0.16, 4), clay);
        beak.rotation.x = Math.PI / 2;
        beak.position.set(0, -0.04, 0.52);
        head.add(beak);
      } else {
        const nose = mesh(new THREE.SphereGeometry(0.045, 10, 8), clay);
        nose.position.set(0, species === "dog" ? -0.08 : -0.02, 0.46);
        head.add(nose);
        if (species === "cat") {
          const whisker = new THREE.BoxGeometry(0.22, 0.012, 0.012);
          geos.push(whisker);
          for (const [y, tilt] of [[0.02, 0.15], [-0.04, -0.12]] as const) {
            for (const side of [-1, 1]) {
              const w = new THREE.Mesh(whisker, ink);
              w.position.set(side * 0.28, y, 0.42);
              w.rotation.z = side * tilt;
              head.add(w);
            }
          }
        }
      }

      const eyeY = species === "owl" ? 0.08 : 0.08;
      const eyeZ = species === "owl" ? 0.4 : 0.38;
      const eyeS = species === "owl" ? 0.09 : 0.055;
      for (const x of [-0.16, 0.16]) {
        const eye = mesh(new THREE.SphereGeometry(eyeS, 12, 10), paper);
        eye.position.set(x, eyeY, eyeZ);
        head.add(eye);
        const pupil = mesh(new THREE.SphereGeometry(eyeS * 0.45, 10, 8), ink);
        pupil.position.set(x, eyeY, eyeZ + eyeS * 0.7);
        head.add(pupil);
      }

      const earGeo = new THREE.ConeGeometry(species === "dog" ? 0.12 : 0.16, species === "owl" ? 0.22 : 0.42, 4);
      geos.push(earGeo);
      const ears: Mesh[] = [];
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(earGeo, fur);
        ear.position.set(side * (species === "owl" ? 0.28 : 0.22), species === "owl" ? 0.42 : 0.42, 0);
        ear.rotation.z = side * (species === "dog" ? 0.55 : species === "owl" ? 0.2 : -0.08);
        if (species === "dog") ear.rotation.x = 0.55;
        if (species === "cat") ear.rotation.x = -0.15;
        head.add(ear);
        ears.push(ear);
      }

      const tail = new THREE.Group();
      for (let i = 0; i < 5; i += 1) {
        const seg = mesh(new THREE.SphereGeometry(0.1 - i * 0.012, 10, 8), fur);
        seg.position.set(0, i * 0.02, -i * 0.16);
        tail.add(seg);
      }
      tail.position.set(0, 0.95, -0.55);
      root.add(tail);

      if (cosmetic === "scarf" || cosmetic === "bow") {
        const scarf = mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 16), clay);
        scarf.position.y = 1.25;
        scarf.rotation.x = Math.PI / 2.4;
        root.add(scarf);
      }
      if (cosmetic === "cape") {
        const cape = mesh(new THREE.BoxGeometry(0.7, 0.7, 0.06), ink);
        cape.position.set(0, 1.05, -0.42);
        root.add(cape);
      }
      if (cosmetic === "monocle") {
        const ring = mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 16), clay);
        ring.position.set(0.16, 1.66, 0.48);
        root.add(ring);
      }

      const groundGeo = new THREE.CircleGeometry(1.35, 32);
      geos.push(groundGeo);
      const ground = new THREE.Mesh(
        groundGeo,
        new THREE.MeshLambertMaterial({ color: 0x4e5c52, emissive: 0x2c3830, emissiveIntensity: 0.4 }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = 0.01;
      scene.add(ground);
      mats.push(ground.material as MeshLambertMaterial);

      const resize = () => {
        const w = el.clientWidth || 320;
        const h = el.clientHeight || 360;
        renderer.setSize(w, h, false);
        camera.aspect = w / Math.max(1, h);
        camera.updateProjectionMatrix();
      };
      resize();
      const obs = new ResizeObserver(resize);
      obs.observe(el);
      let last = performance.now();
      const loop = (now: number) => {
        if (dead) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const breathe = reducedRef.current ? 0 : Math.sin(now / 700) * 0.015;
        body.scale.y = (species === "owl" ? 0.92 : 0.84) + breathe;
        if (!reducedRef.current) {
          tail.rotation.y = Math.sin(now / 420) * 0.35;
          ears.forEach((ear, i) => {
            ear.rotation.z = (i === 0 ? -1 : 1) * (0.15 + Math.sin(now / 900 + i) * 0.05);
          });
          head.rotation.y = Math.sin(now / 1300) * 0.08;
          head.rotation.z = Math.sin(now / 1000) * 0.03;
        }
        if (squash.current > 0) {
          squash.current = Math.max(0, squash.current - dt * 3.2);
          const k = Math.sin(squash.current * Math.PI);
          root.scale.set(1 + k * 0.08, 1 - k * 0.1, 1 + k * 0.08);
        } else root.scale.set(1, 1, 1);
        renderer.render(scene, camera);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      cleanups.push(() => {
        cancelAnimationFrame(raf);
        obs.disconnect();
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
        renderer.dispose();
        renderer.domElement.remove();
      });
    })();

    return () => {
      dead = true;
      cleanups.forEach((fn) => fn());
    };
  }, [species, quality, cosmetic]);

  return <div ref={host} className="hero-stage" />;
}
