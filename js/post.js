import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';

const CustomPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTransition: { value: 0 },
    uVelocity: { value: 0 },
    uTime: { value: 0 },
    uFlash: { value: 0 },
    uRadialBoost: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTransition;
    uniform float uVelocity;
    uniform float uTime;
    uniform float uFlash;
    uniform float uRadialBoost;
    varying vec2 vUv;

    float rand(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 dir = vUv - vec2(0.5);
      float dist = length(dir);

      // Chromatic aberration: 0.0015 -> 0.012 in transitions
      float caOffset = mix(0.0015, 0.012, clamp(uTransition + uVelocity * 0.25, 0.0, 1.0));
      vec2 caVec = normalize(dir + vec2(0.0001)) * caOffset * dist;

      // Radial / motion blur: 0 -> 0.6 in transitions + pull-out boost
      float blurAmt = clamp(uTransition * 0.6 + uRadialBoost + min(0.25, uVelocity * 0.15), 0.0, 0.65);

      vec3 col = vec3(0.0);
      if (blurAmt > 0.01) {
        for (int i = 0; i < 6; i++) {
          float s = float(i) / 5.0 * blurAmt * 0.045;
          vec2 uvSample = vUv - dir * s;
          col.r += texture2D(tDiffuse, uvSample + caVec).r;
          col.g += texture2D(tDiffuse, uvSample).g;
          col.b += texture2D(tDiffuse, uvSample - caVec).b;
        }
        col /= 6.0;
      } else {
        col.r = texture2D(tDiffuse, vUv + caVec).r;
        col.g = texture2D(tDiffuse, vUv).g;
        col.b = texture2D(tDiffuse, vUv - caVec).b;
      }

      // Film grain 0.04
      float grain = (rand(vUv + fract(uTime * 13.7)) - 0.5) * 0.04;
      col += grain;

      // Vignette 0.35
      float vig = smoothstep(0.95, 0.28, dist);
      col *= mix(1.0 - 0.35, 1.0, vig);

      // Intro bloom burst white flash
      col = mix(col, vec3(1.0), clamp(uFlash, 0.0, 1.0));

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function initPost({ world, tier }) {
  const { renderer, scene, camera } = world;
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.9,
    0.6,
    0.2
  );
  composer.addPass(bloomPass);

  const bokehPass = new BokehPass(scene, camera, {
    focus: 6.0,
    aperture: 0.0002,
    maxblur: 0.01,
  });
  bokehPass.enabled = tier !== 'low';
  composer.addPass(bokehPass);

  const customPass = new ShaderPass(CustomPostShader);
  composer.addPass(customPass);

  const onResize = () => {
    composer.setSize(window.innerWidth, window.innerHeight);
    bloomPass.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', onResize);

  let currentTier = tier;

  return {
    setTier: (t) => {
      currentTier = t;
      bokehPass.enabled = t !== 'low';
    },
    render: ({ p, trans, velocity, focusDepth, introFinished, introP, timeSec }) => {
      // Transition bell curve: bloom 0.9 -> 2.4; intro burst -> 3.0
      const introBurst = !introFinished && introP > 0.78 ? (introP - 0.78) / 0.22 : 0;
      bloomPass.strength = 0.9 + trans * 1.5 + introBurst * 2.1;

      if (bokehPass.enabled && currentTier !== 'low') {
        bokehPass.uniforms.focus.value = focusDepth || 6.0;
      }

      // Scene 6 pull-out motion-blurred forest radial blur 0.5
      const pullOutBlur = p > 0.91 ? ((p - 0.91) / 0.09) * 0.5 : 0;

      customPass.uniforms.uTransition.value = trans;
      customPass.uniforms.uVelocity.value = Math.min(2.0, velocity);
      customPass.uniforms.uTime.value = timeSec;
      customPass.uniforms.uFlash.value = introBurst * 0.85;
      customPass.uniforms.uRadialBoost.value = pullOutBlur;

      composer.render();
    },
  };
}
