function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function createSharedMaps(THREE) {
  // 1. Photovoltaic Solar Cell Grid Texture
  const solarCanvas = document.createElement('canvas');
  solarCanvas.width = 256;
  solarCanvas.height = 256;
  const sCtx = solarCanvas.getContext('2d');
  sCtx.fillStyle = '#09152e';
  sCtx.fillRect(0, 0, 256, 256);
  const cols = 4;
  const rows = 8;
  const cw = 256 / cols;
  const ch = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = ((r + c) % 2 === 0) ? '#0f2554' : '#0b1d42';
      sCtx.fillStyle = shade;
      sCtx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
      // Fine finger lines
      sCtx.fillStyle = 'rgba(148, 197, 255, 0.25)';
      for (let f = 1; f < 4; f++) {
        sCtx.fillRect(c * cw + 2, r * ch + (ch / 4) * f, cw - 4, 1);
      }
      // Silver busbars
      sCtx.fillStyle = 'rgba(215, 228, 245, 0.65)';
      sCtx.fillRect(c * cw + cw * 0.33, r * ch + 2, 1.5, ch - 4);
      sCtx.fillRect(c * cw + cw * 0.66, r * ch + 2, 1.5, ch - 4);
    }
  }
  const solarTex = new THREE.CanvasTexture(solarCanvas);
  solarTex.colorSpace = THREE.SRGBColorSpace;
  solarTex.anisotropy = 4;

  // 2. Crinkled Gold Kapton Foil Bump Texture
  const foilCanvas = document.createElement('canvas');
  foilCanvas.width = 256;
  foilCanvas.height = 256;
  const fCtx = foilCanvas.getContext('2d');
  fCtx.fillStyle = '#808080';
  fCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 8 + Math.random() * 26;
    const ang = Math.random() * Math.PI * 2;
    const lum = 70 + Math.floor(Math.random() * 130);
    fCtx.strokeStyle = `rgb(${lum},${lum},${lum})`;
    fCtx.lineWidth = 1 + Math.random() * 2;
    fCtx.beginPath();
    fCtx.moveTo(x, y);
    fCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    fCtx.stroke();
  }
  const foilBump = new THREE.CanvasTexture(foilCanvas);
  foilBump.wrapS = THREE.RepeatWrapping;
  foilBump.wrapT = THREE.RepeatWrapping;

  // 3. Brushed Titanium Micro-Grain Bump Texture
  const brushCanvas = document.createElement('canvas');
  brushCanvas.width = 256;
  brushCanvas.height = 256;
  const bCtx = brushCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const g = 108 + Math.floor(Math.random() * 44);
    bCtx.fillStyle = `rgb(${g},${g},${g})`;
    bCtx.fillRect(0, y, 256, 1);
  }
  const brushBump = new THREE.CanvasTexture(brushCanvas);
  brushBump.wrapS = THREE.RepeatWrapping;
  brushBump.wrapT = THREE.RepeatWrapping;

  // 4. Micro-Circuit PCB Texture
  const pcbCanvas = document.createElement('canvas');
  pcbCanvas.width = 256;
  pcbCanvas.height = 256;
  const pCtx = pcbCanvas.getContext('2d');
  pCtx.fillStyle = '#0a121c';
  pCtx.fillRect(0, 0, 256, 256);
  pCtx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
  pCtx.lineWidth = 1.5;
  for (let i = 0; i < 36; i++) {
    const sx = Math.floor(Math.random() * 16) * 16;
    const sy = Math.floor(Math.random() * 16) * 16;
    pCtx.beginPath();
    pCtx.moveTo(sx, sy);
    pCtx.lineTo(sx + (Math.random() > 0.5 ? 48 : -32), sy);
    pCtx.lineTo(sx + (Math.random() > 0.5 ? 48 : -32), sy + (Math.random() > 0.5 ? 32 : -32));
    pCtx.stroke();
  }
  // Gold IC pads & SMD chips
  for (let i = 0; i < 18; i++) {
    const cx = 16 + Math.floor(Math.random() * 13) * 16;
    const cy = 16 + Math.floor(Math.random() * 13) * 16;
    pCtx.fillStyle = '#141a26';
    pCtx.fillRect(cx - 8, cy - 8, 16, 16);
    pCtx.strokeStyle = '#eab308';
    pCtx.lineWidth = 1;
    pCtx.strokeRect(cx - 8, cy - 8, 16, 16);
  }
  const pcbTex = new THREE.CanvasTexture(pcbCanvas);
  pcbTex.colorSpace = THREE.SRGBColorSpace;

  return { solarTex, foilBump, brushBump, pcbTex };
}

function createMaterials(THREE, maps) {
  return {
    titanium: new THREE.MeshStandardMaterial({
      color: 0xd0d7e2,
      metalness: 0.92,
      roughness: 0.22,
      bumpMap: maps.brushBump,
      bumpScale: 0.012,
      envMapIntensity: 1.5,
    }),
    darkAlloy: new THREE.MeshStandardMaterial({
      color: 0x1b2130,
      metalness: 0.85,
      roughness: 0.34,
      bumpMap: maps.brushBump,
      bumpScale: 0.01,
      envMapIntensity: 1.3,
    }),
    carbon: new THREE.MeshPhysicalMaterial({
      color: 0x13161f,
      metalness: 0.28,
      roughness: 0.42,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
    }),
    goldFoil: new THREE.MeshStandardMaterial({
      color: 0xe6a817,
      metalness: 0.95,
      roughness: 0.26,
      bumpMap: maps.foilBump,
      bumpScale: 0.03,
      envMapIntensity: 1.6,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xd97742,
      metalness: 0.95,
      roughness: 0.18,
      envMapIntensity: 1.5,
    }),
    violetAnodized: new THREE.MeshStandardMaterial({
      color: 0x7c4dff,
      metalness: 0.88,
      roughness: 0.2,
      envMapIntensity: 1.4,
    }),
    solar: new THREE.MeshPhysicalMaterial({
      map: maps.solarTex,
      metalness: 0.65,
      roughness: 0.16,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.5,
    }),
    pcb: new THREE.MeshStandardMaterial({
      map: maps.pcbTex,
      roughness: 0.36,
      metalness: 0.45,
      emissive: 0x0d3842,
      emissiveIntensity: 0.55,
    }),
    glassLens: new THREE.MeshPhysicalMaterial({
      color: 0xe8f6ff,
      transmission: 0.92,
      ior: 1.54,
      roughness: 0.04,
      thickness: 0.35,
      iridescence: 0.7,
      clearcoat: 1.0,
    }),
    rotorBlur: new THREE.MeshBasicMaterial({
      color: 0x94d8f8,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    beaconCyan: new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
    beaconAmber: new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffd166,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    }),
  };
}

// 1. Orbital Telemetry Satellite
function buildSatellite(THREE, mats) {
  const root = new THREE.Group();

  // Hexagonal gold-foil thermal bus
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.72, 6), mats.goldFoil);
  bus.rotation.z = Math.PI / 2;
  root.add(bus);

  // Structural titanium end-collars
  for (const sx of [-0.36, 0.36]) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 16), mats.titanium);
    collar.rotation.z = Math.PI / 2;
    collar.position.x = sx;
    root.add(collar);
  }

  // Parabolic high-gain dish (LatheGeometry) on +X nose
  const dishPts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    dishPts.push(new THREE.Vector2(t * 0.42, t * t * 0.14));
  }
  const dishGroup = new THREE.Group();
  dishGroup.position.set(0.42, 0, 0);
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 24), mats.titanium);
  dish.rotation.z = -Math.PI / 2;
  dishGroup.add(dish);

  const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.05, 0.24, 12), mats.darkAlloy);
  feedHorn.rotation.z = -Math.PI / 2;
  feedHorn.position.x = 0.14;
  dishGroup.add(feedHorn);
  root.add(dishGroup);

  // Optical camera pod on -X/bottom
  const optics = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 16), mats.darkAlloy);
  optics.position.set(-0.12, -0.34, 0);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), mats.glassLens);
  lens.position.set(-0.12, -0.43, 0);
  root.add(optics, lens);

  // Articulated Solar Wings along Z
  const wingsGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.55, 8), mats.titanium);
    mast.rotation.x = Math.PI / 2;
    mast.position.z = side * 1.05;
    wingsGroup.add(mast);

    for (let seg = 0; seg < 2; seg++) {
      const panelFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.56), mats.darkAlloy);
      panelFrame.position.set(0, 0, side * (0.68 + seg * 0.62));
      const cells = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.032, 0.52), mats.solar);
      cells.position.copy(panelFrame.position);
      wingsGroup.add(panelFrame, cells);
    }
  }
  root.add(wingsGroup);

  // Telemetry beacon
  const beaconMat = mats.beaconCyan.clone();
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), beaconMat);
  beacon.position.set(-0.36, 0.26, 0);
  root.add(beacon);

  return {
    root,
    animate: (t) => {
      wingsGroup.rotation.z = Math.sin(t * 0.55) * 0.32;
      dishGroup.rotation.y = Math.sin(t * 0.8) * 0.18;
      beaconMat.emissiveIntensity = 1.0 + Math.max(0, Math.sin(t * 4.5)) * 2.2;
    },
  };
}

// 2. Autonomous Ducted-Fan Drone
function buildDrone(THREE, mats) {
  const root = new THREE.Group();

  // Sleek chamfered carbon chassis
  const hullGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.16, 8);
  hullGeo.scale(1.45, 1, 0.9);
  const hull = new THREE.Mesh(hullGeo, mats.carbon);
  root.add(hull);

  // Top brushed-titanium avionics cowl
  const cowlGeo = new THREE.SphereGeometry(0.18, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
  cowlGeo.scale(1.3, 0.55, 0.85);
  const cowl = new THREE.Mesh(cowlGeo, mats.titanium);
  cowl.position.y = 0.06;
  root.add(cowl);

  // Front stabilized camera gimbal
  const gimbal = new THREE.Group();
  gimbal.position.set(0.28, -0.06, 0);
  const camBody = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), mats.darkAlloy);
  const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 14), mats.glassLens);
  camLens.rotation.z = Math.PI / 2;
  camLens.position.x = 0.07;
  gimbal.add(camBody, camLens);
  root.add(gimbal);

  // 4 Ducted Fan Rotors on X-arms
  const rotors = [];
  const armAngles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.75, -Math.PI * 0.25];
  armAngles.forEach((ang, idx) => {
    const ax = Math.cos(ang);
    const az = Math.sin(ang);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.036, 0.05), mats.darkAlloy);
    arm.position.set(ax * 0.28, 0.01, az * 0.28);
    arm.rotation.y = -ang;
    root.add(arm);

    const rx = ax * 0.48;
    const rz = az * 0.48;

    // Shroud duct
    const shroud = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.15, 0.08, 18, 1, true),
      mats.titanium
    );
    shroud.position.set(rx, 0.04, rz);
    root.add(shroud);

    // Inner brushless motor bell
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.07, 12), mats.copper);
    motor.position.set(rx, 0.04, rz);
    root.add(motor);

    // Spinning blade assembly + motion blur disc
    const rotorSpin = new THREE.Group();
    rotorSpin.position.set(rx, 0.065, rz);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.008, 0.028), mats.carbon);
      blade.rotation.y = (b / 3) * Math.PI * 2;
      rotorSpin.add(blade);
    }
    const blurDisc = new THREE.Mesh(new THREE.CircleGeometry(0.145, 20), mats.rotorBlur);
    blurDisc.rotation.x = -Math.PI / 2;
    rotorSpin.add(blurDisc);
    root.add(rotorSpin);
    rotors.push({ rotorSpin, dir: idx % 2 === 0 ? 1 : -1 });

    // Wingtip navigation LED
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.02, 8, 8),
      idx < 2 ? mats.beaconCyan : mats.beaconAmber
    );
    led.position.set(ax * 0.62, 0.04, az * 0.62);
    root.add(led);
  });

  return {
    root,
    animate: (t, dt) => {
      for (const r of rotors) {
        r.rotorSpin.rotation.y += dt * 28 * r.dir;
      }
      gimbal.rotation.y = Math.sin(t * 1.4) * 0.25;
      gimbal.rotation.z = Math.cos(t * 1.1) * 0.1;
    },
  };
}

// 3. Precision Gyroscopic Core
function buildGyroCore(THREE, mats) {
  const root = new THREE.Group();

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.036, 16, 48), mats.titanium);
  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.03, 16, 42), mats.violetAnodized);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.024, 14, 36), mats.copper);

  // Bearing pins between rings
  for (const s of [-1, 1]) {
    const pinA = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8), mats.darkAlloy);
    pinA.position.set(s * 0.5, 0, 0);
    pinA.rotation.z = Math.PI / 2;
    outerRing.add(pinA);
  }

  const crystalShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), mats.glassLens);
  const innerKnot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.095, 0.022, 48, 8), mats.beaconCyan);

  root.add(outerRing, midRing, innerRing, crystalShell, innerKnot);

  return {
    root,
    animate: (t) => {
      outerRing.rotation.y = t * 0.45;
      outerRing.rotation.x = Math.sin(t * 0.3) * 0.35;
      midRing.rotation.x = t * 0.72;
      midRing.rotation.z = Math.cos(t * 0.4) * 0.4;
      innerRing.rotation.z = -t * 1.05;
      innerRing.rotation.y = t * 0.55;
      crystalShell.rotation.y = -t * 0.5;
      innerKnot.rotation.x = t * 1.3;
      innerKnot.rotation.y = t * 0.9;
    },
  };
}

// 4. Edge-AI CubeSat Module
function buildCubeSat(THREE, mats) {
  const root = new THREE.Group();

  // Chassis frame rails
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.86), mats.darkAlloy);
  root.add(frame);

  // Titanium corner rails
  for (const x of [-0.25, 0.25]) {
    for (const y of [-0.25, 0.25]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.9), mats.titanium);
      rail.position.set(x, y, 0);
      root.add(rail);
    }
  }

  // Machined heatsink fins on top face
  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.03), mats.titanium);
    fin.position.set(0, 0.28, i * 0.1);
    root.add(fin);
  }

  // PCB Inspection windows on sides
  for (const s of [-1, 1]) {
    const pcbPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.36), mats.pcb);
    pcbPlate.position.set(s * 0.262, 0, 0);
    pcbPlate.rotation.y = s * (Math.PI / 2);
    root.add(pcbPlate);

    const windowGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.36), mats.glassLens);
    windowGlass.position.set(s * 0.27, 0, 0);
    windowGlass.rotation.y = s * (Math.PI / 2);
    root.add(windowGlass);
  }

  // Curved steel whip antennas
  for (let a = 0; a < 4; a++) {
    const ang = (a / 4) * Math.PI * 2 + Math.PI * 0.25;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(Math.cos(ang) * 0.18, Math.sin(ang) * 0.18, -0.44),
      new THREE.Vector3(Math.cos(ang) * 0.32, Math.sin(ang) * 0.32, -0.78),
      new THREE.Vector3(Math.cos(ang) * 0.52, Math.sin(ang) * 0.52, -1.02)
    );
    const ant = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.008, 6, false), mats.titanium);
    root.add(ant);
  }

  // Status LED array
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.03), mats.beaconAmber);
  led.position.set(0, -0.22, 0.44);
  root.add(led);

  return {
    root,
    animate: (t) => {
      root.rotation.x = t * 0.22;
      root.rotation.y = t * 0.31;
      root.rotation.z = Math.sin(t * 0.18) * 0.35;
    },
  };
}

export function initBackgroundModels({ world, tier }) {
  const { THREE, scene } = world;
  const maps = createSharedMaps(THREE);
  const mats = createMaterials(THREE, maps);

  const container = new THREE.Group();
  container.name = 'background-models';
  scene.add(container);

  // Orbit specs spanning the entire scroll corridor [Hero -> About -> Tunnel -> Lab -> Journey -> Contact]
  // Radial offsets keep the models in deep periphery/background so HUD text and central cards stay clear.
  const specs = [
    // Hero & About periphery
    { type: 'satellite', center: [-5.6, 2.3, 1.5], amp: [1.8, 0.85, 2.2], speed: 0.24, phase: 0.2, scale: 1.05, align: true },
    { type: 'drone', center: [5.2, -1.6, 0.8], amp: [1.6, 0.95, 1.9], speed: 0.42, phase: 1.4, scale: 0.95, align: true },
    { type: 'gyro', center: [-5.4, -2.1, -3.5], amp: [0.9, 0.75, 1.2], speed: 0.28, phase: 2.1, scale: 1.1, align: false },
    // Project Tunnel sweeping background orbits
    { type: 'cubesat', center: [6.4, 2.4, -10.5], amp: [1.4, 0.9, 2.5], speed: 0.26, phase: 0.8, scale: 1.0, align: false },
    { type: 'drone', center: [-6.6, -2.0, -17.5], amp: [1.9, 1.05, 2.8], speed: 0.46, phase: 3.1, scale: 1.05, align: true },
    { type: 'satellite', center: [6.5, 2.2, -25.0], amp: [2.0, 0.9, 3.0], speed: 0.22, phase: 4.0, scale: 1.15, align: true },
    { type: 'gyro', center: [-6.4, 2.5, -31.5], amp: [1.1, 0.8, 1.8], speed: 0.3, phase: 1.7, scale: 1.15, align: false },
    // Lab & Journey outer orbital traffic
    { type: 'drone', center: [8.4, 2.6, -42.5], amp: [2.4, 1.1, 3.2], speed: 0.38, phase: 2.6, scale: 1.1, align: true },
    { type: 'satellite', center: [-8.2, 2.9, -48.5], amp: [2.2, 0.95, 3.4], speed: 0.21, phase: 5.2, scale: 1.25, align: true },
    { type: 'cubesat', center: [7.6, -1.2, -57.5], amp: [1.6, 0.9, 2.4], speed: 0.25, phase: 0.4, scale: 1.1, align: false },
    // Contact deep pull-out flight
    { type: 'gyro', center: [-6.8, 2.4, -67.0], amp: [1.4, 0.9, 2.2], speed: 0.27, phase: 3.8, scale: 1.25, align: false },
    { type: 'drone', center: [6.5, -1.8, -73.0], amp: [2.1, 1.0, 2.6], speed: 0.4, phase: 1.1, scale: 1.15, align: true },
  ];

  const builders = {
    satellite: () => buildSatellite(THREE, mats),
    drone: () => buildDrone(THREE, mats),
    gyro: () => buildGyroCore(THREE, mats),
    cubesat: () => buildCubeSat(THREE, mats),
  };

  const instances = specs.map((spec, idx) => {
    const built = builders[spec.type]();
    built.root.scale.setScalar(spec.scale);
    container.add(built.root);
    return { ...spec, ...built, idx };
  });

  const getTierLimit = (t) => (t === 'high' ? instances.length : t === 'medium' ? 8 : 5);
  let activeLimit = getTierLimit(tier);

  const curPos = new THREE.Vector3();
  const nextPos = new THREE.Vector3();
  const velDir = new THREE.Vector3();

  const evalOrbit = (spec, t, p, out) => {
    const u = t * spec.speed + spec.phase;
    // Scroll parallax nudges orbits gently along depth as camera advances
    const scrollBiasZ = (p - 0.5) * -2.2;
    out.set(
      spec.center[0] + Math.sin(u) * spec.amp[0],
      spec.center[1] + Math.sin(u * 1.6 + 0.7) * spec.amp[1],
      spec.center[2] + Math.cos(u * 0.85) * spec.amp[2] + scrollBiasZ
    );
  };

  const update = (p, introFinished, dt, timeSec, camera, pointer) => {
    const t = timeSec || performance.now() * 0.001;
    const px = (pointer?.x || 0) * 0.45;
    const py = (pointer?.y || 0) * 0.3;

    // Keep background models slightly scaled down during the opening movie title intro
    const introFade = introFinished ? 1 : 0.55;

    for (let i = 0; i < instances.length; i++) {
      const inst = instances[i];
      if (i >= activeLimit) {
        inst.root.visible = false;
        continue;
      }

      evalOrbit(inst, t, p, curPos);
      curPos.x -= px * 0.6;
      curPos.y -= py * 0.4;

      const distZ = Math.abs(curPos.z - camera.position.z);
      if (distZ > 44) {
        inst.root.visible = false;
        continue;
      }

      inst.root.visible = true;
      inst.root.position.copy(curPos);

      // Smooth velocity-aligned orientation + aerodynamic banking for flying craft
      if (inst.align) {
        evalOrbit(inst, t + 0.06, p, nextPos);
        nextPos.x -= px * 0.6;
        nextPos.y -= py * 0.4;
        velDir.subVectors(nextPos, curPos);
        if (velDir.lengthSq() > 1e-6) {
          const targetYaw = Math.atan2(-velDir.z, velDir.x);
          const pitch = clamp(velDir.y * 2.2, -0.35, 0.35);
          const bank = clamp(Math.cos(t * inst.speed + inst.phase) * 0.24, -0.3, 0.3);
          inst.root.rotation.set(bank, targetYaw, pitch);
        }
      }

      const targetScale = inst.scale * (0.65 + 0.35 * introFade);
      inst.root.scale.setScalar(targetScale);
      inst.animate(t + inst.phase, dt);
    }
  };

  return {
    setTier: (t) => {
      activeLimit = getTierLimit(t);
    },
    update,
  };
}
