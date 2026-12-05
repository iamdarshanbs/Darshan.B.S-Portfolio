function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function initPath({ world }) {
  const { THREE } = world;
  const boundaries = [0.12, 0.28, 0.55, 0.78, 0.9];

  // 26-point centripetal Catmull-Rom camera spline (Intro -> Hero -> About -> Tunnel -> Lab 120deg -> Journey -> Contact)
  const camPts = [
    // 1 Hero (0.00 - 0.12): slow dolly forward 4 units
    new THREE.Vector3(0.0, 0.6, 10.5),
    new THREE.Vector3(0.15, 0.5, 9.2),
    new THREE.Vector3(0.2, 0.4, 7.8),
    new THREE.Vector3(0.1, 0.35, 6.5),
    // 2 About (0.12 - 0.28): fly into ring, then rise slightly
    new THREE.Vector3(-0.3, 0.2, 4.5),
    new THREE.Vector3(-0.8, 0.1, 2.2),
    new THREE.Vector3(-1.1, 0.45, 0.8),
    new THREE.Vector3(-0.9, 0.7, -0.8),
    // 3 Project tunnel (0.28 - 0.55): gentle S-curve through z = -8, -16, -24, -32
    new THREE.Vector3(-0.3, 0.3, -4.5),
    new THREE.Vector3(1.1, 0.2, -9.5),
    new THREE.Vector3(1.3, 0.15, -14.5),
    new THREE.Vector3(-1.1, 0.2, -19.5),
    new THREE.Vector3(-1.3, 0.25, -24.5),
    new THREE.Vector3(1.0, 0.2, -29.5),
    new THREE.Vector3(0.4, 0.1, -34.5),
    // 4 The Lab (0.55 - 0.78): descend & orbit the cage at (0, -2.5, -46) by 120 degrees
    new THREE.Vector3(0.0, -0.8, -39.5),
    new THREE.Vector3(3.2, -1.7, -41.5),
    new THREE.Vector3(4.8, -2.1, -44.2),
    new THREE.Vector3(4.5, -2.2, -47.8),
    new THREE.Vector3(2.2, -2.1, -50.6),
    // 5 Journey (0.78 - 0.90): lateral slide past 3 slabs at z = -58
    new THREE.Vector3(-4.5, -2.0, -53.5),
    new THREE.Vector3(0.0, -1.9, -53.8),
    new THREE.Vector3(4.5, -1.9, -54.2),
    // 6 Contact (0.90 - 1.00): pull back through motion-blurred forest
    new THREE.Vector3(1.8, -0.8, -59.5),
    new THREE.Vector3(0.4, 0.0, -65.0),
    new THREE.Vector3(0.0, 0.4, -71.5),
  ];

  const lookPts = [
    new THREE.Vector3(0.0, 0.3, 3.0),
    new THREE.Vector3(0.1, 0.3, 2.0),
    new THREE.Vector3(0.0, 0.25, 1.0),
    new THREE.Vector3(-0.2, 0.2, -0.5),

    new THREE.Vector3(-0.8, 0.1, -2.2),
    new THREE.Vector3(-0.9, 0.15, -2.6),
    new THREE.Vector3(-0.8, 0.2, -3.2),
    new THREE.Vector3(-0.4, 0.25, -5.0),

    new THREE.Vector3(-0.6, 0.1, -9.0),
    new THREE.Vector3(0.8, 0.1, -14.5),
    new THREE.Vector3(-0.6, 0.1, -19.5),
    new THREE.Vector3(-0.8, 0.1, -24.5),
    new THREE.Vector3(0.6, 0.1, -29.5),
    new THREE.Vector3(0.4, 0.1, -34.0),
    new THREE.Vector3(0.0, -1.2, -41.0),

    new THREE.Vector3(0.0, -2.2, -46.0),
    new THREE.Vector3(0.0, -2.2, -46.0),
    new THREE.Vector3(0.0, -2.2, -46.0),
    new THREE.Vector3(0.0, -2.2, -46.0),
    new THREE.Vector3(0.0, -2.1, -46.0),

    new THREE.Vector3(-4.2, -2.0, -58.5),
    new THREE.Vector3(0.0, -2.0, -58.5),
    new THREE.Vector3(4.2, -2.0, -58.5),

    new THREE.Vector3(0.5, -0.6, -66.0),
    new THREE.Vector3(0.0, 0.0, -73.0),
    new THREE.Vector3(0.0, 0.2, -79.0),
  ];

  const cameraSpline = new THREE.CatmullRomCurve3(camPts, false, 'centripetal');
  const lookSpline = new THREE.CatmullRomCurve3(lookPts, false, 'centripetal');

  const transition = (p) => {
    let maxBell = 0;
    for (const b of boundaries) {
      const d = Math.abs(p - b);
      if (d < 0.03) {
        const bell = Math.cos((d / 0.03) * (Math.PI / 2));
        maxBell = Math.max(maxBell, bell * bell);
      }
    }
    return maxBell;
  };

  const posOut = new THREE.Vector3();
  const lookOut = new THREE.Vector3();

  const updateCamera = (camera, p, introFinished, introClock, pointer) => {
    if (!introFinished) {
      // Static, slow orbit of 8 degrees around Intro Emblem at (0, 0, 10.5)
      const orbitAngle = Math.sin(introClock * 0.7) * ((8 * Math.PI) / 180);
      const radius = 3.2;
      camera.position.set(Math.sin(orbitAngle) * radius, 0.15 + (pointer?.y || 0) * 0.15, 10.5 + Math.cos(orbitAngle) * radius);
      camera.lookAt(0, 0, 10.5);
      return;
    }

    const t = clamp(p, 0, 1);
    cameraSpline.getPointAt(t, posOut);
    lookSpline.getPointAt(t, lookOut);

    const px = (pointer?.x || 0) * 0.28;
    const py = (pointer?.y || 0) * 0.18;
    camera.position.set(posOut.x + px, posOut.y + py, posOut.z);
    camera.lookAt(lookOut.x + px * 0.35, lookOut.y + py * 0.35, lookOut.z);
  };

  return {
    cameraSpline,
    lookSpline,
    transition,
    updateCamera,
  };
}
