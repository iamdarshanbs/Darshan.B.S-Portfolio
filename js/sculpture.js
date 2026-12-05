const WORDS = ['PYTHON', 'JAVA', 'SQL', 'DJANGO', 'FASTAPI', 'SUPABASE'];

const SKILL_GROUPS = [
  'Programming Languages: Python, Java, SQL',
  'Backend & Frameworks: Django, FastAPI, REST APIs, Pydantic, LangGraph',
  'Databases: Supabase (PostgreSQL), MySQL, Relational Database Design',
  'Frontend: HTML5, CSS3, Leaflet.js',
  'Concepts: Data Structures and Algorithms, Authentication, Real-Time Data Sync, Data Visualisation, AI/ML',
  'Tools: Git, GitHub, VS Code, Microsoft Excel',
];

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function sampleWordTarget(word, count) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 84px Syne, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(word, 256, 66);

  const data = ctx.getImageData(0, 0, 512, 128).data;
  const pts = [];
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 512; x += 2) {
      if (data[(y * 512 + x) * 4] > 140) {
        pts.push({
          x: ((x - 256) / 512) * 2.35,
          y: -((y - 64) / 128) * 0.72,
          z: (Math.random() - 0.5) * 0.14,
        });
      }
    }
  }

  const out = new Float32Array(count * 3);
  if (!pts.length) return out;

  for (let i = 0; i < count; i++) {
    const p = pts[i % pts.length];
    out[i * 3] = p.x + (Math.random() - 0.5) * 0.015;
    out[i * 3 + 1] = p.y + (Math.random() - 0.5) * 0.015;
    out[i * 3 + 2] = p.z;
  }
  return out;
}

function buildSphereTarget(count) {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * 2 * Math.PI;
    const phi = Math.acos(2 * v - 1);
    const r = 0.85 * Math.cbrt(Math.random());
    out[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    out[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    out[i * 3 + 2] = r * Math.cos(phi);
  }
  return out;
}

export function initSculpture({ world, tier }) {
  const { THREE, scene } = world;
  const wordEl = document.getElementById('lab-active-word');
  const groupEl = document.getElementById('lab-skill-group');

  const count = tier === 'high' ? 30000 : tier === 'medium' ? 15000 : 7500;
  let targets = null;
  let pointsMesh = null;
  let mat = null;

  const createSculpture = () => {
    targets = [buildSphereTarget(count), ...WORDS.map((w) => sampleWordTarget(w, count))];

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(targets[0].slice(), 3));
    geo.setAttribute('aFrom', new THREE.BufferAttribute(targets[0], 3));
    geo.setAttribute('aTo', new THREE.BufferAttribute(targets[1], 3));

    mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uMorph: { value: 0 },
        uOpacity: { value: 1 },
        uSlot: { value: 0 },
      },
      vertexShader: `
        attribute vec3 aFrom;
        attribute vec3 aTo;
        uniform float uMorph;
        varying float vMix;
        void main() {
          vMix = uMorph;
          vec3 pos = mix(aFrom, aTo, uMorph);
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = 1.6 * (48.0 / max(1.0, -mvPos.z));
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying float vMix;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          vec3 col = mix(vec3(0.545, 0.361, 0.965), vec3(0.133, 0.827, 0.933), vMix);
          gl_FragColor = vec4(col, smoothstep(0.5, 0.1, d) * uOpacity);
        }
      `,
    });

    pointsMesh = new THREE.Points(geo, mat);
    pointsMesh.position.set(0, -2.1, -46);
    scene.add(pointsMesh);
  };

  const disposeSculpture = () => {
    if (!pointsMesh) return;
    scene.remove(pointsMesh);
    pointsMesh.geometry.dispose();
    mat.dispose();
    pointsMesh = null;
    mat = null;
    targets = null;
  };

  let lastSlot = -1;

  const update = (p) => {
    const needLab = p >= 0.45 && p <= 0.88;
    if (needLab && !pointsMesh) createSculpture();
    else if (!needLab && pointsMesh) disposeSculpture();

    if (!pointsMesh || !mat || !targets) return;

    // Lab range [0.55..0.78] split into 6 slots; first 25% morphs, 75% holds
    const labP = clamp((p - 0.55) / 0.23, 0, 0.9999);
    const scaled = labP * 6;
    const slot = Math.min(5, Math.floor(scaled));
    const slotFrac = scaled - slot;
    const morphT = easeInOutCubic(clamp(slotFrac / 0.25, 0, 1));

    if (slot !== lastSlot) {
      lastSlot = slot;
      const geo = pointsMesh.geometry;
      geo.setAttribute('aFrom', new THREE.BufferAttribute(targets[slot], 3));
      geo.setAttribute('aTo', new THREE.BufferAttribute(targets[slot + 1], 3));
      geo.attributes.aFrom.needsUpdate = true;
      geo.attributes.aTo.needsUpdate = true;

      if (wordEl) wordEl.textContent = WORDS[slot];
      if (groupEl) groupEl.textContent = SKILL_GROUPS[slot];
    }

    mat.uniforms.uMorph.value = morphT;
    mat.uniforms.uSlot.value = slot;
    pointsMesh.rotation.y = (p - 0.55) * 1.4;
  };

  return { update };
}
