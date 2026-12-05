import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function createMonogramTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#F2F5FA';
  ctx.font = '800 160px Syne, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#8B5CF6';
  ctx.shadowBlur = 24;
  ctx.fillText('D', size / 2, size / 2 + 8);
  return new THREE.CanvasTexture(c);
}

export function initWorld({ tier }) {
  const canvas = document.getElementById('webgl-canvas');
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  const getDprCap = (t) => (t === 'low' ? 1.5 : 2);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getDprCap(tier)));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.transmissionResolutionScale = 1;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07080c);
  scene.fog = new THREE.FogExp2(0x07080c, 0.024);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 1.2;

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 0.15, 13.7);

  // Scene lights
  const ambient = new THREE.AmbientLight(0x8b5cf6, 0.55);
  const keyLight = new THREE.DirectionalLight(0xf2f5fa, 1.5);
  keyLight.position.set(6, 10, 8);
  const violetFill = new THREE.PointLight(0x8b5cf6, 3.0, 36);
  violetFill.position.set(0, 1.5, 4);
  const magentaFill = new THREE.PointLight(0xe879f9, 3.2, 42);
  magentaFill.position.set(-4, 2, -20);
  const tealLab = new THREE.PointLight(0x22d3ee, 3.0, 32);
  tealLab.position.set(0, 0.5, -46);
  scene.add(ambient, keyLight, violetFill, magentaFill, tealLab);

  // Scene 0 & Scene 6 Emblem: Glass torus (r=0.6, tube=0.06) + glowing "D" monogram + figure-eight loop
  const emblemGroup = new THREE.Group();
  emblemGroup.position.set(0, 0, 10.5);

  const emblemRingGeo = new THREE.TorusGeometry(0.6, 0.06, 24, 64);
  const emblemRingMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transmission: 1,
    ior: 1.45,
    roughness: 0.05,
    iridescence: 0.8,
    thickness: 0.3,
  });
  const emblemRing = new THREE.Mesh(emblemRingGeo, emblemRingMat);

  const monoTex = createMonogramTexture();
  const monoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.65, 0.65),
    new THREE.MeshBasicMaterial({ map: monoTex, transparent: true, side: THREE.DoubleSide })
  );

  // Additive figure-eight loop under emblem
  const fig8Pts = [];
  const totalFig8 = 120;
  for (let i = 0; i <= totalFig8; i++) {
    const t = (i / totalFig8) * Math.PI * 2;
    fig8Pts.push(new THREE.Vector3(Math.sin(t) * 0.75, -0.95, Math.sin(t * 2) * 0.32));
  }
  const fig8Geo = new THREE.BufferGeometry().setFromPoints(fig8Pts);
  const fig8Mat = new THREE.LineBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
  });
  const fig8Line = new THREE.Line(fig8Geo, fig8Mat);

  emblemGroup.add(emblemRing, monoPlane, fig8Line);
  scene.add(emblemGroup);

  // Intro 3D Rocket launching portfolio up from below
  const rocketGroup = new THREE.Group();
  const rocketBodyMat = new THREE.MeshStandardMaterial({ color: 0xf2f5fa, metalness: 0.9, roughness: 0.16 });
  const rocketAccentMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, metalness: 0.7, roughness: 0.25 });
  const finMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, metalness: 0.8, roughness: 0.2 });

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 20), rocketAccentMat);
  nose.position.y = 0.88;
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.05, 20), rocketBodyMat);
  fuselage.position.y = 0.0;
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.25, 16), finMat);
  nozzle.position.y = -0.62;

  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.34), finMat);
    const a = (i / 4) * Math.PI * 2;
    fin.position.set(Math.cos(a) * 0.32, -0.35, Math.sin(a) * 0.32);
    fin.rotation.y = -a;
    rocketGroup.add(fin);
  }

  const exhaustMat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
  });
  const exhaustFlame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 14), exhaustMat);
  exhaustFlame.rotation.x = Math.PI;
  exhaustFlame.position.y = -1.35;
  const rocketLight = new THREE.PointLight(0xffd166, 4.5, 18);
  rocketLight.position.y = -1.2;

  rocketGroup.add(nose, fuselage, nozzle, exhaustFlame, rocketLight);
  rocketGroup.position.set(0, -6.5, 10.6);
  rocketGroup.visible = false;
  scene.add(rocketGroup);

  // Scene 1 Chrome Torus orbiting slowly to the right of Hero title
  const chromeTorus = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.24, 28, 72),
    new THREE.MeshStandardMaterial({ color: 0xf2f5fa, metalness: 1.0, roughness: 0.08 })
  );
  chromeTorus.position.set(2.3, 0.35, 3.8);
  scene.add(chromeTorus);

  // Scene 4 & 5 Lazy Lab Hall (reflective floor 60%, 6 slim pillars, glass cylinder cage + 40 tension cables)
  let labGroup = null;
  const createLabHall = () => {
    const g = new THREE.Group();

    const floorGeo = new THREE.PlaneGeometry(36, 44);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b0e18,
      metalness: 0.85,
      roughness: 0.22,
      envMapIntensity: 1.4,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(0, -3.5, -52);
    g.add(floor);

    // 6 slim pillars
    const pillarGeo = new THREE.CylinderGeometry(0.14, 0.14, 8, 12);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1d2236, metalness: 0.9, roughness: 0.2 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pMesh = new THREE.Mesh(pillarGeo, pillarMat);
      pMesh.position.set(Math.cos(a) * 5.2, 0.5, -46 + Math.sin(a) * 5.2);
      g.add(pMesh);
    }

    // Glass cylinder cage (radius 1.4, height 2.6)
    const cageGeo = new THREE.CylinderGeometry(1.4, 1.4, 2.6, 36, 1, true);
    const cageMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.92,
      ior: 1.42,
      roughness: 0.08,
      iridescence: 0.4,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const cage = new THREE.Mesh(cageGeo, cageMat);
    cage.position.set(0, -2.1, -46);
    g.add(cage);

    // 40 thin cables in tension to ceiling
    const cablePts = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      cablePts.push(
        new THREE.Vector3(Math.cos(a) * 1.42, -0.8, -46 + Math.sin(a) * 1.42),
        new THREE.Vector3(Math.cos(a) * 2.1, 4.5, -46 + Math.sin(a) * 2.1)
      );
    }
    const cableGeo = new THREE.BufferGeometry().setFromPoints(cablePts);
    const cableMat = new THREE.LineBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.35 });
    g.add(new THREE.LineSegments(cableGeo, cableMat));

    scene.add(g);
    return g;
  };

  const disposeLabHall = () => {
    if (!labGroup) return;
    scene.remove(labGroup);
    labGroup.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
    labGroup = null;
  };

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', onResize);

  const update = (p, introFinished, introP, dt) => {
    // Emblem & Rocket launch animation: Scene 0 burst vs Scene 6 return loop
    if (!introFinished) {
      emblemGroup.visible = true;
      emblemGroup.position.set(0, 0, 10.5);
      const burstScale = introP > 0.78 ? 1 + ((introP - 0.78) / 0.22) * 5.0 : 1.0;
      emblemGroup.scale.setScalar(burstScale);
      emblemRing.rotation.y += dt * 0.9;
      emblemRing.rotation.x = Math.sin(introP * Math.PI) * 0.35;
      fig8Geo.setDrawRange(0, Math.floor(Math.min(1, introP / 0.8) * totalFig8));

      // Rocket blasts up from below during introP 0.48 -> 1.0 carrying the portfolio up
      if (introP >= 0.48) {
        rocketGroup.visible = true;
        const rT = Math.min(1, (introP - 0.48) / 0.52);
        const ease = 1 - Math.pow(1 - rT, 3);
        rocketGroup.position.set(0, -4.8 + ease * 11.5, 10.6);
        rocketGroup.rotation.y = rT * Math.PI * 1.5;
        exhaustFlame.scale.set(1, 0.8 + Math.sin(introP * 45) * 0.35, 1);
      } else {
        rocketGroup.visible = false;
      }
    } else if (p >= 0.88) {
      rocketGroup.visible = false;
      // Return emblem at end of Contact pull-out to close loop
      emblemGroup.visible = true;
      emblemGroup.position.set(0, 0.2, -77.5);
      emblemGroup.scale.setScalar(1.3);
      emblemRing.rotation.y = p * 12;
      fig8Geo.setDrawRange(0, totalFig8);
    } else {
      rocketGroup.visible = false;
      emblemGroup.visible = false;
    }

    // Chrome torus in Hero
    chromeTorus.visible = p < 0.22;
    chromeTorus.rotation.x = p * 8 + 0.4;
    chromeTorus.rotation.y = p * 12;

    // Lazy-create Lab & Journey hall within 0.1 of range [0.55..0.90]
    const needLab = introFinished && p >= 0.45 && p <= 0.95;
    if (needLab && !labGroup) {
      labGroup = createLabHall();
    } else if (!needLab && labGroup) {
      disposeLabHall();
    }
  };

  return {
    THREE,
    renderer,
    scene,
    camera,
    setTier: (t) => renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getDprCap(t))),
    update,
  };
}
