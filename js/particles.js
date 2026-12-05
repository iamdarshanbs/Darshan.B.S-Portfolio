function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function createSoftGlowTexture(THREE) {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.65)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

function createGpuParticleSystem(THREE, { count, buildPositions, size, sprite, curlAmp = 0.25 }) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  buildPositions(positions, colors, phases, count);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uScrollP: { value: 0 },
      uOpacity: { value: 1 },
      uSize: { value: size },
      uCurl: { value: curlAmp },
      uSprite: { value: sprite },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aPhase;
      uniform float uScrollP;
      uniform float uSize;
      uniform float uCurl;
      varying vec3 vColor;

      void main() {
        vColor = aColor;
        vec3 p = position;
        float wave = uScrollP * 24.0 + aPhase;
        p.x += sin(wave + p.y * 0.7) * uCurl;
        p.y += cos(wave * 0.8 + p.x * 0.6) * uCurl * 0.6;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = uSize * (160.0 / max(1.0, -mvPos.z));
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      uniform sampler2D uSprite;
      varying vec3 vColor;
      void main() {
        vec4 tex = texture2D(uSprite, gl_PointCoord);
        if (tex.a < 0.04) discard;
        gl_FragColor = vec4(vColor, tex.a * uOpacity);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  return { points, mat, geo };
}

export function initParticles({ world, tier }) {
  const { THREE, scene } = world;
  const sprite = createSoftGlowTexture(THREE);

  const tierScale = tier === 'high' ? 1 : tier === 'medium' ? 0.5 : 0.25;

  // 1. Intro Dust (6,000 desktop -> scaled by tier)
  const dust = createGpuParticleSystem(THREE, {
    count: Math.round(6000 * tierScale),
    size: 0.16,
    sprite,
    curlAmp: 0.35,
    buildPositions: (pos, col, ph, n) => {
      const c1 = new THREE.Color(0x8b5cf6);
      const c2 = new THREE.Color(0x22d3ee);
      const tmp = new THREE.Color();
      for (let i = 0; i < n; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 14;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 9;
        pos[i * 3 + 2] = 6 + Math.random() * 10;
        tmp.copy(c1).lerp(c2, Math.random());
        col[i * 3] = tmp.r;
        col[i * 3 + 1] = tmp.g;
        col[i * 3 + 2] = tmp.b;
        ph[i] = Math.random() * 6.28;
      }
    },
  });

  // 2. Hero & Contact Forest Strands (20,000 desktop -> scaled by tier)
  const forest = createGpuParticleSystem(THREE, {
    count: Math.round(20000 * tierScale),
    size: 0.14,
    sprite,
    curlAmp: 0.18,
    buildPositions: (pos, col, ph, n) => {
      const palette = [new THREE.Color(0x3fd08a), new THREE.Color(0xffd166), new THREE.Color(0x8b5cf6)];
      const strandCount = Math.max(40, Math.floor(n / 60));
      const strandCenters = Array.from({ length: strandCount }, (_, s) => {
        const isPullout = s % 3 === 0;
        const x = (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 9.5);
        const z = isPullout ? -60 - Math.random() * 24 : -4 + Math.random() * 13;
        return { x, z, h: 5 + Math.random() * 6, c: palette[s % 3] };
      });
      for (let i = 0; i < n; i++) {
        const st = strandCenters[i % strandCount];
        pos[i * 3] = st.x + (Math.random() - 0.5) * 0.45;
        pos[i * 3 + 1] = -3.2 + Math.random() * st.h;
        pos[i * 3 + 2] = st.z + (Math.random() - 0.5) * 0.45;
        col[i * 3] = st.c.r;
        col[i * 3 + 1] = st.c.g;
        col[i * 3 + 2] = st.c.b;
        ph[i] = Math.random() * 6.28;
      }
    },
  });

  // 3. Project Tunnel Magenta & Pink Flower Blooms (8,000 desktop -> scaled by tier)
  const blooms = createGpuParticleSystem(THREE, {
    count: Math.round(8000 * tierScale),
    size: 0.16,
    sprite,
    curlAmp: 0.22,
    buildPositions: (pos, col, ph, n) => {
      const cA = new THREE.Color(0xe879f9);
      const cB = new THREE.Color(0xf6b8cc);
      const tmp = new THREE.Color();
      const clusters = [
        [-2.8, 0.8, -11],
        [2.9, -0.6, -15],
        [-2.7, -0.5, -21],
        [2.8, 0.9, -27],
        [-2.5, 0.4, -33],
      ];
      for (let i = 0; i < n; i++) {
        const cl = clusters[i % clusters.length];
        const a = Math.random() * Math.PI * 2;
        const r = Math.pow(Math.random(), 0.6) * 1.45;
        pos[i * 3] = cl[0] + Math.cos(a) * r;
        pos[i * 3 + 1] = cl[1] + Math.sin(a) * r;
        pos[i * 3 + 2] = cl[2] + (Math.random() - 0.5) * 1.5;
        tmp.copy(cA).lerp(cB, Math.random());
        col[i * 3] = tmp.r;
        col[i * 3 + 1] = tmp.g;
        col[i * 3 + 2] = tmp.b;
        ph[i] = Math.random() * 6.28;
      }
    },
  });

  // Additive Light Shaft Billboards in Hero
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0x8b5cf6,
    transparent: true,
    opacity: 0.1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shafts = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 12), shaftMat);
    plane.position.set(-4 + i * 2.6, 1.5, 2.5 - i * 1.2);
    plane.rotation.z = -0.25;
    shafts.add(plane);
  }

  scene.add(dust.points, forest.points, blooms.points, shafts);

  const setTier = (t) => {
    const sc = t === 'high' ? 1 : t === 'medium' ? 0.5 : 0.25;
    dust.geo.setDrawRange(0, Math.round(dust.geo.attributes.position.count * sc));
    forest.geo.setDrawRange(0, Math.round(forest.geo.attributes.position.count * sc));
    blooms.geo.setDrawRange(0, Math.round(blooms.geo.attributes.position.count * sc));
  };

  const update = (p, introFinished, introP) => {
    dust.points.visible = !introFinished || p < 0.08;
    dust.mat.uniforms.uScrollP.value = introFinished ? p : introP * 0.25;
    dust.mat.uniforms.uOpacity.value = introFinished ? clamp(1 - p / 0.08, 0, 1) * 0.65 : 0.85;

    const showForest = introFinished && (p < 0.22 || p > 0.82);
    forest.points.visible = showForest;
    shafts.visible = introFinished && p < 0.18;
    forest.mat.uniforms.uScrollP.value = p;
    forest.mat.uniforms.uOpacity.value = 0.82;

    const showBlooms = introFinished && p >= 0.18 && p <= 0.65;
    blooms.points.visible = showBlooms;
    blooms.mat.uniforms.uScrollP.value = p;
    blooms.mat.uniforms.uOpacity.value = 0.88;
  };

  return { setTier, update };
}
