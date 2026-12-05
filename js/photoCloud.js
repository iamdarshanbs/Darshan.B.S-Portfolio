function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function initPhotoCloud({ world, tier }) {
  const { THREE, scene } = world;
  let pointsMesh = null;
  let material = null;

  const sampleSize = tier === 'high' ? { w: 230, h: 276 } : tier === 'medium' ? { w: 170, h: 204 } : { w: 120, h: 144 };

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = 'assets/darshan.jpg';

  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = sampleSize.w;
    c.height = sampleSize.h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, sampleSize.w, sampleSize.h);
    const data = ctx.getImageData(0, 0, sampleSize.w, sampleSize.h).data;

    const targets = [];
    const scatters = [];
    const colors = [];
    const dists = [];

    for (let y = 0; y < sampleSize.h; y++) {
      for (let x = 0; x < sampleSize.w; x++) {
        const idx = (y * sampleSize.w + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const brightness = (r * 0.299 + g * 0.587 + b * 0.114);
        if (brightness < 25) continue;

        const nx = (x / sampleSize.w - 0.5) * 3.1;
        const ny = -(y / sampleSize.h - 0.5) * 3.7;
        const nz = (brightness / 255) * 0.45;
        const d = Math.min(1, Math.hypot(nx / 1.55, ny / 1.85));

        targets.push(-0.95 + nx, 0.25 + ny, -2.2 + nz);
        scatters.push(
          (Math.random() - 0.5) * 7.5,
          (Math.random() - 0.5) * 6.0,
          (Math.random() - 0.5) * 5.0
        );
        colors.push(r / 255, g / 255, b / 255);
        dists.push(d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(targets, 3));
    geo.setAttribute('aScatter', new THREE.Float32BufferAttribute(scatters, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('aDist', new THREE.Float32BufferAttribute(dists, 1));

    material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uAssemble: { value: 0 },
        uOpacity: { value: 0 },
        uMouse: { value: new THREE.Vector3(99, 99, 99) },
        uShimmer: { value: 0 },
        uPointSize: { value: tier === 'high' ? 1.8 : 2.2 },
      },
      vertexShader: `
        attribute vec3 aScatter;
        attribute vec3 aColor;
        attribute float aDist;
        uniform float uAssemble;
        uniform vec3 uMouse;
        uniform float uPointSize;
        varying vec3 vColor;

        float easeOutExpo(float x) {
          return x >= 1.0 ? 1.0 : 1.0 - pow(2.0, -10.0 * x);
        }

        void main() {
          vColor = aColor;
          float staggered = clamp((uAssemble - aDist * 0.28) / 0.72, 0.0, 1.0);
          float e = easeOutExpo(staggered);
          vec3 pos = mix(position + aScatter, position, e);

          // Cursor repulsion within 0.35 units
          float dMouse = distance(pos.xy, uMouse.xy);
          if (dMouse < 0.35 && dMouse > 0.001) {
            vec2 dir = normalize(pos.xy - uMouse.xy);
            float push = (0.35 - dMouse) / 0.35;
            pos.xy += dir * push * 0.55;
            pos.z += push * 0.35;
          }

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = uPointSize * (9.5 / max(1.0, -mvPos.z));
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform float uShimmer;
        varying vec3 vColor;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float alpha = smoothstep(0.5, 0.1, d) * uOpacity;
          vec3 col = vColor * (1.0 + uShimmer * 0.35);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    pointsMesh = new THREE.Points(geo, material);
    pointsMesh.visible = false;
    scene.add(pointsMesh);
  };

  const update = (p, _dt, pointerWorld) => {
    if (!pointsMesh || !material) return;
    const active = p >= 0.08 && p <= 0.34;
    pointsMesh.visible = active;
    if (!active) return;

    const sceneP = clamp((p - 0.11) / 0.14, 0, 1);
    const fadeOut = p > 0.27 ? clamp(1 - (p - 0.27) / 0.06, 0, 1) : 1;
    material.uniforms.uAssemble.value = sceneP;
    material.uniforms.uOpacity.value = clamp(sceneP * 1.4, 0.2, 1) * fadeOut;
    material.uniforms.uShimmer.value = Math.max(0, Math.sin(clamp((sceneP - 0.85) / 0.15, 0, 1) * Math.PI));
    if (pointerWorld) {
      material.uniforms.uMouse.value.set(pointerWorld.x, pointerWorld.y, -2.2);
    }
  };

  return { update };
}
