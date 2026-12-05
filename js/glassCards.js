function createRoundedCardGeometry(THREE, w = 3.2, h = 2.0, r = 0.18, depth = 0.12) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function initGlassCards({ world }) {
  const { THREE, scene } = world;
  const overlays = Array.from(document.querySelectorAll('[data-card-overlay]'));
  const isMobile = () => window.innerWidth < 768;

  const cardSpecs = [
    { x: -2.1, y: 0.15, z: -8, rotY: 0.26, lightCol: 0x8b5cf6 },
    { x: 2.1, y: -0.1, z: -16, rotY: -0.28, lightCol: 0xe879f9 },
    { x: -2.1, y: 0.1, z: -24, rotY: 0.26, lightCol: 0x22d3ee },
    { x: 2.1, y: 0.0, z: -32, rotY: -0.26, lightCol: 0xffd166 },
  ];

  let hoveredIdx = -1;
  overlays.forEach((ov, idx) => {
    ov.addEventListener('mouseenter', () => {
      hoveredIdx = idx;
    });
    ov.addEventListener('mouseleave', () => {
      if (hoveredIdx === idx) hoveredIdx = -1;
    });
  });

  let tunnelGroup = null;
  let cards = [];
  let slabsGroup = null;

  const createTunnel = () => {
    const g = new THREE.Group();
    const cardGeo = createRoundedCardGeometry(THREE, 3.2, 2.0, 0.18, 0.12);

    cards = cardSpecs.map((spec, idx) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0xf2f5fa,
        transmission: 1,
        thickness: 0.5,
        ior: 1.4,
        roughness: 0.15,
        iridescence: 0.8,
        clearcoat: 1,
      });
      const mesh = new THREE.Mesh(cardGeo, mat);
      mesh.position.set(spec.x, spec.y, spec.z);
      mesh.rotation.y = spec.rotY;

      const backLight = new THREE.PointLight(spec.lightCol, 2.8, 10);
      backLight.position.set(spec.x * 1.15, spec.y, spec.z - 1.2);
      g.add(mesh, backLight);
      return { mesh, spec, idx };
    });

    // Twisted chrome column (TubeGeometry with spiral twist) in the gaps
    const spiralPts = [];
    for (let i = 0; i <= 90; i++) {
      const t = i / 90;
      const z = -9 - t * 22;
      const a = t * Math.PI * 6;
      spiralPts.push(new THREE.Vector3(Math.cos(a) * 0.45, Math.sin(a) * 0.45 - 0.1, z));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
    const tubeGeo = new THREE.TubeGeometry(spiralCurve, 90, 0.12, 12, false);
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf2f5fa, metalness: 1.0, roughness: 0.08 });
    g.add(new THREE.Mesh(tubeGeo, chromeMat));

    scene.add(g);
    return g;
  };

  const disposeTunnel = () => {
    if (!tunnelGroup) return;
    scene.remove(tunnelGroup);
    tunnelGroup.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    tunnelGroup = null;
    cards = [];
  };

  const createJourneySlabs = () => {
    const g = new THREE.Group();
    const slabGeo = createRoundedCardGeometry(THREE, 2.8, 2.2, 0.14, 0.14);
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      transmission: 0.92,
      thickness: 0.4,
      ior: 1.42,
      roughness: 0.12,
      iridescence: 0.7,
      clearcoat: 1,
    });

    [-4.2, 0, 4.2].forEach((xPos) => {
      const slab = new THREE.Mesh(slabGeo, mat);
      slab.position.set(xPos, -2.0, -58.5);
      g.add(slab);
    });
    scene.add(g);
    return g;
  };

  const disposeSlabs = () => {
    if (!slabsGroup) return;
    scene.remove(slabsGroup);
    slabsGroup.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    slabsGroup = null;
  };

  const projVec = new THREE.Vector3();
  let nearestDepth = 6.0;

  const update = (p, camera, dt, pointer) => {
    const needTunnel = !isMobile() && p >= 0.18 && p <= 0.65;
    if (needTunnel && !tunnelGroup) tunnelGroup = createTunnel();
    else if (!needTunnel && tunnelGroup) disposeTunnel();

    const needSlabs = !isMobile() && p >= 0.7 && p <= 0.96;
    if (needSlabs && !slabsGroup) slabsGroup = createJourneySlabs();
    else if (!needSlabs && slabsGroup) disposeSlabs();

    const showProjects = p >= 0.25 && p <= 0.58;
    let minD = 999;

    if (!showProjects) {
      overlays.forEach((ov) => {
        ov.style.opacity = '0';
        ov.style.pointerEvents = 'none';
      });
      return;
    }

    if (isMobile()) {
      // Mobile: clean stacked blur panels
      const activeIdx = Math.min(3, Math.max(0, Math.floor(((p - 0.28) / 0.27) * 4)));
      overlays.forEach((ov, idx) => {
        ov.style.position = 'relative';
        ov.style.transform = 'none';
        ov.style.opacity = idx === activeIdx ? '1' : '0.35';
        ov.style.pointerEvents = idx === activeIdx ? 'auto' : 'none';
      });
      return;
    }

    // Desktop: project 3D card positions to screen space & tilt hovered card up to 8 deg
    const maxTilt = (8 * Math.PI) / 180;
    cards.forEach((c, idx) => {
      const targetRotX = hoveredIdx === idx ? -(pointer?.y || 0) * maxTilt : 0;
      const targetRotY = c.spec.rotY + (hoveredIdx === idx ? (pointer?.x || 0) * maxTilt : 0);
      c.mesh.rotation.x += (targetRotX - c.mesh.rotation.x) * Math.min(1, dt * 10);
      c.mesh.rotation.y += (targetRotY - c.mesh.rotation.y) * Math.min(1, dt * 10);

      const dist = camera.position.distanceTo(c.mesh.position);
      if (dist < minD) minD = dist;

      projVec.copy(c.mesh.position).project(camera);
      const ov = overlays[idx];
      if (!ov) return;

      const inFront = projVec.z < 1 && c.mesh.position.z < camera.position.z - 0.5;
      if (!inFront || dist > 22) {
        ov.style.opacity = '0';
        ov.style.pointerEvents = 'none';
        return;
      }

      const sx = (projVec.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-projVec.y * 0.5 + 0.5) * window.innerHeight;
      const scale = Math.min(1.08, Math.max(0.55, 5.5 / Math.max(2.5, dist)));
      const fade = Math.min(1, Math.max(0, 1 - (dist - 8) / 10));

      ov.style.position = 'absolute';
      ov.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      ov.style.opacity = String(fade.toFixed(3));
      ov.style.pointerEvents = fade > 0.35 ? 'auto' : 'none';
      ov.style.filter = hoveredIdx !== -1 && hoveredIdx !== idx ? 'blur(2px)' : 'none';
    });

    if (minD < 999) nearestDepth = minD;
  };

  return {
    update,
    getNearestDepth: () => nearestDepth,
  };
}
